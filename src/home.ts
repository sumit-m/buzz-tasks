/** The unfinished tasks of every channel the viewer is in, and those finished
 * today, kept current while open. One live set has many channels in it, so
 * none has a board of its own until one of its tasks is changed. */
import { type Board, type EditResult, hasTasks, TYPE } from "./board.ts";
import type { LiveView } from "./port.ts";
import { RECORD_KIND, type RelayEvent, recordOf, tag } from "./record.ts";
import {
  type Action,
  DEFAULT_PERMISSIONS,
  isAdmin,
  may,
  type Permissions,
  type Roster,
  rolesHidden,
  rosterOf,
} from "./roles.ts";
import {
  DEFAULT_LANES,
  isUnfinished,
  type Lanes,
  type LaneType,
  laneFor,
  lanesOf,
  permissionsOf,
} from "./settings.ts";
import { familiesOf, type Progress, progressOf } from "./subtasks.ts";
import { type Task, type TaskFields, taskOf } from "./task.ts";

export type HomeTask = Readonly<{
  channel: string;
  task: Task;
  lane: LaneType;
}>;
export type HomeChannel = Readonly<{
  id: string;
  /** As the relay has it, for one the app has no name for. */
  name: string;
  /** False for an open channel where the viewer only has a task. */
  joined: boolean;
  lanes: Lanes;
  can(action: Action): boolean;
  isAgent(pubkey: string): boolean;
}>;
export type HomeState = Readonly<{
  status: "loading" | "ready" | "error";
  error?: string | undefined;
  /** Only the viewer's are here: there are more than the relay keeps live. */
  partial: boolean;
  tasks: readonly HomeTask[];
  channels: ReadonlyMap<string, HomeChannel>;
  /** What each subtask is a part of, and how many subtasks of a task are
   * done, as far as the viewer's channels show. */
  parents: ReadonlyMap<string, Task>;
  progress: ReadonlyMap<string, Progress>;
}>;

export type HomePort = Readonly<{
  viewer: string;
  /** The relay's own key: only it says who a channel's members are. */
  relay: string;
  /** The channels the viewer is in that have tasks. */
  channels(): readonly string[];
  /** Calls `listener` when those may have changed. */
  onChannels(listener: () => void): () => void;
  /** Calls `listener` when members or settings of `channels` may have. */
  onChange(channels: readonly string[], listener: () => void): () => void;
  live(filter: Readonly<Record<string, unknown>>): LiveView;
  read(
    filter: Readonly<Record<string, unknown>>,
    signal: AbortSignal,
  ): Promise<readonly RelayEvent[]>;
  /** A channel's board, until `done`. */
  board(channel: string): Readonly<{ board: Board; done(): void }>;
}>;

export type Home = ReturnType<typeof openHome>;

/** The relay takes 256 values in one request, types and statuses too. */
const CHANNELS_AT_ONCE = 250;
/** The newest of the finished tasks, to find today's among. */
const FINISHED = 200;
/** Of the viewer's in channels they aren't in. */
const ELSEWHERE = 200;
const READ_MS = 30_000;
const RETRY_MS = 10_000;
/** For what changes in bursts, as when several channels are joined at once. */
const SETTLE_MS = 400;
/** Nothing tells of a task in a channel the viewer isn't in. */
const LOOK_AGAIN_MS = 5 * 60_000;
const BOARD_MS = 20_000;

const chunks = <T>(all: readonly T[]) =>
  Array.from({ length: Math.ceil(all.length / CHANNELS_AT_ONCE) }, (_, at) =>
    all.slice(at * CHANNELS_AT_ONCE, (at + 1) * CHANNELS_AT_ONCE),
  );
const midnight = () => new Date().setHours(0, 0, 0, 0) / 1000;
const channelOf = (event: RelayEvent) => tag(event, "h") ?? "";

export function openHome(port: HomePort, startOfDay = midnight) {
  const { viewer } = port;
  const closed = new AbortController();
  const listeners = new Set<() => void>();
  let state: HomeState = {
    status: "loading",
    partial: false,
    tasks: [],
    channels: new Map(),
    parents: new Map(),
    progress: new Map(),
  };
  const set = (change: Partial<HomeState>) => {
    if (closed.signal.aborted) return;
    state = { ...state, ...change };
    for (const listener of [...listeners]) listener();
  };
  const read = (filter: object) =>
    port.read(
      { ...filter },
      AbortSignal.any([closed.signal, AbortSignal.timeout(READ_MS)]),
    );
  const current = (types: readonly string[], more: object) => ({
    artifact: "current",
    kinds: [RECORD_KIND],
    "#type": [...types],
    ...more,
  });

  /** The channels these were read for, in that order. */
  let joined: readonly string[] = [];
  let views: LiveView[] = [];
  let taskViews: LiveView[] = [];
  /** One of them ended, and won't go on by itself. */
  let broken = false;
  let finished: readonly RelayEvent[] = [];
  /** The finished subtasks of unfinished tasks, for how many are done. */
  let finishedParts: readonly RelayEvent[] = [];
  let elsewhere: readonly RelayEvent[] = [];
  let abouts: ReadonlyMap<string, { name: string; archived: boolean }> =
    new Map();
  let rosters: ReadonlyMap<string, Roster> = new Map();

  /** What this device changes, which shows before it is saved, and what it
   * saved, until the live set has it or something newer. */
  const pending = new Map<string, Partial<TaskFields>>();
  const saved = new Map<
    string,
    { task: Task; channel: string; after: ReadonlySet<string> }
  >();

  function channelsNow(events: readonly RelayEvent[]) {
    const settings = new Map(events.map((event) => [recordOf(event), event]));
    const of = (channel: string, type: string) =>
      [...settings.values()].find(
        (event) => channelOf(event) === channel && tag(event, "type") === type,
      );
    const known = [...joined, ...elsewhere.map(channelOf)];
    return new Map(
      known.map((id): [string, HomeChannel] => {
        const roster = rosters.get(id) ?? new Map();
        // A setting by someone who may not make it counts for nothing. The
        // board looks up the last one that does; here the defaults will do.
        const trusted = (event: RelayEvent | undefined) =>
          event &&
          (rolesHidden(roster.get(viewer)) || isAdmin(roster.get(event.pubkey)))
            ? event
            : undefined;
        const allowed = trusted(of(id, TYPE.permissions));
        const permissions: Permissions =
          (allowed && permissionsOf(allowed)) ?? DEFAULT_PERMISSIONS;
        const newest = of(id, TYPE.lanes);
        const laid =
          permissions.changeLanes === "everyone" ? newest : trusted(newest);
        const about = abouts.get(id);
        return [
          id,
          {
            id,
            name: about?.name ?? "",
            joined: joined.includes(id),
            lanes: (laid && lanesOf(laid)) ?? DEFAULT_LANES,
            can: (action) =>
              !about?.archived && may(roster.get(viewer), action, permissions),
            isAgent: (pubkey) => roster.get(pubkey) === "bot",
          },
        ];
      }),
    );
  }

  function show() {
    const sets = views.map((view) => view.snapshot());
    const failed = sets.find(({ status }) => status === "error");
    broken = !!failed;
    if (failed) {
      if (/exceeds max_events/.test(failed.error ?? "") && !state.partial) {
        state = { ...state, partial: true };
        return watch();
      }
      again();
      // A channel left or deleted: the app's list says so in a moment.
      if (/^restricted/.test(failed.error ?? "") && state.status === "ready")
        return;
      return set({
        status: "error",
        error: failed.error ?? "Unable to load your tasks.",
      });
    }
    if (sets.some(({ status }) => status === "loading")) return;
    const events = sets.flatMap(({ events }) => events);
    const channels = channelsNow(events);
    const found = new Map<string, { task: Task; channel: string }>();
    for (const event of [
      ...elsewhere,
      ...finished,
      ...finishedParts,
      ...events,
    ]) {
      if (tag(event, "type") !== TYPE.task) continue;
      const channel = channelOf(event);
      const task = channels.has(channel) ? taskOf(event) : undefined;
      const other = task && found.get(task.id)?.task;
      // Read a moment apart, one can be in two of them.
      if (task && !(other && other.updatedAt > task.updatedAt))
        found.set(task.id, { task, channel });
    }
    for (const [id, one] of saved) {
      const there = found.get(id)?.task.head.id;
      if (there === undefined || one.after.has(there)) found.set(id, one);
      else saved.delete(id);
    }
    const today = startOfDay();
    const tasks = [...found.values()].flatMap(
      ({ channel, task }): HomeTask[] => {
        const shown = { ...task, ...pending.get(task.id) };
        const lanes = channels.get(channel)?.lanes ?? DEFAULT_LANES;
        const lane = laneFor(lanes, shown);
        if (shown.archived) return [];
        if (isUnfinished(lane) || pending.has(task.id))
          return [{ channel, task: shown, lane: lane.type }];
        return lane.type === "done" && (shown.finishedAt ?? 0) >= today
          ? [{ channel, task: shown, lane: lane.type }]
          : [];
      },
    );
    const all = [...found.values()].map(({ channel, task }) => ({
      channel,
      task: { ...task, ...pending.get(task.id) },
    }));
    const { parentOf, partsOf } = familiesOf(all.map(({ task }) => task));
    const parents = new Map<string, Task>();
    const progress = new Map<string, Progress>();
    for (const { channel, task } of all) {
      const parent = parentOf(task.id);
      if (parent) parents.set(task.id, parent);
      const parts = partsOf(task.id);
      const lanes = channels.get(channel)?.lanes ?? DEFAULT_LANES;
      if (parts.length) progress.set(task.id, progressOf(parts, lanes));
    }
    set({
      status: "ready",
      error: undefined,
      tasks,
      channels,
      parents,
      progress,
    });
  }

  let stopViews = () => {};
  /** Live sets of `joined`. */
  function watch() {
    stopViews();
    const mine = state.partial ? { "#p": [viewer] } : {};
    taskViews = chunks(joined).map((channels) =>
      port.live(
        current([TYPE.task], {
          "#h": channels,
          "#status": ["open", "active"],
          ...mine,
        }),
      ),
    );
    views = [
      ...taskViews,
      ...chunks(joined).map((channels) =>
        port.live(current([TYPE.lanes, TYPE.permissions], { "#h": channels })),
      ),
    ];
    let before = new Set<string>();
    const stops = views.map((view) =>
      view.subscribe(() => {
        const ids = new Set(
          taskViews.flatMap((one) => one.snapshot().events).map(recordOf),
        );
        // One that is gone may be finished.
        if ([...before].some((id) => !ids.has(id))) finishedSoon();
        if (ids.size !== before.size || [...ids].some((id) => !before.has(id)))
          partsSoon();
        before = ids;
        show();
      }),
    );
    stopViews = () => {
      for (const stop of stops) stop();
      for (const view of views) view.dispose();
    };
    show();
  }

  const soon = (run: () => Promise<void> | void, wait = SETTLE_MS) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = () => {
      clearTimeout(timer);
      if (!closed.signal.aborted) timer = setTimeout(() => void run(), wait);
    };
    closed.signal.addEventListener("abort", () => clearTimeout(timer));
    return later;
  };
  const readFinished = async () =>
    (
      await Promise.all(
        chunks(joined).map((channels) =>
          read(
            current([TYPE.task], {
              "#h": channels,
              "#status": ["done"],
              limit: FINISHED,
            }),
          ),
        ),
      )
    ).flat();
  const finishedSoon = soon(async () => {
    try {
      finished = await readFinished();
      show();
    } catch {
      // The unfinished ones are what counts; the next change asks again.
    }
  });

  const partsSoon = soon(async () => {
    const isMine = (event: RelayEvent) =>
      event.tags.some(([name, value]) => name === "p" && value === viewer);
    const open = taskViews.flatMap((view) => view.snapshot().events);
    const ids = [...open.filter(isMine), ...open]
      .map(recordOf)
      .filter((id, at, all) => all.indexOf(id) === at)
      .slice(0, CHANNELS_AT_ONCE);
    if (!ids.length) return;
    try {
      finishedParts = (
        await Promise.all(
          chunks(joined).map((channels) =>
            read(
              current([TYPE.task], {
                "#h": channels,
                "#parent": ids,
                "#status": ["done"],
                limit: FINISHED,
              }),
            ),
          ),
        )
      ).flat();
      show();
    } catch {
      // Only the counts are behind; the next change asks again.
    }
  });

  async function readAbouts(channels: readonly string[]) {
    const events = (
      await Promise.all(
        chunks(channels).map((some) =>
          read({
            kinds: [39000, 39002],
            authors: [port.relay],
            "#d": some,
            limit: some.length * 2,
          }),
        ),
      )
    )
      .flat()
      .filter(({ pubkey }) => pubkey === port.relay)
      .sort((a, b) => a.created_at - b.created_at);
    const of = (kind: number) =>
      new Map(
        events
          .filter((event) => event.kind === kind)
          .map((event) => [tag(event, "d") ?? "", event]),
      );
    return {
      rosters: new Map(
        [...of(39002)].map(([id, event]) => [id, rosterOf(event)]),
      ),
      abouts: new Map(
        [...of(39000)].map(([id, event]) => [
          id,
          {
            name: tag(event, "name") ?? "",
            archived: tag(event, "archived") === "true",
            tasks: hasTasks(tag(event, "t") ?? "stream"),
          },
        ]),
      ),
    };
  }

  /** Counts the reads, so that a slow one never replaces a later one's. */
  let reading = 0;
  let stopChannels = () => {};
  async function load() {
    const turn = ++reading;
    const channels = [...port.channels()].sort();
    try {
      const mine = await read(
        current([TYPE.task], {
          "#p": [viewer],
          "#status": ["open", "active"],
          limit: ELSEWHERE,
        }),
      );
      const away = mine.filter((event) => !channels.includes(channelOf(event)));
      const everywhere = [...new Set([...channels, ...away.map(channelOf)])];
      const about = await readAbouts(everywhere);
      if (turn !== reading || closed.signal.aborted) return;
      const same = String(channels) === String(joined) && views.length > 0;
      joined = channels;
      elsewhere = away.filter((event) => {
        const its = about.abouts.get(channelOf(event));
        return its?.tasks && !its.archived;
      });
      ({ rosters } = about);
      ({ abouts } = about);
      finished = await readFinished();
      if (turn !== reading || closed.signal.aborted) return;
      if (same && !broken) return show();
      stopChannels();
      stopChannels = channels.length
        ? port.onChange(channels, loadSoon)
        : () => {};
      state = { ...state, partial: false };
      watch();
    } catch (reason) {
      if (turn !== reading || closed.signal.aborted) return;
      set({
        status: "error",
        error: reason instanceof Error ? reason.message : String(reason),
      });
      again();
    }
  }
  const loadSoon = soon(load);
  const again = soon(load, RETRY_MS);
  const stopList = port.onChannels(() => {
    if (String([...port.channels()].sort()) !== String(joined)) loadSoon();
  });
  const looking = setInterval(() => void load(), LOOK_AGAIN_MS);
  void load();

  /** Shows what `change` makes of a task at once, then saves it through its
   * channel's board, whose lanes are the ones that count. */
  async function edit(
    { channel, task }: HomeTask,
    change: (lanes: Lanes) => Partial<TaskFields>,
  ): Promise<EditResult> {
    const lanes = state.channels.get(channel)?.lanes ?? DEFAULT_LANES;
    pending.set(task.id, { ...pending.get(task.id), ...change(lanes) });
    show();
    const { board, done } = port.board(channel);
    try {
      await ready(board, closed.signal);
      const result = await board.editTask(task, change(board.snapshot().lanes));
      if (result.status === "saved")
        saved.set(task.id, {
          task: result.task,
          channel,
          after: new Set([task.head.id, ...(saved.get(task.id)?.after ?? [])]),
        });
      return result;
    } finally {
      pending.delete(task.id);
      show();
      done();
    }
  }

  /** Adds a task to a channel, and shows it before the live set has it. */
  async function add(
    channel: string,
    fields: Partial<TaskFields> & Pick<TaskFields, "title">,
  ): Promise<Task> {
    const { board, done } = port.board(channel);
    try {
      await ready(board, closed.signal);
      const task = await board.addTask(fields);
      saved.set(task.id, { task, channel, after: new Set() });
      show();
      return task;
    } finally {
      done();
    }
  }

  return {
    snapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Reads everything again. */
    retry: () => void load(),
    add,
    edit,
    close() {
      closed.abort();
      clearInterval(looking);
      stopViews();
      stopChannels();
      stopList();
      listeners.clear();
    },
  };
}

/** Resolves once `board` has loaded. */
export function ready(board: Board, signal: AbortSignal): Promise<void> {
  return new Promise((done, fail) => {
    const ended = AbortSignal.any([signal, AbortSignal.timeout(BOARD_MS)]);
    const look = () => {
      const { error, status } = board.snapshot();
      if (status === "loading" && !ended.aborted) return;
      stop();
      ended.removeEventListener("abort", look);
      if (status === "ready") done();
      else fail(new Error(error ?? "Unable to load this channel's tasks."));
    };
    const stop = board.subscribe(look);
    ended.addEventListener("abort", look);
    look();
  });
}
