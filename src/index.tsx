/** The plugin: a button in each channel's header opens its tasks in a tab in
 * the centre, chats show tasks as cards, and agents get tools to work with
 * them. */
import * as React from "react";
import { hasTasks } from "./board.ts";
import { createBoards } from "./boards.ts";
import { channelOfTab, PAGE, type Place, placeOf, tabOf } from "./links.ts";
import { PLUGIN_ID } from "./task.ts";
import { type Agents, addTools } from "./tools.ts";
import {
  announceBlocks,
  announceComplete,
  announceNext,
} from "./ui/announce.ts";
import { type Services, useConnection } from "./ui/ChannelPage.tsx";
import { chatParts } from "./ui/cards.tsx";
import { MyTasks, Pressing, Preview } from "./ui/Home.tsx";
import { createHomes } from "./ui/homes.ts";
import type { Conversation, HostUi, Relay, UseSplit } from "./ui/host.ts";
import { Icon, iconAddress } from "./ui/icons.tsx";
import { useKeptPane } from "./ui/pane.ts";
import { announceReopened } from "./ui/reopened.ts";
import { Tasks } from "./ui/Tasks.tsx";

type Launcher = Readonly<{
  context: Readonly<{ channelId: string }>;
  open(target: string): boolean;
}>;
type PanelProps = Readonly<{
  /** The conversation it was opened from. */
  context?: Readonly<{ channelId: string }>;
  target: string;
}>;
/** A link names its place in `params`, a page visit in `route`. */
type PageNavigation = Readonly<{
  target: Readonly<{
    params?: unknown;
    route?: Readonly<{ params?: unknown }>;
  }>;
}>;
type ConversationFocus = Readonly<{
  snapshot(): Readonly<{ channelId: string }> | undefined;
}>;
type Context = Readonly<{
  relay: Relay;
  panels: Readonly<{
    ui: Readonly<{ useSplit: UseSplit }>;
    register(panel: object): void;
    requestOpen(
      request: Readonly<{ target: string; channelId: string }>,
    ): boolean;
    useTabTitle?(label: string, icon?: React.ReactNode): void;
  }>;
  pages: Readonly<{ register(page: object): void }>;
  navigation: Readonly<{ open(target: object): unknown }>;
  conversation: Conversation &
    Readonly<{
      registerMessage(renderer: object): void;
      registerLink(renderer: object): void;
      registerLinkPreview(renderer: object): void;
    }>;
  reflect: Readonly<{
    get(name: "ui"): HostUi | undefined;
    get(name: "conversationFocus"): ConversationFocus | undefined;
  }>;
  effect(start: () => () => void): void;
  /** Runs `start` where, and while, those services are there. */
  inject(
    services: readonly ["agents"],
    start: (scope: Readonly<{ agents: Agents }>) => void,
  ): void;
}>;

export function apply(ctx: Context) {
  const { conversation, navigation, pages, panels, relay } = ctx;
  const ui = ctx.reflect.get("ui");
  if (!ui) throw new Error("Update Buzz to use Channel Tasks.");
  const unsent = () =>
    ui.toast({
      message: "Saved, but unable to send the message.",
      tone: "error",
    });
  const boards = createBoards({
    next: announceNext,
    blocks: (...change) => void announceBlocks(...change).catch(unsent),
    complete: (...change) => void announceComplete(...change).catch(unsent),
    reopened: (...change) => announceReopened(ui, ...change),
  });
  const homes = createHomes(boards);
  ctx.effect(() => () => {
    homes.close();
    boards.close();
  });
  const openBeside = (target: string, channel: string) => {
    const beside = ctx.reflect.get("conversationFocus")?.snapshot();
    return panels.requestOpen({
      target,
      channelId: beside?.channelId ?? channel,
    });
  };
  const services: Services = {
    boards,
    homes,
    openPage(place) {
      if (place?.task) boards.show(place);
      void navigation.open({
        version: 1,
        kind: "page",
        pluginId: PLUGIN_ID,
        pageId: PAGE,
        ...(place
          ? { route: { version: 1, params: { channel: place.channel } } }
          : {}),
      });
    },
    follow(place: Required<Place>) {
      boards.show(place);
      return openBeside(tabOf(place.channel), place.channel);
    },
    openBeside,
    relay,
    ui,
    useSplit: panels.ui.useSplit,
    conversation,
  };
  const icon = <Icon name="board" />;

  panels.register({
    id: "tasks",
    title: "Tasks",
    // Kept open, and opened by its address, the tab can go to the centre.
    keepOpen: true,
    channelPlacement: "tab",
    tabIcon: () => icon,
    matches: (target: string) => !!channelOfTab(target),
    channelLauncher: ({ context, open }: Launcher) => (
      <OpenTasks
        channel={context.channelId}
        open={open}
        relay={relay}
        ui={ui}
      />
    ),
    component: function TasksTab({ context, target }: PanelProps) {
      const session = useConnection(relay);
      const channel = channelOfTab(target);
      useKeptPane(target);
      // Beside another conversation, a tab says whose tasks it has.
      const elsewhere = !!context && context.channelId !== channel;
      const name =
        elsewhere && channel && session?.channels.get?.(channel)?.name;
      panels.useTabTitle?.(name ? `Tasks · ${name}` : "Tasks", icon);
      return channel ? <Tasks channel={channel} services={services} /> : null;
    },
  });
  // The viewer's tasks of all channels, or one channel's: also where a link
  // opens when no conversation is there to open it beside.
  pages.register({
    id: PAGE,
    title: "Tasks",
    layout: "workspace",
    icon: iconAddress("board"),
    primary: true,
    badge: () => <Pressing services={services} />,
    preview: ({ close }: { close(): void }) => (
      <Preview close={close} services={services} />
    ),
    route: { version: 1, validate: (params: unknown) => !!placeOf(params) },
    component: function TasksPage({
      navigation,
    }: {
      navigation?: PageNavigation;
    }) {
      const target = navigation?.target;
      const params = target?.params ?? target?.route?.params;
      const place = React.useMemo(() => placeOf(params), [params]);
      React.useEffect(() => {
        if (place?.task) boards.show(place);
      }, [place]);
      return place ? (
        <Tasks channel={place.channel} services={services} />
      ) : (
        <MyTasks services={services} />
      );
    },
  });
  const chat = chatParts(services);
  conversation.registerMessage(chat.message);
  conversation.registerLink(chat.link);
  conversation.registerLinkPreview(chat.preview);
  ctx.inject(["agents"], ({ agents }) => addTools(agents));
}

const noChannels = () => () => {};

/** Not in direct messages, nor in archived channels, where the app opens no
 * tabs. */
function OpenTasks({
  channel,
  open,
  relay,
  ui,
}: {
  channel: string;
  open(target: string): boolean;
  relay: Relay;
  ui: HostUi;
}) {
  const session = useConnection(relay);
  // The app makes a new object each time a channel is read, so only a yes or
  // no is kept.
  const offered = React.useSyncExternalStore(
    session?.channels.subscribeList ?? noChannels,
    () => {
      const about = session?.channels.get?.(channel);
      return !!about && !about.archived && hasTasks(about.channelType);
    },
  );
  if (!offered) return null;
  return (
    <ui.IconButton
      aria-label="Tasks"
      icon={<Icon name="board" />}
      onClick={() => open(tabOf(channel))}
      size="sm"
      title="Tasks"
    />
  );
}
