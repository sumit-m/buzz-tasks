/** A channel's tasks, as its tab shows them. */
import * as React from "react";
import type { Boards } from "../boards.ts";
import { type Filters, isFiltered, matches, NO_FILTERS } from "../filters.ts";
import { isUnfinished, type LaneType, laneFor } from "../settings.ts";
import { PLUGIN_ID, type Task, type TaskFields } from "../task.ts";
import { type Column, Kanban, List } from "./Board.tsx";
import {
  ChannelPage,
  Note,
  type Services,
  useBoard,
  useConnection,
} from "./ChannelPage.tsx";
import {
  ArchivedTasks,
  DeleteTask,
  NewTask,
  PermissionsDialog,
} from "./dialogs.tsx";
import type { UseSplit } from "./host.ts";
import { Icon } from "./icons.tsx";
import { type LaneDialog, LaneDialogs } from "./Lanes.tsx";
import { Overview, type Show } from "./Overview.tsx";
import { Styled, usePage, useWidth } from "./page.tsx";
import { ContextMenu } from "./popover.tsx";
import { type Ask, type Form, TaskMenu } from "./TaskMenu.tsx";
import { showTab, TaskPanel } from "./TaskPanel.tsx";
import { Search, Toolbar } from "./Toolbar.tsx";
import { DONE_DAYS, foldOf, useDisplay, useView } from "./view.ts";

/** Room for two lanes and a bit; below it Kanban shows as the list. */
const KANBAN_WIDTH = 640;
/** Room for a task next to the board; below it the task takes its place. */
export const BESIDE_WIDTH = 760;
export const PANEL_WIDTH = 360;
export const PANEL_MIN_WIDTH = 300;

export function Tasks({
  channel,
  services,
}: {
  channel: string;
  services: Services;
}) {
  const { boards, relay, useSplit } = services;
  const session = useConnection(relay);
  const { board, error } = useBoard(boards, session, channel);
  if (!session || !board) return <Note text={error ?? "Connecting…"} />;
  return (
    <ChannelPage
      board={board}
      channel={channel}
      key={channel}
      services={services}
      session={session}
    >
      <Pages boards={boards} useSplit={useSplit} />
    </ChannelPage>
  );
}

type Dialog =
  | Readonly<{ kind: "archived" | "new" | "permissions" }>
  | Readonly<{ kind: "delete"; task: Task }>;

/** A new task starts as what the person is looking at. */
const suggested = (filters: Filters): Partial<TaskFields> =>
  ({
    ...(filters.kinds.length === 1 ? { kind: filters.kinds[0] } : {}),
    ...(filters.priorities.length === 1
      ? { priority: filters.priorities[0] }
      : {}),
    ...(filters.modules.length === 1 ? { module: filters.modules[0] } : {}),
    labels: filters.labels,
  }) as Partial<TaskFields>;

function Pages({ boards, useSplit }: { boards: Boards; useSplit: UseSplit }) {
  const { board, channel, openTask, session, state, today, ui } = usePage();
  const [view, setView] = useView(channel);
  const [display, setDisplay] = useDisplay();
  const { overview } = display;
  const { handle, ref: root } = useSplit(
    session.scope,
    `${PLUGIN_ID}.task`,
    PANEL_WIDTH,
    PANEL_MIN_WIDTH,
  );
  const width = useWidth(root);
  const [dialog, setDialog] = React.useState<Dialog>();
  /** The task whose title is a field on its card. */
  const [renaming, setRenaming] = React.useState<string>();
  /** The task whose panel has a form open, and which. */
  const [filling, setFilling] = React.useState<{ id: string; what: Form }>();
  /** The panel's tab, kept from one task to the next. */
  /** The lane to bring into view once the tasks show. */
  const [sought, setSought] = React.useState<LaneType>();
  const [laneDialog, setLaneDialog] = React.useState<LaneDialog>();
  const [menu, setMenu] = React.useState<{
    x: number;
    y: number;
    id: string;
  }>();
  const openId = React.useSyncExternalStore(boards.subscribe, () =>
    boards.openTask(channel),
  );
  const open = state.tasks.find(({ id }) => id === openId);
  const pointed = menu && state.tasks.find(({ id }) => id === menu.id);
  const wide = width >= KANBAN_WIDTH;
  const beside = width >= BESIDE_WIDTH;
  /** A task in place of the board, for want of room. */
  const alone = open && !beside;
  const search = view.search ?? "";
  const narrowed = isFiltered(view.filters) || !!search.trim();
  const days = DONE_DAYS[display.doneWindow];
  const since = days && Date.now() / 1000 - days * 86_400;
  const shown = state.tasks.filter(({ archived }) => !archived);
  const columns: Column[] = state.lanes.lanes
    .filter(({ type }) => !display.hiddenLanes.includes(type))
    .map((lane) => {
      const all = shown.filter(
        (task) => laneFor(state.lanes, task).id === lane.id,
      );
      const finished = !isUnfinished(lane);
      const wanted = all.filter((task) =>
        matches(task, view.filters, search, { finished, today }),
      );
      const recent =
        since && finished
          ? wanted.filter((task) => (task.finishedAt ?? task.updatedAt) > since)
          : wanted;
      return {
        lane,
        all,
        shown: recent,
        older: wanted.length - recent.length,
      };
    });
  const props = {
    columns,
    narrowed,
    onDialog: setLaneDialog,
    onRename: setRenaming,
    renaming,
    selected: open?.id,
  };
  const about = session.channels.get?.(channel);
  const joinable = !state.role && about?.visibility === "public";
  const readOnly = state.archived
    ? "This channel is archived. Its tasks can only be viewed."
    : joinable
      ? "Join the channel to add and change tasks."
      : board.can("editTasks") || board.can("addTasks")
        ? undefined
        : "You can view tasks here.";
  const onAsk: Ask = (what, task) => {
    if (what === "rename") return setRenaming(task.id);
    if (what === "delete") return setDialog({ kind: what, task });
    openTask(task.id);
    setFilling({ id: task.id, what });
    showTab("Details");
  };
  const close = () => setDialog(undefined);
  const nothing = columns.every(({ older, shown }) => !shown.length && !older);
  const kanban = display.layout === "kanban" && wide;
  /** From the Overview to the tasks, as they were last shown. */
  const show: Show = ({ filters, lane }) => {
    setView({ filters: { ...NO_FILTERS, ...filters }, search: undefined });
    const wanted = state.lanes.lanes
      .filter(({ type }) => type === lane)
      .map((one) => foldOf(channel, one));
    setDisplay({
      overview: false,
      foldedLanes: display.foldedLanes.filter((one) => !wanted.includes(one)),
      ...(filters ? { filters: true } : {}),
    });
    setSought(lane);
  };
  React.useLayoutEffect(() => {
    if (!sought || overview) return;
    root.current
      ?.querySelector(`[data-lane="${sought}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    setSought(undefined);
  }, [overview, root, sought]);

  const above = (
    <>
      <Toolbar
        onArchived={() => setDialog({ kind: "archived" })}
        onNew={() => setDialog({ kind: "new" })}
        onPermissions={() => setDialog({ kind: "permissions" })}
        wide={wide}
      />
      {overview ? null : <Search />}
      {readOnly ? <p className="cht-banner">{readOnly}</p> : null}
      {state.status === "error" ? (
        <p className="cht-banner">
          {state.error}{" "}
          <button
            className="cht-plain"
            onClick={() => void board.retry()}
            type="button"
          >
            Try again
          </button>
        </p>
      ) : null}
      {state.partial ? (
        <p className="cht-banner">
          This channel has too many tasks to show all: finished ones are left
          out.
        </p>
      ) : null}
      {nothing && narrowed && !kanban && !overview ? (
        <p className="cht-banner">No task matches.</p>
      ) : null}
      {!shown.length && (overview || !wide) ? (
        <ui.EmptyState
          description={
            board.can("addTasks")
              ? `Add what needs doing. Everyone in the ${state.solo ? "chat" : "channel"} sees it.`
              : undefined
          }
          frame="none"
          icon={<Icon name="board" size={24} />}
          title="No tasks yet"
        />
      ) : null}
    </>
  );
  return (
    <Styled
      className="cht-root"
      onContextMenu={(event) => {
        const card = (event.target as Element).closest<HTMLElement>(
          "[data-task]",
        );
        const id = card?.dataset.task;
        if (!id || id === renaming) return;
        event.preventDefault();
        setMenu({ x: event.clientX, y: event.clientY, id });
      }}
      onKeyDown={(event) => {
        // The task closes first; without one the app closes the tab.
        const { currentTarget: page, target } = event;
        if (event.key !== "Escape" || event.defaultPrevented || !open) return;
        if (!page.contains(target as Node)) return;
        event.stopPropagation();
        const field = target as HTMLElement;
        if (field.isContentEditable) return field.blur();
        boards.show({ channel });
        requestAnimationFrame(() =>
          page
            .querySelector<HTMLElement>(`[data-task="${open.id}"]`)
            ?.focus({ preventScroll: true }),
        );
      }}
    >
      <div className="cht-pages" ref={root}>
        {alone ? null : above}
        <div className="cht-work" data-beside={(open && beside) || undefined}>
          {alone ? null : overview ? (
            shown.length ? (
              <Overview
                onRename={setRenaming}
                onShow={show}
                renaming={renaming}
                selected={open?.id}
              />
            ) : null
          ) : kanban ? (
            <Kanban {...props} />
          ) : (
            <List {...props} />
          )}
          {open ? (
            <TaskPanel
              handle={beside ? handle : null}
              key={open.id}
              filling={filling?.id === open.id ? filling.what : undefined}
              onAsk={onAsk}
              onFill={(what) => setFilling(what && { id: open.id, what })}
              task={open}
            />
          ) : null}
        </div>
      </div>
      {menu && pointed ? (
        <ContextMenu
          at={menu}
          key={`${menu.x} ${menu.y}`}
          label={`Task #${pointed.number}`}
          onClose={() => setMenu(undefined)}
        >
          <TaskMenu onAsk={onAsk} task={pointed} />
        </ContextMenu>
      ) : null}
      {dialog?.kind === "new" ? (
        <NewTask
          from={suggested(overview ? NO_FILTERS : view.filters)}
          onClose={close}
        />
      ) : null}
      {dialog?.kind === "archived" ? <ArchivedTasks onClose={close} /> : null}
      {dialog?.kind === "permissions" ? (
        <PermissionsDialog onClose={close} />
      ) : null}
      {dialog?.kind === "delete" ? (
        <DeleteTask onClose={close} task={dialog.task} />
      ) : null}
      <LaneDialogs
        dialog={laneDialog}
        onClose={() => setLaneDialog(undefined)}
      />
    </Styled>
  );
}
