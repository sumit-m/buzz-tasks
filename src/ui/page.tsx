/** What every part of the pages reaches for: the board, the people, and one
 * way to run a change and tell when it fails. */
import * as React from "react";
import type { Board, BoardState, EditResult } from "../board.ts";
import { assignedMessage } from "../links.ts";
import { laneFor } from "../settings.ts";
import { PLUGIN_ID, type Task, type TaskFields } from "../task.ts";
import type { HostUi, Markdown, PageSession } from "./host.ts";
import css from "./styles.css";

export type Page = Readonly<{
  ui: HostUi;
  Markdown: Markdown;
  session: PageSession;
  channel: string;
  viewer: string;
  board: Board;
  state: BoardState;
  today: string;
  /** Tasks that wait for an unfinished one. */
  blocked: ReadonlySet<string>;
  openTask(id: string | undefined): void;
  /** Leaves another task's panel open. */
  closeTask(id: string): void;
}>;
const PageContext = React.createContext<Page | undefined>(undefined);
export const PageProvider = PageContext.Provider;

export function usePage(): Page {
  const page = React.useContext(PageContext);
  if (!page) throw new Error("Not inside a task page");
  return page;
}

/** Changes with the styles, so an updated plugin brings its own. */
const STYLE = `${PLUGIN_ID}-${css.length}`;

/** Our styles and colours, for each separate piece the app places. */
export function Styled({
  as: Element = "div",
  className = "",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "span" }) {
  return (
    <Element {...props} className={`cht ${className}`}>
      {/* React keeps one of these, however many cards a chat has. */}
      <style href={STYLE} precedence="medium">
        {css}
      </style>
      {props.children}
    </Element>
  );
}

/** Escape leaves the field it is pressed in, not the app's tab around it. */
export const onEscape = (leave: () => void) => (event: React.KeyboardEvent) => {
  if (event.key !== "Escape") return;
  event.stopPropagation();
  leave();
};

export type Person = Readonly<{
  pubkey: string;
  /** As they call themselves, for a mention. */
  handle: string;
  /** Told apart from others of the same name. */
  name: string;
  picture: string | undefined;
  agent: boolean;
}>;

/** Names and pictures of `pubkeys`, kept current. */
export function usePeople(
  session: PageSession,
  pubkeys: readonly string[],
): (pubkey: string) => Person {
  const { media, names, profiles } = session;
  const key = pubkeys.join();
  const [, redraw] = React.useReducer((count: number) => count + 1, 0);
  React.useEffect(() => {
    const ids = key ? key.split(",") : [];
    const stop = [profiles.subscribe(redraw, ids), names?.subscribe(redraw)];
    profiles.ensure(ids).catch(() => {});
    return () => {
      for (const end of stop) end?.();
    };
  }, [key, names, profiles]);
  return (pubkey) => {
    const profile = profiles.snapshot().get(pubkey);
    const fallback = profile?.name ?? pubkey.slice(0, 8);
    return {
      pubkey,
      handle: fallback,
      name: names?.resolve(pubkey, fallback) ?? fallback,
      picture: profile?.picture && media(profile.picture, "avatar"),
      agent: !!profile?.isAgent,
    };
  };
}

/** Everyone in the channel, by name, the viewer first. */
export function useMembers(): Readonly<{
  members: readonly Person[];
  person(pubkey: string): Person;
}> {
  const { session, state, viewer } = usePage();
  const everyone = [
    ...new Set([
      ...state.roster.keys(),
      ...state.tasks.flatMap((task) => task.assignees),
    ]),
  ].sort();
  const known = usePeople(session, everyone);
  const person = (pubkey: string): Person => {
    const found = known(pubkey);
    return state.roster.get(pubkey) === "bot"
      ? { ...found, agent: true }
      : found;
  };
  const members = [...state.roster]
    .filter(([, role]) => role !== "writer")
    .map(([pubkey]) => person(pubkey))
    .sort(
      (a, b) =>
        Number(b.pubkey === viewer) - Number(a.pubkey === viewer) ||
        a.name.localeCompare(b.name),
    );
  return { members, person };
}

export const messageOf = (reason: unknown) =>
  reason instanceof Error ? reason.message : "Something went wrong.";

const FIELD_NAME: Partial<Record<keyof TaskFields, string>> = {
  kind: "type",
  due: "due date",
  doneWhen: "“done when”",
  refs: "links",
};

/** Runs changes, with a notice for what went wrong. */
export function useChanges() {
  const { board, channel, closeTask, session, ui, viewer } = usePage();
  const { person } = useMembers();
  const failed = (reason: unknown) => {
    ui.toast({ message: messageOf(reason), tone: "error" });
  };
  /** False when it failed; the person has been told. */
  const attempt = async (work: () => Promise<unknown>): Promise<boolean> => {
    try {
      await work();
      return true;
    } catch (reason) {
      failed(reason);
      return false;
    }
  };
  const settle = (result: EditResult, changes: Partial<TaskFields>) => {
    if (result.status === "saved") return;
    const { fields, task } = result;
    const what = fields.map((field) => FIELD_NAME[field] ?? field).join(", ");
    ui.toast({
      message: `Someone else changed the ${what} of #${task.number} meanwhile.`,
      action: { label: "Use mine", onClick: () => void edit(task, changes) },
    });
  };
  const edit = (task: Task, changes: Partial<TaskFields>): Promise<boolean> =>
    attempt(async () => settle(await board.editTask(task, changes), changes));
  /** Tells people other than the viewer that `task` is theirs. */
  const tell = (task: Task, pubkeys: readonly string[]) => {
    const others = pubkeys.filter((pubkey) => pubkey !== viewer);
    if (!others.length) return;
    try {
      if (!session.messages) throw new Error();
      const names = others.map((pubkey) => person(pubkey).handle);
      session.messages.send(
        channel,
        assignedMessage(names, task, channel),
        others,
      );
    } catch {
      failed(new Error("Assigned, but the message couldn't be sent."));
    }
  };
  /** Off the board and out of its panel, or back in its lane. */
  const archive = async (task: Task, archived: boolean) => {
    if (archived) closeTask(task.id);
    if (!(await edit(task, { archived }))) return;
    ui.toast({
      message: `#${task.number} ${archived ? "archived" : "restored"}.`,
      ...(archived
        ? {
            action: {
              label: "Undo",
              onClick: () =>
                void edit({ ...task, archived }, { archived: false }),
            },
          }
        : {}),
    });
  };
  const copy = (text: string, done: string) =>
    attempt(async () => {
      await navigator.clipboard.writeText(text);
      ui.toast({ message: done });
    });
  return { archive, attempt, copy, edit, tell };
}

export function useNames() {
  const { state } = usePage();
  const { person } = useMembers();
  return {
    lane: (task: Task) => laneFor(state.lanes, task).name,
    label: (id: string) =>
      state.labels.find((label) => label.id === id)?.name ?? "a deleted label",
    module: (id: string) =>
      state.modules.find((module) => module.id === id)?.name ??
      "a deleted module",
    person: (pubkey: string) => person(pubkey).name,
    task: (id: string) => {
      const task = state.tasks.find((other) => other.id === id);
      return task ? `#${task.number} ${task.title}` : "a deleted task";
    },
  };
}
