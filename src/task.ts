/** A task, written in the shape of upstream's proposed task format (NIP-TK,
 * block/buzz#10352) so that it can become one. What that format has no field
 * for is in `ext`, under this plugin's id; notes, which may be longer than
 * `ext` allows, are beside it. */
import { mergedNotes } from "./checklist.ts";
import { filesOf, fileTag, type TaskFile } from "./files.ts";
import {
  contentOf,
  isObject,
  type JsonObject,
  type RelayEvent,
  recordOf,
  type Snapshot,
  tag,
} from "./record.ts";
import { RELATIONS, type Ref, type Relation } from "./relations.ts";
import {
  COPIED,
  type Later,
  type Next,
  type Repeat,
  repeatOf,
} from "./repeat.ts";
import { named, type Status } from "./settings.ts";

export const PLUGIN_ID = "sumit-m.buzz-tasks";
export const TASK_VERSION = 1;
const CONTENT_BYTES = 32_768;
const EXTENSION_BYTES = 8_192;

export const KINDS = ["task", "bug", "feature", "improvement"] as const;
export type Kind = (typeof KINDS)[number];
export const PRIORITIES = ["urgent", "high", "medium", "low", "none"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** What keeps a task from going on that isn't another task. */
export type Waiting = Readonly<{
  /** Whom it waits for; undefined for something outside the channel. */
  person: string | undefined;
  /** One line: the question to them, or what has to come. */
  reason: string;
  /** Who asked, to hear when it is over. */
  by: string;
}>;

/** An agent's word that it set a timer, for the start date it was then. */
export type Timer = Readonly<{ by: string; for: number }>;

/** What a person or agent sets. */
export type TaskFields = Readonly<{
  title: string;
  notes: string;
  /** Undefined only on another client's task, placed by its status. */
  lane: string | undefined;
  /** Its place in the lane, see `between`. */
  order: string;
  kind: Kind;
  priority: Priority;
  /** `YYYY-MM-DD`, a day with no time zone. */
  due: string | undefined;
  /** When work should start, in seconds; its agents set timers for it. */
  start: number | undefined;
  /** When its agents were last told of the start date. */
  asked: number | undefined;
  scheduled: readonly Timer[];
  /** How it comes back, and which date of that this one is. */
  repeat: Repeat | undefined;
  later: Later;
  /** The one after it, once this one has started. */
  next: Next | undefined;
  /** The one it came after. */
  previous: string | undefined;
  labels: readonly string[];
  module: string | undefined;
  assignees: readonly string[];
  /** The task it is a subtask of. */
  parent: string | undefined;
  /** The task's conversation, a thread root in the channel. */
  thread: string | undefined;
  /** One line on what finished looks like. */
  doneWhen: string;
  /** One line on why it is finished. */
  evidence: string;
  /** Over once the task is finished. */
  waiting: Waiting | undefined;
  links: readonly Relation[];
  refs: readonly Ref[];
  files: readonly TaskFile[];
  /** Put away: off the board, with all it had, until restored. */
  archived: boolean;
}>;
export type Task = TaskFields &
  Readonly<{
    id: string;
    /** Undefined on another client's task. */
    number: number | undefined;
    status: Status;
    createdBy: string;
    createdAt: number;
    updatedAt: number;
    finishedAt: number | undefined;
    /** Written by a newer version: shown, but not to be changed here. */
    newer: boolean;
    /** The revision this was read from. */
    head: RelayEvent;
  }>;

export const NEW_TASK: TaskFields = {
  title: "",
  notes: "",
  lane: undefined,
  order: "",
  kind: "task",
  priority: "none",
  due: undefined,
  start: undefined,
  asked: undefined,
  scheduled: [],
  repeat: undefined,
  later: {},
  next: undefined,
  previous: undefined,
  labels: [],
  module: undefined,
  assignees: [],
  parent: undefined,
  thread: undefined,
  doneWhen: "",
  evidence: "",
  waiting: undefined,
  links: [],
  refs: [],
  files: [],
  archived: false,
};

/** Tasks saved without a place in their lane go last, by number. */
const unplaced = (number: unknown) =>
  `z${(Number(number) || 0).toString(36).padStart(5, "0")}`;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const text = (value: unknown) => (typeof value === "string" ? value : "");
const optional = (value: unknown) => text(value) || undefined;
const time = (value: unknown) =>
  typeof value === "number" && value > 0 ? value : undefined;
const list = (value: unknown) => (Array.isArray(value) ? value : []);
const oneOf = <T extends string>(
  values: readonly T[],
  value: unknown,
  otherwise: T,
): T => (values.includes(value as T) ? (value as T) : otherwise);

const people = (content: JsonObject | undefined) =>
  list(content?.people).filter(
    (person): person is JsonObject & { pubkey: string } =>
      isObject(person) && typeof person.pubkey === "string",
  );
const references = (content: JsonObject | undefined) =>
  list(content?.refs).filter(
    (ref): ref is JsonObject & { key: string } =>
      isObject(ref) && !!text(ref.key),
  );
const isAssignee = (person: JsonObject) => person.role === "assignee";
const extensions = (content: JsonObject | undefined) =>
  isObject(content?.ext) ? content.ext : {};

function waitingIn(value: unknown): Waiting | undefined {
  if (!isObject(value) || !text(value.reason).trim()) return undefined;
  const { by, person, reason } = value;
  return { person: optional(person), reason: text(reason), by: text(by) };
}

function nextIn(value: unknown): Next | undefined {
  if (!isObject(value) || !Number.isInteger(value.number)) return undefined;
  const day = text(value.for);
  return DAY.test(day)
    ? {
        number: value.number as number,
        for: day,
        lane: optional(value.lane),
        order: optional(value.order),
      }
    : undefined;
}
const laterIn = (value: unknown): Later =>
  Object.fromEntries(
    COPIED.flatMap((field) => {
      const revision = isObject(value) && text(value[field]);
      return revision ? [[field, revision]] : [];
    }),
  );

/** The task in `event`, reading what it can: agents write these by hand. */
export function taskOf(event: RelayEvent): Task | undefined {
  const content = contentOf(event);
  const title = text(content?.title).trim() || tag(event, "title");
  if (!content || !title) return undefined;
  const own = extensions(content)[PLUGIN_ID];
  const ours = isObject(own) ? own : {};
  const due = text(ours.due);
  return {
    id: recordOf(event),
    number: Number.isInteger(ours.number) ? (ours.number as number) : undefined,
    title,
    notes: text(content.notes),
    status: oneOf(
      ["open", "active", "done", "canceled"],
      content.status,
      "open",
    ),
    lane: optional(ours.lane),
    order: text(ours.order) || unplaced(ours.number),
    kind: oneOf(KINDS, ours.kind, "task"),
    priority: oneOf(PRIORITIES, ours.priority, "none"),
    due: DAY.test(due) ? due : undefined,
    start: time(ours.start),
    asked: time(ours.asked),
    scheduled: list(ours.scheduled).flatMap((timer) =>
      isObject(timer) && text(timer.by) && time(timer.for)
        ? [{ by: text(timer.by), for: time(timer.for) as number }]
        : [],
    ),
    repeat: isObject(ours.repeat) ? repeatOf(ours.repeat) : undefined,
    later: laterIn(ours.later),
    next: nextIn(ours.next),
    previous: optional(ours.previous),
    labels: list(ours.labels).filter((id) => typeof id === "string"),
    module: optional(ours.module),
    assignees: people(content)
      .filter(isAssignee)
      .map(({ pubkey }) => pubkey),
    parent: optional(content.parent),
    thread: optional(content.source),
    doneWhen: text(ours.doneWhen),
    evidence: text(ours.evidence),
    waiting: waitingIn(ours.waiting),
    links: list(ours.links).flatMap((link) => {
      const kind = RELATIONS.find(
        (name) => isObject(link) && link.kind === name,
      );
      return kind && text(link.task) ? [{ kind, task: text(link.task) }] : [];
    }),
    refs: references(content).map(({ key, title, url }) => ({
      key,
      ...(text(url) ? { url: text(url) } : {}),
      ...(text(title) ? { title: text(title) } : {}),
    })),
    files: filesOf(event),
    archived: ours.archived === true,
    createdBy: text(content.createdBy),
    createdAt: time(content.createdAt) ?? event.created_at,
    updatedAt: time(content.updatedAt) ?? event.created_at,
    finishedAt: time(ours.finishedAt),
    newer: Number(content.version) > TASK_VERSION,
    head: event,
  };
}

/** The tags written from the task; any other tag is kept as it is. */
export const TASK_TAGS: ReadonlySet<string> = new Set([
  "status",
  "parent",
  "channel",
  "p",
  "ref",
  "ext",
  "lane",
  "imeta",
]);

const bytes = (value: unknown) =>
  new TextEncoder().encode(JSON.stringify(value)).length;

export type Saved = Omit<
  Task,
  "id" | "head" | "newer" | "updatedAt" | "number"
> &
  Readonly<{ number: number | undefined }>;

/** `task` as a whole revision, over what `before` held: fields and other
 * plugins' blocks that this version doesn't know stay. */
export function taskSnapshot(
  task: Saved,
  now: number,
  before?: RelayEvent,
): Snapshot {
  const was = before && contentOf(before);
  const title = named(task.title);
  const others = people(was).filter(
    (person) => !isAssignee(person) && !task.assignees.includes(person.pubkey),
  );
  const own = extensions(was)[PLUGIN_ID];
  const block = {
    version: 1,
    ...(isObject(own) ? own : {}),
    number: task.number,
    lane: task.lane,
    order: task.order,
    kind: task.kind,
    priority: task.priority,
    due: task.due,
    start: task.start,
    asked: task.asked,
    scheduled: task.scheduled.length ? task.scheduled : undefined,
    repeat: task.repeat,
    later: Object.keys(task.later).length ? task.later : undefined,
    next: task.next,
    previous: task.previous,
    labels: task.labels,
    module: task.module,
    doneWhen: task.doneWhen.trim() || undefined,
    evidence: task.evidence.trim() || undefined,
    waiting: task.waiting,
    links: task.links.length ? task.links : undefined,
    archived: task.archived || undefined,
    finishedAt: task.finishedAt,
  };
  if (bytes(block) > EXTENSION_BYTES)
    throw new Error(
      "This task is too large to save. Shorten its fields or remove some links.",
    );
  const content: JsonObject = {
    ...was,
    version: TASK_VERSION,
    title,
    status: task.status,
    parent: task.parent,
    source: task.thread,
    people: [
      ...others,
      ...task.assignees.map((pubkey) => ({ pubkey, role: "assignee" })),
    ],
    refs: task.refs.map((ref) => ({
      ...references(was).find(({ key }) => key === ref.key),
      ...ref,
    })),
    notes: task.notes,
    ext: { ...extensions(was), [PLUGIN_ID]: block },
    createdBy: task.createdBy,
    createdAt: task.createdAt,
    updatedAt: now,
  };
  if (bytes(content) > CONTENT_BYTES)
    throw new Error("This task is too long to save. Shorten its notes.");
  return {
    title,
    root: task.thread,
    content: JSON.stringify(content),
    tags: [
      ["status", task.status],
      ...["parent", "channel"].flatMap((name) =>
        text(content[name]) ? [[name, text(content[name])]] : [],
      ),
      ...people(content).map(({ pubkey }) => ["p", pubkey]),
      ...task.refs.map(({ key }) => ["ref", key]),
      ...Object.keys(extensions(content)).map((id) => ["ext", id]),
      ...(task.lane ? [["lane", task.lane]] : []),
      ...task.files.map((file) => fileTag(file, before)),
    ],
  };
}

const SETS = [
  "labels",
  "assignees",
  "links",
  "refs",
  "files",
  "scheduled",
] as const;
/** What tells one of a set from another. */
const mark = (one: string | Relation | Ref | TaskFile | Timer) =>
  typeof one === "string"
    ? one
    : "by" in one
      ? `${one.by} ${one.for}`
      : "key" in one
        ? one.key
        : "hash" in one
          ? `${one.hash} ${one.name}`
          : `${one.kind} ${one.task}`;
const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

/** `changes` made to `base`, put on `now` when someone saved in between. Two
 * people adding labels both keep theirs, as do two ticking items in the notes; a
 * field both set to something else is a clash, for the person to settle. */
export function rebase(
  base: TaskFields,
  changes: Partial<TaskFields>,
  now: TaskFields,
): Readonly<{ changes: Partial<TaskFields>; clashes: (keyof TaskFields)[] }> {
  const next: Record<string, unknown> = { ...changes };
  const clashes: (keyof TaskFields)[] = [];
  for (const field of Object.keys(changes) as (keyof TaskFields)[]) {
    if (same(base[field], now[field]) || same(changes[field], now[field]))
      continue;
    const set = SETS.find((name) => name === field);
    const notes =
      field === "notes"
        ? mergedNotes(base.notes, changes.notes ?? "", now.notes)
        : undefined;
    if (notes !== undefined) {
      next.notes = notes;
      continue;
    }
    if (!set) {
      // Of two who move a task within its lane, or ask its agents, the later
      // one wins.
      if (field !== "order" && field !== "asked") clashes.push(field);
      continue;
    }
    const wanted = changes[set] ?? [];
    const marks = (all: TaskFields[typeof set]) => new Set(all.map(mark));
    const [was, mine, theirs] = [base[set], wanted, now[set]].map(marks) as [
      Set<string>,
      Set<string>,
      Set<string>,
    ];
    next[set] = [
      ...now[set].filter((one) => mine.has(mark(one)) || !was.has(mark(one))),
      ...wanted.filter((one) => !was.has(mark(one)) && !theirs.has(mark(one))),
    ];
    // Of two files of one name, each to replace the same one, the later stays.
    if (set === "files")
      next.files = (next.files as TaskFile[]).filter(
        ({ name }, at, files) =>
          files.findLastIndex((file) => file.name === name) === at,
      );
  }
  return { changes: next as Partial<TaskFields>, clashes };
}
