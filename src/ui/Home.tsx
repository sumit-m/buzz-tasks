/** The viewer's tasks of all their channels: the page behind the sidebar's
 * entry, the number on it, and what it shows on hover. */
import * as React from "react";
import { agendaOf, GROUP_NAME, isLate, pressing } from "../agenda.ts";
import type { HomeTask } from "../home.ts";
import { PLUGIN_ID } from "../task.ts";
import { ChannelMenu, useTargets } from "./AddLine.tsx";
import {
  ChannelPage,
  Note,
  type Services,
  useBoard,
  useConnection,
} from "./ChannelPage.tsx";
import { Day } from "./Day.tsx";
import { DeleteTask, NewTask } from "./dialogs.tsx";
import { FinishParts } from "./FinishParts.tsx";
import { HomeList } from "./HomeList.tsx";
import {
  ChannelButton,
  ChannelName,
  type HomePage,
  HomeProvider,
  useChannels,
  useHomePage,
} from "./homeParts.tsx";
import {
  type Everywhere,
  setHomeView,
  useEverywhere,
  useHomeView,
  VIEWS,
} from "./homes.ts";
import type { PageSession } from "./host.ts";
import { Icon } from "./icons.tsx";
import { Styled, UiContext, usePage, useWidth } from "./page.tsx";
import { Menu, MenuItem } from "./popover.tsx";
import type { Form } from "./TaskMenu.tsx";
import { TaskPanel } from "./TaskPanel.tsx";
import { BESIDE_WIDTH, PANEL_MIN_WIDTH, PANEL_WIDTH } from "./Tasks.tsx";
import { Week } from "./Week.tsx";

const VIEW_NAME = { day: "Day", week: "Week", list: "List" } as const;
/** Channels have buttons as far as there is room; the others are in a menu. */
const BUTTON_WIDTH = 160;
const REST_WIDTH = { day: 640, week: 640, list: 810 } as const;
const MOST_BUTTONS = 5;

export function MyTasks({ services }: { services: Services }) {
  const session = useConnection(services.relay);
  return session ? (
    <Loaded key={session.scope} services={services} session={session} />
  ) : (
    <Note text="Connecting…" />
  );
}

function Loaded({
  services,
  session,
}: {
  services: Services;
  session: PageSession;
}) {
  const { error, found } = useEverywhere(services, session);
  if (!found) return <Note text={error ?? "Loading tasks…"} />;
  const { home, state } = found;
  if (state.status === "loading") return <Note text="Loading tasks…" />;
  if (state.status === "error" && !state.tasks.length)
    return (
      <Note text={state.error ?? "Unable to load your tasks."}>
        <services.ui.Button onClick={home.retry} size="sm" variant="subtle">
          Try again
        </services.ui.Button>
      </Note>
    );
  return <Pages everywhere={found} services={services} />;
}

function Pages({
  everywhere,
  services,
}: {
  everywhere: Everywhere;
  services: Services;
}) {
  const { homes, openPage, ui, useSplit } = services;
  const { mine, session, state, today, viewer } = everywhere;
  const { everyone, view } = useHomeView();
  const [only, setOnly] = React.useState<string>();
  const [adding, setAdding] = React.useState(false);
  const [finishing, setFinishing] = React.useState<HomeTask>();
  const { handle, ref: root } = useSplit(
    session.scope,
    `${PLUGIN_ID}.task`,
    PANEL_WIDTH,
    PANEL_MIN_WIDTH,
  );
  const width = useWidth(root);
  const opened = React.useSyncExternalStore(homes.subscribe, homes.opened);
  const shown = everyone && !state.partial ? state.tasks : mine;
  const agenda = React.useMemo(
    () =>
      agendaOf(
        only ? shown.filter(({ channel }) => channel === only) : shown,
        viewer,
        today,
      ),
    [only, shown, viewer, today],
  );
  const related = React.useMemo(() => {
    const id = opened?.task;
    const parent = id && state.parents.get(id);
    return new Set(
      parent
        ? [parent.id]
        : [...state.parents].flatMap(([part, { id: its }]) =>
            its === id ? [part] : [],
          ),
    );
  }, [opened, state.parents]);
  const page: HomePage = {
    ...everywhere,
    ui,
    agenda,
    openId: opened?.task,
    related,
    finishParts: setFinishing,
    open: (one) =>
      homes.show(one && { channel: one.channel, task: one.task.id }),
    openPage,
  };
  React.useEffect(() => {
    if (!opened) return;
    const close = (event: KeyboardEvent) => {
      const at = event.target as HTMLElement;
      const page = root.current;
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // A press on a row leaves the focus around the page, a dialog has its own.
      if (!page?.contains(at) && !at.contains(page)) return;
      event.stopPropagation();
      if (at.isContentEditable) at.blur();
      else homes.show(undefined);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [homes, opened, root]);
  const beside = width >= BESIDE_WIDTH;
  const alone = opened && !beside;
  const nothing = !Object.values(agenda).some((tasks) => tasks.length);
  return (
    <UiContext.Provider value={ui}>
      <HomeProvider value={page}>
        <Styled className="cht-root">
          <div className="cht-pages cht-home" ref={root}>
            {alone ? null : (
              <>
                <h1 className="cht-hhead">
                  <Icon name="board" />
                  Tasks
                </h1>
                <Toolbar
                  many={shown}
                  onNew={() => setAdding(true)}
                  onOnly={setOnly}
                  only={only}
                  buttons={Math.min(
                    MOST_BUTTONS,
                    Math.floor((width - REST_WIDTH[view]) / BUTTON_WIDTH),
                  )}
                />
                {state.status === "error" ? (
                  <p className="cht-banner">
                    {state.error}{" "}
                    <button
                      className="cht-plain"
                      onClick={everywhere.home.retry}
                      type="button"
                    >
                      Try again
                    </button>
                  </p>
                ) : null}
                {state.partial ? (
                  <p className="cht-banner">
                    Your channels have too many tasks to show them all, so you
                    only see the ones assigned to you.
                  </p>
                ) : null}
              </>
            )}
            <div
              className="cht-work"
              data-beside={(opened && beside) || undefined}
            >
              {alone ? null : (
                <div className="cht-hview" data-view={view}>
                  {view === "day" ? (
                    <Day />
                  ) : view === "week" ? (
                    <Week />
                  ) : nothing ? (
                    <ui.EmptyState
                      description={
                        everyone
                          ? undefined
                          : "Tasks show up here when they're assigned to you or your agents, or when they need your answer."
                      }
                      frame="none"
                      icon={<Icon name="board" size={24} />}
                      title={
                        everyone
                          ? "No open tasks in your channels"
                          : "No tasks for you"
                      }
                    />
                  ) : (
                    <HomeList />
                  )}
                </div>
              )}
              {opened ? (
                <Beside
                  handle={beside ? handle : null}
                  key={opened.channel}
                  place={opened}
                  services={services}
                />
              ) : null}
            </div>
          </div>
          {finishing ? (
            <FinishHere
              key={finishing.task.id}
              one={finishing}
              onClose={() => setFinishing(undefined)}
              services={services}
            />
          ) : null}
          {adding ? (
            <NewHere onClose={() => setAdding(false)} services={services} />
          ) : null}
        </Styled>
      </HomeProvider>
    </UiContext.Provider>
  );
}

function Toolbar({
  buttons,
  many,
  onNew,
  onOnly,
  only,
}: {
  /** How many channels have one. */
  buttons: number;
  /** Every task they are for. */
  many: readonly HomeTask[];
  onNew(): void;
  onOnly(channel: string | undefined): void;
  /** The one channel shown. */
  only: string | undefined;
}) {
  const { state, today } = useHomePage();
  const { by, everyone, view } = useHomeView();
  const about = useChannels();
  const { all } = useTargets();
  const open = many.filter(({ lane }) => lane !== "done" && lane !== "backlog");
  const channels = [
    ...new Set([
      ...open.map(({ channel }) => channel),
      ...(only ? [only] : []),
    ]),
  ]
    .map((id) => {
      const its = open.filter(({ channel }) => channel === id);
      return {
        id,
        count: its.length,
        late: its.filter((one) => isLate(one, today)).length,
      };
    })
    .sort(
      (a, b) =>
        b.count - a.count || about(a.id).name.localeCompare(about(b.id).name),
    );
  const room = buttons > 0;
  const shown = room ? channels.slice(0, buttons) : [];
  // The one chosen from the menu stays in sight.
  const chosen = channels.find(({ id }) => id === only);
  if (chosen && room && !shown.includes(chosen)) shown.splice(-1, 1, chosen);
  const others = channels.filter((channel) => !shown.includes(channel));
  const choice = (label: string, on: boolean, choose: () => void) => (
    <button aria-pressed={on} key={label} onClick={choose} type="button">
      {label}
    </button>
  );
  const button = ({ count, id, late }: (typeof channels)[number]) => (
    <button
      aria-pressed={id === only}
      className="cht-hchip"
      key={id}
      onClick={() => onOnly(id === only ? undefined : id)}
      type="button"
    >
      <ChannelName id={id} size={16} />
      <span>{count}</span>
      {late ? <em>{late} late</em> : null}
    </button>
  );
  return (
    <div className="cht-hbar">
      <span className="cht-layouts cht-hwords">
        {VIEWS.map((name) =>
          choice(VIEW_NAME[name], view === name, () =>
            setHomeView({ view: name }),
          ),
        )}
      </span>
      {view === "list" ? (
        <span className="cht-layouts cht-hwords">
          {choice("By date", by === "date", () => setHomeView({ by: "date" }))}
          {choice("By channel", by === "channel", () =>
            setHomeView({ by: "channel" }),
          )}
        </span>
      ) : null}
      {channels.length > 1 || only ? (
        <span className="cht-hchips">
          {room ? (
            <button
              aria-pressed={!only}
              className="cht-hchip"
              onClick={() => onOnly(undefined)}
              type="button"
            >
              All <span>{open.length}</span>
            </button>
          ) : null}
          {shown.map(button)}
          {others.length ? (
            <Menu
              className="cht-hchip"
              label="Channels"
              trigger={
                <>
                  {room ? (
                    `${others.length} more`
                  ) : only ? (
                    <ChannelName id={only} size={16} />
                  ) : (
                    "All channels"
                  )}
                  <Icon name="caret" size={14} />
                </>
              }
            >
              {room ? null : (
                <MenuItem checked={!only} onSelect={() => onOnly(undefined)}>
                  All channels
                </MenuItem>
              )}
              {others.map(({ count, id }) => (
                <MenuItem
                  checked={id === only}
                  key={id}
                  onSelect={() => onOnly(id)}
                >
                  <ChannelName id={id} size={14} />
                  <span className="cht-none">{count}</span>
                </MenuItem>
              ))}
            </Menu>
          ) : null}
        </span>
      ) : null}
      <span className="cht-space" />
      {state.partial ? null : (
        <span className="cht-layouts cht-hwords">
          {choice("Mine", !everyone, () => setHomeView({ everyone: false }))}
          {choice("Everyone's", everyone, () =>
            setHomeView({ everyone: true }),
          )}
        </span>
      )}
      {all.length ? (
        <button
          aria-label="New task"
          className="cht-new"
          onClick={onNew}
          type="button"
        >
          <Icon name="plus" size={14} />
          <span>{room ? "New task" : "New"}</span>
        </button>
      ) : null}
    </div>
  );
}

/** A task's own panel, on its channel's board. */
function Beside({
  handle,
  place: { channel, task },
  services,
}: {
  handle: React.ReactNode;
  place: Readonly<{ channel: string; task: string }>;
  services: Services;
}) {
  const { session } = useHomePage();
  const { board, error } = useBoard(services.boards, session, channel);
  const { homes, openPage } = services;
  const close = () => homes.show(undefined);
  if (!board)
    return (
      <aside className="cht-panel" data-beside={handle ? "" : undefined}>
        <Note text={error ?? "Loading…"} />
      </aside>
    );
  return (
    <ChannelPage
      board={board}
      channel={channel}
      closeTask={(id) => {
        if (homes.opened()?.task === id) close();
      }}
      frame={(note) => (
        <aside className="cht-panel" data-beside={handle ? "" : undefined}>
          {note}
        </aside>
      )}
      openTask={(id) => homes.show(id ? { channel, task: id } : undefined)}
      services={services}
      session={session}
    >
      <Panel
        handle={handle}
        id={task}
        onGone={close}
        showNumber={(number) => (
          <ChannelButton
            hint={(name) => `Show in ${name}`}
            id={channel}
            onClick={() => openPage({ channel, task })}
          >
            <span className="cht-id">{number}</span>
          </ChannelButton>
        )}
      />
    </ChannelPage>
  );
}

function Panel({
  handle,
  id,
  onGone,
  showNumber,
}: {
  handle: React.ReactNode;
  id: string;
  onGone(): void;
  showNumber: React.ComponentProps<typeof TaskPanel>["showNumber"];
}) {
  const { state } = usePage();
  const [filling, setFilling] = React.useState<{ id: string; what: Form }>();
  const [deleting, setDeleting] = React.useState(false);
  const task = state.tasks.find((one) => one.id === id);
  // One just added is on its way.
  const missing = !task;
  React.useEffect(() => {
    if (!missing) return;
    const timer = setTimeout(onGone, 3_000);
    return () => clearTimeout(timer);
  });
  if (!task) return null;
  return (
    <>
      <TaskPanel
        filling={filling?.id === id ? filling.what : undefined}
        handle={handle}
        key={id}
        onAsk={() => setDeleting(true)}
        onFill={(what) => setFilling(what && { id, what })}
        showNumber={showNumber}
        task={task}
      />
      {deleting ? (
        <DeleteTask onClose={() => setDeleting(false)} task={task} />
      ) : null}
    </>
  );
}

/** The question about a task's subtasks, on its channel's board. */
function FinishHere({
  one: { channel, task },
  onClose,
  services,
}: {
  one: HomeTask;
  onClose(): void;
  services: Services;
}) {
  const { session } = useHomePage();
  const { board } = useBoard(services.boards, session, channel);
  // Nothing shows until it has loaded.
  const nothing = () => <></>;
  return board ? (
    <ChannelPage
      board={board}
      channel={channel}
      frame={nothing}
      services={services}
      session={session}
    >
      <Finish id={task.id} onClose={onClose} />
    </ChannelPage>
  ) : null;
}
function Finish({ id, onClose }: { id: string; onClose(): void }) {
  const { state } = usePage();
  const task = state.tasks.find((one) => one.id === id);
  const done = state.lanes.lanes.find(({ type }) => type === "done");
  return task && done ? (
    <FinishParts changes={{ lane: done.id }} onClose={onClose} task={task} />
  ) : null;
}

/** The New task dialog, with the channel to choose. */
function NewHere({
  onClose,
  services,
}: {
  onClose(): void;
  services: Services;
}) {
  const { session, viewer } = useHomePage();
  const { chosen } = useTargets();
  const { board } = useBoard(services.boards, session, chosen ?? "");
  // While another channel loads, the dialog stays as it is.
  const [ready, setReady] = React.useState<{
    board: NonNullable<typeof board>;
    channel: string;
  }>();
  React.useEffect(() => {
    if (!board || !chosen) return;
    const look = () => {
      if (board.snapshot().status === "ready")
        setReady({ board, channel: chosen });
    };
    look();
    return board.subscribe(look);
  }, [board, chosen]);
  if (!ready || !chosen) return null;
  return (
    <ChannelPage
      board={ready.board}
      channel={ready.channel}
      openTask={(id) =>
        services.homes.show(
          id ? { channel: ready.channel, task: id } : undefined,
        )
      }
      services={services}
      session={session}
    >
      <NewTask
        from={{ assignees: [viewer] }}
        into={<ChannelMenu className="cht-control" value={chosen} />}
        onClose={onClose}
      />
    </ChannelPage>
  );
}

/** How many can't wait, on the sidebar's entry. */
export function Pressing({ services }: { services: Services }) {
  const session = useConnection(services.relay);
  return session ? <Count services={services} session={session} /> : null;
}
function usePressing(services: Services, session: PageSession) {
  const { found } = useEverywhere(services, session);
  const agenda = found && agendaOf(found.mine, found.viewer, found.today);
  return { agenda, found, tasks: agenda ? pressing(agenda) : [] };
}
function Count({
  services,
  session,
}: {
  services: Services;
  session: PageSession;
}) {
  const { CountBadge } = services.ui;
  const count = usePressing(services, session).tasks.length;
  if (!count) return null;
  const label = `${count} waiting for you, late or due today`;
  return CountBadge ? (
    <CountBadge count={count} label={label} />
  ) : (
    <Styled aria-label={label} as="span" className="cht-count" role="img">
      {count}
    </Styled>
  );
}

const PREVIEWED = 8;
/** Those, while the pointer rests on the entry. */
export function Preview({
  close,
  services,
}: {
  close(): void;
  services: Services;
}) {
  const session = useConnection(services.relay);
  return session ? (
    <Few close={close} services={services} session={session} />
  ) : null;
}
function Few({
  close,
  services,
  session,
}: {
  close(): void;
  services: Services;
  session: PageSession;
}) {
  const { agenda, found, tasks } = usePressing(services, session);
  if (!found || !agenda) return null;
  const open = (one?: HomeTask) => {
    if (one) services.homes.show({ channel: one.channel, task: one.task.id });
    services.openPage();
    close();
  };
  const first = new Set(tasks.slice(0, PREVIEWED));
  return (
    <HomeProvider
      value={{
        ...found,
        agenda,
        open,
        openId: undefined,
        related: new Set(),
        finishParts: () => {},
        openPage: services.openPage,
        ui: services.ui,
      }}
    >
      <Styled className="cht-hpreview">
        {tasks.length ? null : <p>Nothing needs your attention today.</p>}
        {(["waiting", "late", "today"] as const).map((name) => {
          const some = agenda[name].filter((one) => first.has(one));
          return some.length ? (
            <section key={name}>
              <h3 data-tone={name === "today" ? undefined : "red"}>
                {GROUP_NAME[name]}
              </h3>
              {some.map((one) => (
                <button
                  className="cht-hfew"
                  key={one.task.id}
                  onClick={() => open(one)}
                  type="button"
                >
                  <span className="cht-cut">{one.task.title}</span>
                  <span className="cht-hchannel">
                    <ChannelName id={one.channel} />
                  </span>
                </button>
              ))}
            </section>
          ) : null;
        })}
        {tasks.length > PREVIEWED ? (
          <button className="cht-plain" onClick={() => open()} type="button">
            {tasks.length - PREVIEWED} more
          </button>
        ) : null}
      </Styled>
    </HomeProvider>
  );
}
