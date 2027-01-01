/** The viewer's tasks of all channels, read once for the page, the number in
 * the sidebar and its preview, and which of them is open on the page. */
import * as React from "react";
import { isMine } from "../agenda.ts";
import { hasTasks } from "../board.ts";
import type { Boards } from "../boards.ts";
import { type Home, type HomeState, type HomeTask, openHome } from "../home.ts";
import { liveOf, onChannels } from "../host.ts";
import { PLUGIN_ID } from "../task.ts";
import { type Services, useToday } from "./ChannelPage.tsx";
import type { PageSession } from "./host.ts";
import { messageOf, type Person, usePeople } from "./page.tsx";

const LINGER_MS = 30_000;

function openFor(session: PageSession, boards: Boards): Home {
  const { relayAuthor: relay, snapshotRead, viewer } = session;
  if (!viewer || !relay || !snapshotRead)
    throw new Error("Tasks aren't available in this community.");
  return openHome({
    viewer,
    relay,
    channels: () =>
      (session.channels.list().channels ?? [])
        .filter(
          ({ archived, channelType }) => !archived && hasTasks(channelType),
        )
        .map(({ id }) => id),
    onChannels: session.channels.subscribeList,
    onChange: (channels, listener) => onChannels(session, channels, listener),
    live: (filter) => liveOf(session, filter),
    read: (filter, signal) => snapshotRead([filter], { signal }),
    board: (channel) => boards.use(session, channel),
  });
}

export type Opened = Readonly<{ channel: string; task: string }>;
export type Homes = ReturnType<typeof createHomes>;

export function createHomes(boards: Boards) {
  let held:
    | {
        home: Home;
        session: PageSession;
        uses: number;
        closing?: ReturnType<typeof setTimeout>;
      }
    | undefined;
  let opened: Opened | undefined;
  const listeners = new Set<() => void>();
  const drop = () => {
    clearTimeout(held?.closing);
    held?.home.close();
    held = undefined;
  };
  return {
    /** Throws where the session can't keep tasks. */
    use(session: PageSession): { home: Home; done(): void } {
      if (held?.session !== session) drop();
      held ??= { home: openFor(session, boards), session, uses: 0 };
      const using = held;
      using.uses++;
      clearTimeout(using.closing);
      return {
        home: using.home,
        done() {
          if (--using.uses || held !== using) return;
          using.closing = setTimeout(drop, LINGER_MS);
        },
      };
    },
    close() {
      drop();
      listeners.clear();
    },
    opened: () => opened,
    show(place: Opened | undefined) {
      opened = place;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

const LOADING: HomeState = {
  status: "loading",
  partial: false,
  tasks: [],
  channels: new Map(),
  parents: new Map(),
  progress: new Map(),
};
const nothing = () => () => {};

export type Everywhere = Readonly<{
  home: Home;
  session: PageSession;
  state: HomeState;
  viewer: string;
  today: string;
  /** The viewer's own of `state.tasks`. */
  mine: readonly HomeTask[];
  person(pubkey: string): Person;
}>;

/** All of it, kept current while shown; an error when it can't be had. */
export function useEverywhere(
  { homes }: Services,
  session: PageSession,
): Readonly<{ found?: Everywhere; error?: string }> {
  const [{ error, home }, setHome] = React.useState<{
    home?: Home;
    error?: string;
  }>({});
  React.useEffect(() => {
    try {
      const { done, home } = homes.use(session);
      setHome({ home });
      return done;
    } catch (reason) {
      setHome({ error: messageOf(reason) });
    }
  }, [homes, session]);
  const state = React.useSyncExternalStore(
    home?.subscribe ?? nothing,
    home?.snapshot ?? (() => LOADING),
  );
  const today = useToday();
  const viewer = session.viewer ?? "";
  const people = React.useMemo(
    () =>
      [
        ...new Set(
          state.tasks.flatMap(({ task }) => [
            ...task.assignees,
            ...[task.waiting?.by, task.waiting?.person].filter(
              (pubkey) => pubkey !== undefined,
            ),
          ]),
        ),
      ].sort(),
    [state.tasks],
  );
  const known = usePeople(session, people);
  const person = (pubkey: string): Person => {
    const found = known(pubkey);
    const isAgent = [...state.channels.values()].some((channel) =>
      channel.isAgent(pubkey),
    );
    return isAgent ? { ...found, agent: true } : found;
  };
  if (!home) return error ? { error } : {};
  const owned = (pubkey: string) =>
    session.profiles.snapshot().get(pubkey)?.ownerPubkey === viewer;
  return {
    found: {
      home,
      session,
      state,
      viewer,
      today,
      mine: state.tasks.filter((one) => isMine(one, viewer, owned)),
      person,
    },
  };
}

export const VIEWS = ["day", "week", "list"] as const;
export type HomeView = Readonly<{
  view: (typeof VIEWS)[number];
  everyone: boolean;
  /** How the list is grouped. */
  by: "date" | "channel";
  /** Where the last task was added. */
  into: string | undefined;
}>;
const KEY = `${PLUGIN_ID}.home`;
const FIRST: HomeView = {
  view: "day",
  everyone: false,
  by: "date",
  into: undefined,
};
function stored(): HomeView {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      view: VIEWS.includes(kept.view) ? kept.view : FIRST.view,
      everyone: kept.everyone === true,
      by: kept.by === "channel" ? "channel" : "date",
      into: typeof kept.into === "string" ? kept.into : undefined,
    };
  } catch {
    return FIRST;
  }
}
let shown: HomeView | undefined;
const viewers = new Set<() => void>();
const viewNow = () => {
  shown ??= stored();
  return shown;
};
export function setHomeView(change: Partial<HomeView>) {
  shown = { ...viewNow(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(shown));
  } catch {
    // Without storage it lasts until the app closes.
  }
  for (const viewer of [...viewers]) viewer();
}
export const useHomeView = () =>
  React.useSyncExternalStore((listener) => {
    viewers.add(listener);
    return () => void viewers.delete(listener);
  }, viewNow);
