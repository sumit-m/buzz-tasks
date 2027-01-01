/** What the pages of a channel's tasks stand on: the connection, the
 * channel's board, and everything their parts reach for. */
import * as React from "react";
import type { Board } from "../board.ts";
import type { Boards } from "../boards.ts";
import { dayOf } from "../dates.ts";
import type { Place } from "../links.ts";
import { blockedTasks } from "../relations.ts";
import { familiesOf } from "../subtasks.ts";
import type { Task, TaskFields } from "../task.ts";
import { FinishParts } from "./FinishParts.tsx";
import type { Homes } from "./homes.ts";
import type {
  Conversation,
  HostUi,
  PageSession,
  Relay,
  UseSplit,
} from "./host.ts";
import {
  messageOf,
  type Page,
  PageProvider,
  Styled,
  UiContext,
} from "./page.tsx";

export type Services = Readonly<{
  boards: Boards;
  /** Opens a task beside the conversation in view; false when none is. */
  follow(place: Required<Place>): boolean;
  openBeside(target: string, channel: string): boolean;
  /** Opens a channel's tasks on the plugin's own page, or that of all. */
  openPage(place?: Place): void;
  homes: Homes;
  relay: Relay;
  ui: HostUi;
  useSplit: UseSplit;
  conversation: Conversation;
}>;

export function useConnection(relay: Relay): PageSession | undefined {
  const { session, status } = React.useSyncExternalStore(
    relay.subscribe,
    relay.snapshot,
  );
  return status === "ready" ? session : undefined;
}

/** The channel's board while this is shown, or why there is none. */
export function useBoard(
  boards: Boards,
  session: PageSession | undefined,
  channel: string,
): Readonly<{ board?: Board; error?: string }> {
  const [found, setFound] = React.useState<{ board?: Board; error?: string }>(
    {},
  );
  React.useEffect(() => {
    if (!session) return;
    try {
      const { board, done } = boards.use(session, channel);
      setFound({ board });
      return done;
    } catch (reason) {
      setFound({ error: messageOf(reason) });
    }
  }, [boards, session, channel]);
  return found;
}

const today = () => dayOf(new Date());
export function useToday(): string {
  const [day, setDay] = React.useState(today);
  React.useEffect(() => {
    const timer = setInterval(() => setDay(today()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return day;
}

export const Note = ({
  children,
  text,
}: {
  children?: React.ReactNode;
  text: string;
}) => (
  <Styled className="cht-root cht-center">
    <p>{text}</p>
    {children}
  </Styled>
);

/** Everything the parts of the channel's pages reach for, around `children`,
 * once its tasks are loaded. */
export function ChannelPage({
  board,
  channel,
  children,
  closeTask,
  frame = (note) => note,
  openTask,
  services,
  session,
}: {
  board: Board;
  channel: string;
  children: React.ReactNode;
  /** Where its tasks open, when not in the channel's own tab. */
  closeTask?: Page["closeTask"];
  openTask?: Page["openTask"];
  /** Around what it says while there are no tasks to show. */
  frame?(note: React.ReactElement): React.ReactElement;
  services: Services;
  session: PageSession;
}) {
  const { boards, conversation, ui } = services;
  const state = React.useSyncExternalStore(board.subscribe, board.snapshot);
  const today = useToday();
  const { lanes, tasks } = state;
  const blocked = React.useMemo(
    () => blockedTasks(tasks, lanes),
    [tasks, lanes],
  );
  const families = React.useMemo(() => familiesOf(tasks), [tasks]);
  const [finishing, setFinishing] = React.useState<{
    task: Task;
    changes: Partial<TaskFields>;
  }>();
  if (state.status === "error" && !state.tasks.length)
    return frame(
      <Note text={state.error ?? "Unable to load tasks."}>
        <ui.Button
          onClick={() => void board.retry()}
          size="sm"
          variant="subtle"
        >
          Try again
        </ui.Button>
      </Note>,
    );
  if (state.status === "loading") return frame(<Note text="Loading tasks…" />);
  const page: Page = {
    ui,
    conversation,
    session,
    channel,
    viewer: session.viewer ?? "",
    board,
    state,
    today,
    blocked,
    families,
    finishParts: (task, changes) => setFinishing({ task, changes }),
    openBeside: (target) => services.openBeside(target, channel),
    openTask: openTask ?? ((task) => boards.show({ channel, task })),
    closeTask:
      closeTask ??
      ((task) => {
        if (boards.openTask(channel) === task) boards.show({ channel });
      }),
    hold: () => boards.use(session, channel).done,
  };
  return (
    <UiContext.Provider value={ui}>
      <PageProvider value={page}>
        {children}
        {finishing ? (
          <FinishParts
            {...finishing}
            key={finishing.task.id}
            onClose={() => setFinishing(undefined)}
          />
        ) : null}
      </PageProvider>
    </UiContext.Provider>
  );
}
