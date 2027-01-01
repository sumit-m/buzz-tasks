/** One channel's tasks, kept current while open, and every change to them. */
import { type Blocks, blocksOf } from "./blocks.ts";
import { between } from "./order.ts";
import type { LiveView, Port } from "./port.ts";
import {
  contentOf,
  deletion,
  derivedId,
  type EventTemplate,
  inOrder,
  isDeletion,
  RECORD_KIND,
  type RelayEvent,
  recordOf,
  restoration,
  revision,
  tag,
} from "./record.ts";
import { followerOf, laterOf, type Next, nextDate } from "./repeat.ts";
import {
  ACTIONS,
  type Action,
  CREATED,
  DEFAULT_PERMISSIONS,
  isAdmin,
  MEMBER_CHANGES,
  may,
  OWN_CHANGES,
  type Permissions,
  type Role,
  type Roster,
  roleAt,
  rolesHidden,
  rosterOf,
} from "./roles.ts";
import {
  type Color,
  changeLanes,
  DEFAULT_LANES,
  type Label,
  type LaneChange,
  type Lanes,
  type LaneType,
  labelOf,
  laneFor,
  lanesOf,
  type Module,
  moduleOf,
  named,
  nameOf,
  nextColor,
  permissionsOf,
  STATUS_OF,
  sameName,
  withFields,
} from "./settings.ts";
import { isStarted } from "./start.ts";
import {
  type Complete,
  familiesOf,
  finishes,
  isOpen,
  notPartOf,
  openParts,
  partsChanged,
  UnfinishedParts,
} from "./subtasks.ts";
import {
  NEW_TASK,
  rebase,
  TASK_TAGS,
  type Task,
  type TaskFields,
  taskOf,
  taskSnapshot,
} from "./task.ts";

export const TYPE = {
  task: "buzz-tasks.task",
  lanes: "buzz-tasks.lanes",
  permissions: "buzz-tasks.permissions",
  label: "buzz-tasks.label",
  module: "buzz-tasks.module",
} as const;
type RecordType = (typeof TYPE)[keyof typeof TYPE];
const SETTINGS = [TYPE.lanes, TYPE.permissions, TYPE.label, TYPE.module];

export type BoardState = Readonly<{
  status: "loading" | "ready" | "error";
  error?: string | undefined;
  /** Only unfinished tasks are here: the channel has more records than the
   * relay keeps live at once. */
  partial: boolean;
  tasks: readonly Task[];
  lanes: Lanes;
  labels: readonly Label[];
  modules: readonly Module[];
  permissions: Permissions;
  roster: Roster;
  /** The viewer's; undefined for someone who hasn't joined. */
  role: Role | undefined;
  archived: boolean;
  /** False in direct messages, among others. */
  /** Whether the relay knows the channel and lets the viewer see it. */
  found: boolean;
  hasTasks: boolean;
  /** A Solo chat. The app keeps those to one conversation: a thread in it
   * can't be answered, so its tasks have no chats of their own. */
  solo: boolean;
}>;

/** Whether channels of that type have tasks. "solo" is the app's word for a
 * Solo chat, a "stream" to the relay. */
export const hasTasks = (channelType: string | undefined) =>
  ["stream", "forum", "solo"].includes(channelType ?? "");

/** What the relay calls a channel that is a Solo chat, besides its type. */
const SOLO = "buzz.solo";

type ModuleFields = Partial<Omit<Module, "id">>;
export type EditResult =
  | Readonly<{ status: "saved"; task: Task }>
  /** Someone else set these fields meanwhile; `task` is theirs. */
  | Readonly<{ status: "clash"; task: Task; fields: (keyof TaskFields)[] }>;

export type DeletedTask = Readonly<{
  /** As it was. */
  task: Task;
  by: string;
  at: number;
}>;

/** What becomes of a subtask when the task it is part of is finished first:
 * it stays as a task of its own, or ends with it. */
export type Answer = "keep" | "finish" | "cancel";
/** A task as it was and as it was saved. */
export type Step = Readonly<{ was: Task; now: Task }>;
/** A finished task that went on again, for the subtask that isn't finished. */
export type Reopened = Readonly<{
  parent: Step;
  /** `was` is missing for one just added. */
  part: Readonly<{ was?: Task; now: Task }>;
}>;

export type Board = ReturnType<typeof openBoard>;

const ATTEMPTS = 8;
/** Derived ids asked for at once; the relay takes at most 256 values. */
const NUMBERS_AT_ONCE = 200;
const SAVE_MS = 20_000;
/** How many seconds to wait for a relay over its limit: loading can take its
 * time, a person who saved can't be left wondering. */
const READ_WAIT = 90;
const SAVE_WAIT = 10;
const RETRY_MS = 10_000;
/** What the relay takes as the start of a conversation. */
const CHAT_KINDS = [9, 40002, 45001, 45003];
const ARRIVAL_WAITS = [150, 300, 600, 1200, 2400, 4800];
/** The most the app reads at once. */
const READ_LIMIT = 500;
/** How long whoever starts a repeating task has to add the next one. */
const NEXT_S = 60;

export type BoardOptions = Readonly<{
  now?: () => number;
  /** Told of each next one of a series that this board adds. */
  onNext?: (task: Task) => void;
  /** Told what a change saved here holds up or lets go on. */
  onBlocks?: (blocks: Blocks) => void;
  /** Told when a change saved here ends the last subtask of a task. */
  onComplete?: (complete: Complete) => void;
  /** Told when it put a finished task back in progress. */
  onReopened?: (reopened: Reopened) => void;
  /** Also adds those that others should have: they closed Buzz too soon, or
   * have a version without series. */
  tends?: boolean;
}>;

export function openBoard(
  port: Port,
  {
    now = () => Math.floor(Date.now() / 1000),
    onBlocks,
    onComplete,
    onNext,
    onReopened,
    tends = false,
  }: BoardOptions = {},
) {
  const { channel, viewer } = port;
  const closed = new AbortController();
  const listeners = new Set<() => void>();
  const deadline = () =>
    AbortSignal.any([closed.signal, AbortSignal.timeout(SAVE_MS)]);

  let state: BoardState = {
    status: "loading",
    partial: false,
    tasks: [],
    lanes: DEFAULT_LANES,
    labels: [],
    modules: [],
    permissions: DEFAULT_PERMISSIONS,
    roster: new Map(),
    role: undefined,
    archived: false,
    found: true,
    hasTasks: true,
    solo: false,
  };
  const set = (change: Partial<BoardState>) => {
    if (closed.signal.aborted) return;
    state = { ...state, ...change };
    for (const listener of [...listeners]) listener();
  };

  const filter = (types: readonly string[], more: object = {}) => ({
    artifact: "current",
    kinds: [RECORD_KIND],
    "#h": [channel],
    "#type": [...types],
    ...more,
  });
  async function read(query: object): Promise<readonly RelayEvent[]> {
    for (;;) {
      try {
        return await port.read({ ...query }, deadline());
      } catch (reason) {
        await waitOut(messageOf(reason), closed.signal, READ_WAIT, reason);
      }
    }
  }
  const readHeads = (ids: readonly string[]) =>
    read({
      artifact: "head",
      kinds: [RECORD_KIND],
      "#h": [channel],
      "#d": ids,
      limit: ids.length,
    });
  const readHead = async (id: string) => (await readHeads([id]))[0];
  async function readRevisions(id: string): Promise<RelayEvent[]> {
    const revisions: RelayEvent[] = [];
    for (;;) {
      const page = await read({
        artifact: "history",
        kinds: [RECORD_KIND],
        "#h": [channel],
        "#d": [id],
        limit: READ_LIMIT,
        offset: revisions.length,
      });
      revisions.push(...page);
      if (page.length < READ_LIMIT) return inOrder(revisions);
    }
  }

  // Live sets, and this device's saves until the set has caught up with them:
  // while it still has one of the versions they came after.
  let views: LiveView[] = [];
  const saved = new Map<
    string,
    Readonly<{ event: RelayEvent; after: ReadonlySet<string | undefined> }>
  >();
  const heads = () => {
    const found = new Map(
      views
        .flatMap((view) => view.snapshot().events)
        .map((event) => [recordOf(event), event]),
    );
    for (const [id, { event, after }] of saved) {
      if (after.has(found.get(id)?.id)) {
        if (isDeletion(event)) found.delete(id);
        else found.set(id, event);
      } else saved.delete(id);
    }
    return found;
  };

  const settingId = (type: RecordType) => derivedId(channel, type, "channel");
  /** A setting as last saved by someone who might, by revision: anyone who can
   * write in the channel can overwrite it on the relay. */
  const trusted = new Map<string, RelayEvent | undefined>();
  const wasAdmin = async (event: RelayEvent) => {
    if (rolesHidden(state.role)) return true;
    if (isAdmin(state.roster.get(event.pubkey))) return true;
    const changes = await Promise.all([
      read({ kinds: [CREATED], "#h": [channel], limit: 1 }),
      read({
        kinds: MEMBER_CHANGES,
        "#h": [channel],
        "#p": [event.pubkey],
        limit: READ_LIMIT,
      }),
      read({
        kinds: OWN_CHANGES,
        "#h": [channel],
        authors: [event.pubkey],
        limit: READ_LIMIT,
      }),
    ]);
    return isAdmin(roleAt(changes.flat(), event.pubkey, event.created_at));
  };
  /** The same for one that isn't in the live set: never saved, or deleted by
   * anyone at all. Asked once each time it goes missing. */
  const missing = new Map<string, Promise<RelayEvent | undefined>>();
  const lastTrusted = async (newest: RelayEvent) => {
    if (trusted.has(newest.id)) return trusted.get(newest.id);
    let found: RelayEvent | undefined;
    if (!isDeletion(newest) && (await wasAdmin(newest))) found = newest;
    else
      for (const event of (await readRevisions(recordOf(newest))).toReversed())
        if (!isDeletion(event) && (await wasAdmin(event))) {
          found = event;
          break;
        }
    trusted.set(newest.id, found);
    return found;
  };
  const setting = (id: string, live: RelayEvent | undefined) => {
    if (live) {
      missing.delete(id);
      return lastTrusted(live);
    }
    const asked =
      missing.get(id) ?? readHead(id).then((head) => head && lastTrusted(head));
    missing.set(id, asked);
    asked.catch(() => missing.delete(id));
    return asked;
  };

  const ordered = (tasks: Task[]) =>
    tasks.sort((a, b) =>
      a.order === b.order
        ? (a.number ?? 0) - (b.number ?? 0)
        : a.order < b.order
          ? -1
          : 1,
    );
  const byName = (a: { name: string }, b: { name: string }) =>
    a.name.localeCompare(b.name);

  /** Tasks as last read, and what this device is changing on them, which
   * shows before it is saved. */
  let known: readonly Task[] = [];
  const pending = new Map<string, Partial<TaskFields>>();
  const shown = () =>
    ordered(known.map((task) => ({ ...task, ...pending.get(task.id) })));

  let running: Promise<void> | undefined;
  let again = false;
  function refresh(): Promise<void> {
    again = true;
    running ??= (async () => {
      try {
        while (again && !closed.signal.aborted) {
          again = false;
          await show();
        }
      } catch (reason) {
        set({ status: "error", error: messageOf(reason) });
      } finally {
        running = undefined;
      }
    })();
    return running;
  }
  async function show() {
    const sets = views.map((view) => view.snapshot());
    const failed = sets.find(({ status }) => status === "error");
    if (failed) {
      if (/exceeds max_events/.test(failed.error ?? "") && !state.partial) {
        open(true);
        return;
      }
      throw new Error(failed.error ?? "Unable to load this channel's tasks.");
    }
    if (!sets.length || sets.some(({ status }) => status === "loading")) return;
    const current = heads();
    const [permissionsEvent, lanesEvent] = await Promise.all(
      ([TYPE.permissions, TYPE.lanes] as const).map((type) =>
        setting(settingId(type), current.get(settingId(type))),
      ),
    );
    const permissions =
      (permissionsEvent && permissionsOf(permissionsEvent)) ??
      DEFAULT_PERMISSIONS;
    const newestLanes = current.get(settingId(TYPE.lanes));
    const lanes =
      (permissions.changeLanes === "everyone" && newestLanes
        ? lanesOf(newestLanes)
        : lanesEvent && lanesOf(lanesEvent)) ?? DEFAULT_LANES;
    const of = <T>(
      type: RecordType,
      parse: (event: RelayEvent) => T | undefined,
    ) =>
      [...current.values()]
        .filter((event) => tag(event, "type") === type)
        .flatMap((event) => parse(event) ?? []);
    known = of(TYPE.task, taskOf);
    set({
      status: "ready",
      error: undefined,
      permissions,
      lanes,
      tasks: shown(),
      labels: of(TYPE.label, labelOf).sort(byName),
      modules: of(TYPE.module, moduleOf).sort(byName),
    });
    lookForOwed();
  }

  let stopViews = () => {};
  function open(partial: boolean) {
    stopViews();
    views = partial
      ? [
          port.live(filter(SETTINGS)),
          port.live(filter([TYPE.task], { "#status": ["open", "active"] })),
        ]
      : [port.live(filter([TYPE.task, ...SETTINGS]))];
    const stops = views.map((view) => view.subscribe(() => void refresh()));
    stopViews = () => {
      for (const stop of stops) stop();
      for (const view of views) view.dispose();
    };
    state = { ...state, partial };
    void refresh();
  }

  async function readChannel() {
    const events = await read({
      kinds: [39000, 39002],
      authors: [port.relay],
      "#d": [channel],
      limit: 2,
    });
    const newest = (kind: number) =>
      events
        .filter((event) => event.kind === kind && event.pubkey === port.relay)
        .sort((a, b) => b.created_at - a.created_at)[0];
    const roster = rosterOf(newest(39002));
    const about = newest(39000);
    trusted.clear();
    missing.clear();
    set({
      roster,
      role: roster.get(viewer),
      archived: !!about && tag(about, "archived") === "true",
      found: !!about,
      hasTasks: hasTasks((about && tag(about, "t")) ?? "stream"),
      solo: !!about?.tags.some(
        ([name, value]) => name === "t" && value === SOLO,
      ),
    });
  }
  let retrying: ReturnType<typeof setTimeout> | undefined;
  async function start() {
    clearTimeout(retrying);
    try {
      await readChannel();
      if (closed.signal.aborted) return;
      if (views.length) await refresh();
      else open(false);
    } catch (reason) {
      set({ status: "error", error: messageOf(reason) });
      clearTimeout(retrying);
      if (!closed.signal.aborted) retrying = setTimeout(start, RETRY_MS);
    }
  }
  const stopChannel = port.onChannelChange(() => void start());
  void start();

  const can = (action: Action | "changePermissions") =>
    !state.archived && may(state.role, action, state.permissions);
  const check = (action: Action | "changePermissions") => {
    if (state.status !== "ready") throw new Error("Tasks are still loading.");
    if (!can(action)) throw new Error("You can't do that in this channel.");
  };

  /** Saves, and shows it at once. False when someone else saved first. */
  async function save(template: EventTemplate): Promise<RelayEvent | false> {
    const signal = deadline();
    let outcome = await port.save(template, signal);
    while (outcome.refusal === "busy") {
      await waitOut(
        outcome.message ?? "",
        signal,
        SAVE_WAIT,
        new Error("Too many changes at once. Try again in a few seconds."),
      );
      outcome = await port.save(template, signal);
    }
    const { event, refusal, message } = outcome;
    if (refusal === "conflict") return false;
    if (refusal === "denied")
      throw new Error("You can't change tasks in this channel.");
    if (refusal === "unsent")
      throw new Error("Not saved. Check your connection and try again.");
    if (
      refusal === "unknown" &&
      (await readHead(recordOf(event)))?.id !== event.id
    )
      throw new Error(
        "Unable to reach the server. Check whether your change was saved.",
      );
    if (refusal && refusal !== "unknown")
      throw new Error(message ?? "The server refused this change.");
    const id = recordOf(event);
    const prev = tag(event, "prev");
    const last = saved.get(id);
    const after = last?.event.id === prev ? last?.after : undefined;
    saved.set(id, { event, after: new Set([prev, ...(after ?? [])]) });
    void refresh();
    return event;
  }

  const current = async (id: string) => heads().get(id) ?? (await readHead(id));
  const lost = () => new Error("Someone else is changing this too. Try again.");

  /** Changes the record `id`, again on each newer version until it's saved.
   * `next` makes the content from what is there now. `first` is the version to
   * begin with, for when the one shown may be too old to decide by. */
  async function change(
    id: string,
    next: (head: RelayEvent | undefined) => EventTemplate | undefined,
    first?: RelayEvent,
  ): Promise<RelayEvent | undefined> {
    let head = first ?? (await current(id));
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const template = next(head);
      if (!template) return head;
      const event = await save(template);
      if (event) return event;
      head = await readHead(id);
    }
    throw lost();
  }

  /** Whether the one after `task` should be there, and isn't in sight. */
  const owes = (task: Task) =>
    task.next
      ? !known.some(({ previous }) => previous === task.id)
      : !task.archived &&
        isStarted(task, state.lanes) &&
        !!task.repeat &&
        !!nextDate(task.repeat, now());
  /** Those looked at, by what they owe: asked of the relay once. */
  const owed = new Map<string, ReturnType<typeof setTimeout>>();
  function lookForOwed() {
    if (!tends || !can("addTasks") || !can("editTasks")) return;
    for (const task of known) {
      const { id, next, updatedAt } = task;
      const key = `${id} ${next?.number ?? ""}`;
      if (task.newer || owed.has(key) || !owes(task)) continue;
      const wait = Math.max(0, updatedAt + NEXT_S - now()) + Math.random() * 5;
      owed.set(
        key,
        setTimeout(() => {
          const still = known.find((other) => other.id === id);
          if (still && owes(still))
            (still.next ? addNext(still) : editTask(still, {})).catch(() =>
              owed.delete(key),
            );
        }, wait * 1000),
      );
    }
  }

  const placed = (fields: TaskFields): Pick<Task, "lane" | "status"> => {
    const lane = laneFor(state.lanes, { lane: fields.lane, status: "open" });
    return { lane: lane.id, status: STATUS_OF[lane.type] };
  };
  const endOf = (lane: string | undefined) =>
    between(
      state.tasks
        .filter((task) => laneFor(state.lanes, task).id === lane)
        .at(-1)?.order,
    );

  /** The tasks numbered from `from`, deleted ones too, and the first number
   * after them that none has or had. */
  async function numbered(
    from: number,
  ): Promise<{ heads: RelayEvent[]; free: number }> {
    const heads: RelayEvent[] = [];
    for (let start = from; ; start += NUMBERS_AT_ONCE) {
      const ids = Array.from({ length: NUMBERS_AT_ONCE }, (_, at) =>
        derivedId(channel, TYPE.task, String(start + at)),
      );
      const found = await readHeads(ids);
      heads.push(...found);
      const taken = new Set(found.map(recordOf));
      const last = ids.findLastIndex((id) => taken.has(id));
      if (last < NUMBERS_AT_ONCE - 1) return { heads, free: start + last + 1 };
    }
  }

  const highest = () =>
    Math.max(0, ...state.tasks.map((other) => other.number ?? 0));
  /** Saves a new task under `number`; undefined when another has it. */
  async function create(
    fields: TaskFields,
    number: number,
  ): Promise<Task | undefined> {
    const { lane, status } = placed(fields);
    const at = now();
    const event = await save(
      revision(
        {
          channel,
          type: TYPE.task,
          id: derivedId(channel, TYPE.task, String(number)),
        },
        undefined,
        taskSnapshot(
          {
            ...fields,
            number,
            lane,
            status,
            order: fields.order || endOf(lane),
            createdBy: viewer,
            createdAt: at,
            finishedAt:
              status === "done" || status === "canceled" ? at : undefined,
          },
          at,
        ),
      ),
    );
    return event ? taskOf(event) : undefined;
  }
  function changed(was: Task | undefined, now: Task | undefined) {
    if (!onBlocks) return;
    const blocks = blocksOf(state.tasks, state.lanes, was, now);
    if (blocks.freed.length || blocks.held.length) onBlocks(blocks);
  }
  /** The subtasks beside the one that `was` becoming `now` ended, read again:
   * of two people who end the last two at once, each sees the other's open.
   * Undefined when another ended later, whose change it is to tell. */
  async function withSiblings(was: Task | undefined, now: Task | undefined) {
    const { lanes, tasks } = state;
    const goesOn = now && now.parent === was?.parent && isOpen(now, lanes);
    if (!was?.parent || !isOpen(was, lanes) || goesOn) return tasks;
    const open = openParts(was.parent, familiesOf(tasks), lanes)
      .map(({ id }) => id)
      .filter((id) => id !== was.id);
    if (!open.length) return tasks;
    const heads = new Map(
      (await readHeads(open).catch(() => [])).map((event) => [
        recordOf(event),
        isDeletion(event) ? undefined : taskOf(event),
      ]),
    );
    const ended = now?.updatedAt ?? Number.POSITIVE_INFINITY;
    const isLater = (task: Task | undefined) =>
      !!task && !isOpen(task, lanes) && task.updatedAt > ended;
    return [...heads.values()].some(isLater)
      ? undefined
      : tasks.flatMap((task) =>
          heads.has(task.id) ? (heads.get(task.id) ?? []) : task,
        );
  }
  /** What a change to a subtask means for the task it is part of. */
  async function followUp(was: Task | undefined, now: Task | undefined) {
    const tasks = await withSiblings(was, now);
    if (!tasks) return;
    const { complete, reopens } = partsChanged(tasks, state.lanes, was, now);
    if (complete) onComplete?.(complete);
    const doing = state.lanes.lanes.find(({ type }) => type === "doing");
    if (!reopens || !now || !doing || !can("editTasks")) return;
    const result = await saveChanges(reopens, { lane: doing.id }).catch(
      () => undefined,
    );
    if (result?.status === "saved")
      onReopened?.({
        parent: { was: reopens, now: result.task },
        part: { ...(was && { was }), now },
      });
  }
  function checkParent(
    task: Pick<Task, "id" | "number"> | undefined,
    id: string | undefined,
  ) {
    if (!id) return;
    const parent = state.tasks.find((other) => other.id === id);
    if (!parent) throw new Error("There is no such task any more.");
    const reason = notPartOf(task, parent, familiesOf(state.tasks));
    if (reason) throw new Error(reason);
  }
  /** The unfinished subtasks that keep `changes` from finishing `task`. */
  function leftBy(
    { id }: Pick<Task, "id">,
    changes: Partial<TaskFields>,
  ): readonly Task[] {
    const task = state.tasks.find((other) => other.id === id);
    return task && finishes(task, { ...task, ...changes }, state.lanes)
      ? openParts(id, familiesOf(state.tasks), state.lanes)
      : [];
  }
  async function addTask(
    fields: Partial<TaskFields> & Pick<TaskFields, "title">,
  ): Promise<Task> {
    check("addTasks");
    checkParent(undefined, fields.parent);
    const task: TaskFields = { ...NEW_TASK, ...fields };
    let number = highest() + 1;
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const added = await create(task, number);
      if (added) {
        changed(undefined, added);
        await followUp(undefined, added);
        // One that starts at once has a next one already.
        if (owes(added)) await editTask(added, {});
        return added;
      }
      number = (await numbered(number)).free;
    }
    throw lost();
  }

  /** The versions of `task` that later ones take fields from. */
  async function laterFrom({ later }: Task): Promise<Map<string, Task>> {
    const ids = [...new Set(Object.values(later))];
    if (!ids.length) return new Map();
    const events = await read({
      ids,
      kinds: [RECORD_KIND],
      "#h": [channel],
      limit: ids.length,
    });
    return new Map(
      events.flatMap((event): [string, Task][] => {
        const task = taskOf(event);
        return task ? [[event.id, task]] : [];
      }),
    );
  }

  /** Adds the task that `started` promises, unless it is or was there. The
   * relay lets only one save have a number, so two boards can't both add it. */
  async function addNext(started: Task): Promise<Task | undefined> {
    const revisions = await laterFrom(started);
    let task: Task | undefined = started;
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const { next, repeat }: Task = task;
      if (!next || !repeat) return undefined;
      const follower = followerOf(task, next, repeat, revisions, now());
      const lane = state.lanes.lanes.find(({ id }) => id === next.lane);
      const added = await create(
        {
          ...NEW_TASK,
          ...follower,
          assignees: (follower.assignees ?? []).filter((pubkey) =>
            state.roster.has(pubkey),
          ),
          ...(lane &&
            ["backlog", "todo"].includes(lane.type) && {
              lane: lane.id,
              order: next.order ?? "",
            }),
        },
        next.number,
      );
      if (added) {
        onNext?.(added);
        return added;
      }
      const taken = (
        await readRevisions(derivedId(channel, TYPE.task, String(next.number)))
      ).findLast((event) => !isDeletion(event));
      if (taken && taskOf(taken)?.previous === task.id) return undefined;
      const { free } = await numbered(next.number);
      const event = await change(
        task.id,
        (head) => {
          const now = head && !isDeletion(head) ? taskOf(head) : undefined;
          return now?.next?.number === next.number
            ? resaved(now, { next: { ...next, number: free } })
            : undefined;
        },
        await readHead(task.id),
      );
      task = event && !isDeletion(event) ? taskOf(event) : undefined;
      if (!task) return undefined;
    }
    throw lost();
  }

  const queues = new Map<string, Promise<void>>();
  /** Shows `changes` to `base` at once and saves them after this device's
   * earlier ones to the same task. In a series they are for this one only,
   * unless `forAll` later ones too. */
  async function editTask(
    base: Task,
    changes: Partial<TaskFields>,
    forAll = false,
  ): Promise<EditResult> {
    check("editTasks");
    const left = leftBy(base, changes);
    if (left.length) throw new UnfinishedParts(left);
    const was = state.tasks.find(({ id }) => id === base.id) ?? base;
    if (changes.parent !== was.parent) checkParent(was, changes.parent);
    const result = await saveChanges(base, changes, forAll);
    if (result.status === "saved") await followUp(was, result.task);
    return result;
  }
  async function saveChanges(
    base: Task,
    changes: Partial<TaskFields>,
    forAll = false,
  ): Promise<EditResult> {
    const { id } = base;
    const was = state.tasks.find((task) => task.id === id) ?? base;
    const { lane } = changes;
    const wanted =
      lane && changes.order === undefined && lane !== base.lane
        ? { ...changes, order: endOf(lane) }
        : changes;
    pending.set(id, { ...pending.get(id), ...wanted });
    set({ tasks: shown() });
    const saving = (queues.get(id) ?? Promise.resolve()).then(() =>
      saveEdit(base, wanted, forAll),
    );
    const settled: Promise<void> = saving.then(refresh, refresh).then(() => {
      if (queues.get(id) !== settled) return;
      queues.delete(id);
      pending.delete(id);
      set({ tasks: shown() });
    });
    queues.set(id, settled);
    return saving.then(async (result) => {
      const { next } = result.task;
      if (result.status === "saved") changed(was, result.task);
      // Without it the change is saved all the same: a board that tends the
      // channel adds it later.
      if (result.status === "saved" && next && !base.next && can("addTasks"))
        await addNext(result.task).catch(() => {});
      return result;
    });
  }

  async function step(was: Task, changes: Partial<TaskFields>): Promise<Step> {
    const result = await saveChanges(was, changes);
    if (result.status === "clash")
      throw new Error(`Someone else just changed #${was.number}. Try again.`);
    return { was, now: result.task };
  }
  /** Finishes `task` with `changes` after its unfinished subtasks, each as it
   * was answered. Nobody is told that they are complete: it's over by then.
   * Gives every change, for `takeBack`. */
  async function finishWith(
    task: Task,
    changes: Partial<TaskFields>,
    answers: ReadonlyMap<string, Answer>,
  ): Promise<readonly Step[]> {
    check("editTasks");
    const lane = (type: LaneType) =>
      state.lanes.lanes.find((one) => one.type === type)?.id;
    const steps: Step[] = [];
    for (const part of leftBy(task, changes)) {
      const answer = answers.get(part.id);
      if (!answer) throw new UnfinishedParts([part]);
      const ends = lane(answer === "cancel" ? "canceled" : "done");
      steps.push(
        await step(
          part,
          answer === "keep" || !ends ? { parent: undefined } : { lane: ends },
        ),
      );
    }
    // One can have been added meanwhile.
    const more = leftBy(task, changes);
    if (more.length) throw new UnfinishedParts(more);
    return [...steps, await step(task, changes)];
  }
  /** Undoes those changes, the last one first. */
  async function takeBack(steps: readonly Step[]): Promise<void> {
    check("editTasks");
    for (const { now, was } of steps.toReversed()) {
      const { archived, lane, order, parent, waiting } = was;
      await step(now, { archived, lane, order, parent, waiting });
    }
  }

  /** What the save that starts a repeating task promises to come after it. */
  function promised(was: Task, task: Task): Next | undefined {
    if (task.next || task.archived || !isStarted(task, state.lanes))
      return task.next;
    const date = task.repeat && nextDate(task.repeat, now());
    if (!date) return undefined;
    const promise = { number: highest() + 1, for: date };
    return isStarted(was, state.lanes)
      ? promise
      : {
          ...promise,
          lane: laneFor(state.lanes, was).id,
          order: was.order,
        };
  }

  /** `changes` to `task` as its next revision. */
  function resaved(
    task: Task,
    changes: Partial<TaskFields>,
    forAll = false,
  ): EventTemplate {
    const { head, id } = task;
    const next = { ...task, ...changes };
    const lane = laneFor(state.lanes, next);
    const status = STATUS_OF[lane.type];
    const finished = status === "done" || status === "canceled";
    const at = now();
    const series = {
      ...next,
      ...laterOf(task, next, head.id, forAll),
      lane: lane.id,
      status,
    };
    return revision(
      { channel, type: TYPE.task, id },
      head,
      taskSnapshot(
        {
          ...series,
          next: promised(task, series),
          waiting: finished ? undefined : next.waiting,
          finishedAt: finished
            ? status === task.status
              ? (task.finishedAt ?? at)
              : at
            : undefined,
        },
        at,
        head,
      ),
      TASK_TAGS,
    );
  }

  /** Saves `changes` to `base` as it was shown. When someone saved meanwhile,
   * only the changed fields go on top of theirs. */
  async function saveEdit(
    base: Task,
    changes: Partial<TaskFields>,
    forAll: boolean,
  ): Promise<EditResult> {
    let clash: EditResult | undefined;
    const event = await change(base.id, (head) => {
      const task = head && !isDeletion(head) ? taskOf(head) : undefined;
      if (!task) throw new Error("This task was deleted.");
      if (task.newer)
        throw new Error("Update Channel Tasks to change this task.");
      const rebased = rebase(base, changes, task);
      if (rebased.clashes.length) {
        clash = { status: "clash", task, fields: rebased.clashes };
        return undefined;
      }
      return resaved(task, rebased.changes, forAll);
    });
    return (
      clash ?? { status: "saved", task: taskOf(event as RelayEvent) as Task }
    );
  }

  const remove = (id: string) =>
    change(id, (head) =>
      head && !isDeletion(head) ? deletion(head) : undefined,
    ).then(() => {});

  /** Those that can come back, the last deleted first. */
  async function deletedTasks(): Promise<DeletedTask[]> {
    check("deleteTasks");
    const deletions = (await numbered(1)).heads.filter(isDeletion);
    const before = new Map<string | undefined, RelayEvent>();
    for (let from = 0; from < deletions.length; from += NUMBERS_AT_ONCE) {
      const ids = deletions
        .slice(from, from + NUMBERS_AT_ONCE)
        .flatMap((event) => tag(event, "prev") ?? []);
      for (const event of await read({
        ids,
        kinds: [RECORD_KIND],
        "#h": [channel],
        limit: ids.length,
      }))
        before.set(event.id, event);
    }
    return deletions
      .flatMap((event) => {
        const last = before.get(tag(event, "prev"));
        const task = last && taskOf(last);
        return task ? [{ task, by: event.pubkey, at: event.created_at }] : [];
      })
      .sort((a, b) => b.at - a.at);
  }

  async function restoreTask(id: string): Promise<void> {
    check("deleteTasks");
    const revisions = await readRevisions(id);
    const last = revisions.findLast((event) => !isDeletion(event));
    if (!last) throw new Error("This task can no longer be restored.");
    const event = await change(id, (head) =>
      head && isDeletion(head) ? restoration(head, last) : undefined,
    );
    await followUp(undefined, event && taskOf(event));
  }

  /** Whether a message is in the channel, and not deleted. */
  const hasMessage = async (id: string) =>
    (
      await read({
        ids: [id],
        kinds: CHAT_KINDS,
        "#h": [channel],
        limit: 1,
      })
    ).length > 0;

  /** Every saved version, oldest first; a deletion has no task. */
  const history = async (id: string) =>
    (await readRevisions(id)).map((event) => ({
      by: event.pubkey,
      at: event.created_at,
      task: isDeletion(event) ? undefined : taskOf(event),
    }));

  /** Saves a setting over the newest revision, from the one that counts. */
  async function saveSetting(
    type: typeof TYPE.lanes | typeof TYPE.permissions,
    title: string,
    next: (event: RelayEvent | undefined) => Record<string, unknown>,
    whoever = false,
  ): Promise<void> {
    const id = settingId(type);
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      const head = await readHead(id);
      const counts =
        head && (whoever && !isDeletion(head) ? head : await lastTrusted(head));
      const event = await save(
        revision({ channel, type, id }, head, {
          title,
          tags: [],
          content: withFields(counts && contentOf(counts), next(counts)),
        }),
      );
      if (event) return;
    }
    throw lost();
  }

  const lanesIn = (event: RelayEvent | undefined) =>
    (event && lanesOf(event)) ?? DEFAULT_LANES;

  async function editLanes(edit: LaneChange): Promise<void> {
    check("changeLanes");
    await saveSetting(
      TYPE.lanes,
      "Lanes",
      (event) => changeLanes(lanesIn(event), edit),
      state.permissions.changeLanes === "everyone",
    );
  }

  async function setPermissions(edit: Partial<Permissions>): Promise<void> {
    check("changePermissions");
    // Lanes a member last changed would stop counting once members may not:
    // they are saved again under this admin's name first.
    if (
      state.permissions.changeLanes === "everyone" &&
      edit.changeLanes === "admins"
    )
      await saveSetting(TYPE.lanes, "Lanes", lanesIn, true);
    await saveSetting(TYPE.permissions, "Permissions", (event) => {
      const was = (event && permissionsOf(event)) ?? DEFAULT_PERMISSIONS;
      return Object.fromEntries(
        ACTIONS.map((action) => [action, edit[action] ?? was[action]]),
      );
    });
  }

  const collection = (type: typeof TYPE.label | typeof TYPE.module) =>
    type === TYPE.label ? state.labels : state.modules;

  /** Makes a label or module, or finds the one of that name. */
  async function addNamed(
    type: typeof TYPE.label | typeof TYPE.module,
    text: string,
    fields: Record<string, unknown>,
  ): Promise<string> {
    check("editLabels");
    const name = named(text);
    const existing = collection(type).find((other) =>
      sameName(other.name, name),
    );
    if (existing) {
      if ("archived" in existing && existing.archived)
        await editNamed(type, existing.id, { archived: false });
      return existing.id;
    }
    const key = name.toLowerCase();
    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
      // The name's own id, so that two people adding it at once make one; the
      // next when a renamed or deleted one has it.
      const id = derivedId(channel, type, attempt ? `${key}\0${attempt}` : key);
      const event = await save(
        revision({ channel, type, id }, undefined, {
          title: name,
          tags: [],
          content: withFields(undefined, { name, ...fields }),
        }),
      );
      if (event) return id;
      const head = await readHead(id);
      if (!head || isDeletion(head)) continue;
      if (sameName(nameOf(head) ?? "", name)) return id;
    }
    throw lost();
  }
  async function editNamed(
    type: typeof TYPE.label | typeof TYPE.module,
    id: string,
    fields: { color?: Color } & ModuleFields,
  ): Promise<void> {
    check("editLabels");
    const name = fields.name === undefined ? undefined : named(fields.name);
    if (
      name &&
      collection(type).some(
        (other) => other.id !== id && sameName(other.name, name),
      )
    )
      throw new Error(`There already is one named ${name}.`);
    await change(id, (head) => {
      if (!head || isDeletion(head)) throw new Error("It was deleted.");
      return revision({ channel, type, id }, head, {
        title: name ?? tag(head, "title") ?? "",
        tags: [],
        content: withFields(contentOf(head), {
          ...fields,
          ...(name ? { name } : {}),
        }),
      });
    });
  }

  return {
    snapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    close() {
      closed.abort();
      clearTimeout(retrying);
      for (const timer of owed.values()) clearTimeout(timer);
      stopViews();
      stopChannel();
      listeners.clear();
    },
    /** Reads everything again after an error. */
    retry: start,
    can,
    addTask,
    editTask,
    leftBy,
    finishWith,
    takeBack,
    deleteTask: async (id: string) => {
      check("deleteTasks");
      const was = state.tasks.find((task) => task.id === id);
      await remove(id);
      changed(was, undefined);
      await followUp(was, undefined);
    },
    deletedTasks,
    restoreTask,
    hasMessage,
    /** Resolves once the relay has a message just sent: only then can a task
     * name it as its chat. False when it doesn't arrive. */
    async messageArrives(id: string): Promise<boolean> {
      for (const wait of ARRIVAL_WAITS) {
        await new Promise((done) => setTimeout(done, wait));
        if (await hasMessage(id)) return true;
      }
      return false;
    },
    history,
    editLanes,
    setPermissions,
    addLabel: (name: string) =>
      addNamed(TYPE.label, name, { color: nextColor(state.labels) }),
    addModule: (name: string) => addNamed(TYPE.module, name, {}),
    editLabel: (id: string, fields: { name?: string; color?: Color }) =>
      editNamed(TYPE.label, id, fields),
    editModule: (id: string, fields: ModuleFields) =>
      editNamed(TYPE.module, id, fields),
    /** Tasks keep a deleted label or module's id, and show nothing for it. */
    deleteLabel: async (id: string) => {
      check("deleteLabels");
      await remove(id);
    },
    deleteModule: async (id: string) => {
      check("deleteLabels");
      await remove(id);
    },
  };
}

/** Waits as long as a relay over its limit, or the app pausing for it, asks
 * for; throws `otherwise` when that isn't what `message` says, when it is over
 * `most` seconds, or when `signal` ends first. */
async function waitOut(
  message: string,
  signal: AbortSignal,
  most: number,
  otherwise: unknown,
) {
  const asked = /retry in (\d+)s/.exec(message)?.[1];
  if (!asked && !/rate-limited/.test(message)) throw otherwise;
  const seconds = Number(asked ?? 2);
  if (seconds > most) throw otherwise;
  // Those told the same moment don't all come back at it.
  const until = (seconds + Math.random()) * 1000;
  await new Promise<void>((done) => {
    const timer = setTimeout(done, until);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      done();
    });
  });
  if (signal.aborted) throw otherwise;
}

const messageOf = (reason: unknown) =>
  reason instanceof Error ? reason.message : String(reason);
