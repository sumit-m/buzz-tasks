/** What an agent can do with a channel's tasks: words in, words out. Nothing
 * here knows what runs the agent or connects it to the relay. */
import type { Board } from "./board.ts";
import {
  chatOf,
  concerned,
  type Post,
  startConcerns,
  tellAssigned,
  tellStart,
  tellWaiting,
} from "./chat.ts";
import { type Item, itemsIn, mergedNotes, ticked } from "./checklist.ts";
import { dayOf, momentAt, START_CLOCK } from "./dates.ts";
import {
  MOST_FILES,
  nameIn,
  sizeText,
  type TaskFile,
  UNKNOWN_TYPE,
  withFile,
} from "./files.ts";
import { type Filters, matches, NO_FILTERS } from "./filters.ts";
import { linkTo, taskIn } from "./links.ts";
import { DUES } from "./overview.ts";
import {
  addressOf,
  blockedTasks,
  RELATIONS,
  type Ref,
  type Relation,
  refOf,
  relationsOf,
} from "./relations.ts";
import type { Action } from "./roles.ts";
import { isUnfinished, laneFor, named, sameName } from "./settings.ts";
import { isUnstarted, scheduledBy, seconds, withoutTimer } from "./start.ts";
import {
  KINDS,
  NEW_TASK,
  PRIORITIES,
  type Task,
  type TaskFields,
  type Waiting,
} from "./task.ts";

/** One agent at one channel's board. */
export type Desk = Readonly<{
  /** Loaded already. */
  board: Board;
  channel: string;
  viewer: string;
  /** `YYYY-MM-DD` */
  today: string;
  names(pubkeys: readonly string[]): Promise<ReadonlyMap<string, string>>;
  post: Post;
  /** Uploads the local file at `path`, for a task to have. */
  attach(path: string): Promise<TaskFile>;
  /** What this agent does to open a file by its address, in words. */
  opener: string;
  /** Tasks as this agent last read them in full, so that it never writes over
   * a change it hasn't seen. */
  read: Map<string, Task>;
}>;
export type Args = Readonly<Record<string, unknown>>;
type Command = (desk: Desk, args: Args) => Promise<string>;

/** Fields `edit` can empty, as agents name them. */
export const EMPTIED = {
  notes: { notes: "" },
  due: { due: undefined },
  start: { start: undefined, asked: undefined },
  labels: { labels: [] },
  module: { module: undefined },
  assigned_to: { assignees: [] },
  done_when: { doneWhen: "" },
  // Either ends it.
  waiting_reason: { waiting: undefined },
  waiting_for: { waiting: undefined },
} satisfies Record<string, Partial<TaskFields>>;

const LISTED = 100;
const NAMED = 40;
const SAME = 0.8;
const ALIKE = 0.5;

/** Some models fill in every field they are offered, so a blank one counts as
 * left out: `clear` is what empties a field. */
function text(args: Args, name: string): string | undefined {
  const value = args[name];
  return typeof value === "string" || typeof value === "number"
    ? String(value).trim() || undefined
    : undefined;
}
function texts(args: Args, name: string): string[] | undefined {
  const value = args[name];
  const all = (Array.isArray(value) ? value : [value]).flatMap(
    (one) => text({ one }, "one") ?? [],
  );
  return all.length ? all : undefined;
}
function required(args: Args, name: string, what: string): string {
  const value = text(args, name);
  if (!value) throw new Error(`Give ${name}: ${what}`);
  return value;
}

const listed = (names: readonly string[]) =>
  names.length > NAMED
    ? `${names.slice(0, NAMED).join(", ")} and ${names.length - NAMED} more`
    : names.join(", ") || "none";
const none = (what: string, wanted: string, names: readonly string[]) =>
  new Error(`No ${what} "${wanted}". There are: ${listed(names)}.`);

function oneOf<T extends string>(
  what: string,
  all: readonly T[],
  wanted: string,
): T {
  const found = all.find((one) => sameName(one, wanted));
  if (!found) throw none(what, wanted, all);
  return found;
}
function byName<T extends Readonly<{ name: string }>>(
  what: string,
  all: readonly T[],
  wanted: string,
): T {
  const found = all.find(({ name }) => sameName(name, wanted));
  if (!found)
    throw none(
      what,
      wanted,
      all.map(({ name }) => name),
    );
  return found;
}
function dayIn(value: string): string {
  const day = new Date(`${value}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(day.getTime()) ||
    !day.toISOString().startsWith(value)
  )
    throw new Error(`"${value}" isn't a day. Write it as 2026-12-31.`);
  return value;
}

const MOMENT =
  /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(?::\d{2}(?:\.\d+)?)?\s*(?:(Z|UTC)|([+-]\d{2}):?(\d{2}))?)?$/i;
/** Without a zone it is a time where the agent runs. */
function momentIn(value: string): number {
  const [, day, clock = START_CLOCK, utc, hours, minutes] =
    MOMENT.exec(value) ?? [];
  const zone = utc ? "Z" : hours ? `${hours}:${minutes}` : "";
  const moment = day && momentAt(dayIn(day), `${clock}${zone}`);
  if (!moment)
    throw new Error(
      `Can't read the start date "${value}". Write it as 2026-12-31, which starts at 9:00, or with a time, as 2026-12-31T14:00Z.`,
    );
  return moment;
}
/** Timers in Buzz Desktop take no date, only how long to wait. */
const secondsTo = (start: number) => start - seconds();
const momentOf = (seconds: number) =>
  `${new Date(seconds * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC`;

const DOING: Partial<Record<Action, string>> = {
  addTasks: "add tasks",
  editTasks: "change tasks",
  deleteTasks: "delete tasks",
};
function allow({ board }: Desk, action: Action) {
  if (board.can(action)) return;
  const { archived, role } = board.snapshot();
  if (archived) throw new Error("This channel is archived.");
  if (!role) throw new Error("You aren't a member of this channel.");
  throw new Error(
    `Only this channel's owner and admins can ${DOING[action]}.${role === "guest" ? " You are a guest here." : ""}`,
  );
}

function taskNamed({ board, channel }: Desk, wanted: string): Task {
  const { partial, tasks } = board.snapshot();
  const link = taskIn(wanted);
  if (link && link.channel !== channel)
    throw new Error("That task is in another channel.");
  const number = Number(wanted.replace(/^#/, ""));
  const task = tasks.find((one) =>
    link ? one.id === link.task : one.number === number,
  );
  if (!task)
    throw new Error(
      `No task ${link ? "at that link" : `#${wanted.replace(/^#/, "")}`}.${partial ? " It may be finished: this channel has too many tasks to look those up." : ""}`,
    );
  return task;
}
const taskGiven = (desk: Desk, args: Args) =>
  taskNamed(desk, required(args, "task", "its number or link."));

async function membersNamed(
  { board, names, viewer }: Desk,
  wanted: readonly string[],
): Promise<string[]> {
  if (wanted.every((name) => sameName(name, "me"))) return [viewer];
  const members = [...board.snapshot().roster]
    .filter(([, role]) => role !== "writer")
    .map(([pubkey]) => pubkey);
  const known = await names(members);
  const found = wanted.map((one) => {
    const name = one.replace(/^@/, "");
    if (sameName(name, "me")) return viewer;
    if (members.includes(name.toLowerCase())) return name.toLowerCase();
    const same = members.filter((member) =>
      sameName(known.get(member) ?? "", name),
    );
    if (same.length > 1)
      throw new Error(
        `${same.length} members are named "${name}". Give the public key: ${same.join(" or ")}.`,
      );
    const [member] = same;
    if (!member)
      throw none(
        "member",
        name,
        members.map((pubkey) => known.get(pubkey) ?? pubkey),
      );
    return member;
  });
  return [...new Set(found)];
}

const wordsIn = (text: string) =>
  text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** The item with all those words and no more, or the only one that has them. */
function itemNamed(notes: string, wanted: string, done: boolean): Item {
  const items = itemsIn(notes);
  const words = ` ${wordsIn(wanted).join(" ")} `;
  const has = (match: (its: string) => boolean) =>
    items.filter(({ text }) => match(` ${wordsIn(text).join(" ")} `));
  const same = has((its) => its === words);
  const found = same.length ? same : has((its) => its.includes(words));
  const names = [...new Set(found.map(({ text }) => text))];
  if (names.length > 1)
    throw new Error(
      `"${wanted}" matches ${names.length} checklist items: ${listed(names)}. Use the full text of one.`,
    );
  // Of several with the same words, one that isn't so yet.
  const item = found.find((one) => one.done !== done) ?? found[0];
  if (!item)
    throw new Error(
      `No checklist item matches "${wanted}". Available items: ${listed(items.map(({ text }) => text))}.`,
    );
  return item;
}
const TICKS = [
  ["tick", true],
  ["untick", false],
] as const;
const isTicking = (args: Args) => TICKS.some(([name]) => texts(args, name));
const tickedAs = (args: Args, notes: string) =>
  TICKS.reduce(
    (all, [name, done]) =>
      (texts(args, name) ?? []).reduce(
        (text, item) => ticked(text, itemNamed(text, item, done), done),
        all,
      ),
    notes,
  );

/** The task's files with those given, uploaded last: everything else about
 * the call is right by then. */
async function filesIn(
  { attach }: Desk,
  args: Args,
  was: readonly TaskFile[],
): Promise<Partial<TaskFields>> {
  const paths = texts(args, "files") ?? [];
  const removed = (texts(args, "remove_files") ?? []).map((name) =>
    byName("file", was, name),
  );
  if (!paths.length && !removed.length) return {};
  const names = paths.map(nameIn);
  const twice = names.find((name, at) => names.indexOf(name) !== at);
  if (twice)
    throw new Error(`Two of these files are named ${twice}. Rename one.`);
  let files = was.filter((file) => !removed.includes(file));
  const all = new Set([...files.map(({ name }) => name), ...names]);
  const over = all.size - MOST_FILES;
  if (over > 0)
    throw new Error(
      `File limit reached (${MOST_FILES} per task). Remove at least ${over === 1 ? "1 file" : `${over} files`}, then try again.`,
    );
  for (const path of paths) files = withFile(files, await attach(path));
  return { files };
}
/** What came of it, for a call that had to do with files. */
const filesLeft = (args: Args, { files }: Task) =>
  texts(args, "files") || texts(args, "remove_files")
    ? `Files on the task now: ${listed(files.map(({ name }) => name))}`
    : "";

const REASON_LENGTH = 200;
async function waitingIn(desk: Desk, args: Args): Promise<Waiting | undefined> {
  const who = text(args, "waiting_for");
  const reason = text(args, "waiting_reason");
  if (!reason) {
    if (who)
      throw new Error("Give waiting_reason: one line on what is needed.");
    return undefined;
  }
  if (reason.length > REASON_LENGTH)
    throw new Error(
      `Keep waiting_reason to ${REASON_LENGTH} characters. The rest can go in the task's chat.`,
    );
  const [person] = who ? await membersNamed(desk, [who]) : [];
  return { person, reason: named(reason), by: desk.viewer };
}

/** What the call changes about when the task starts, and who has a timer. */
function startIn(
  { viewer }: Desk,
  args: Args,
  was: TaskFields,
  now: Partial<TaskFields>,
): Partial<TaskFields> {
  const given = text(args, "start");
  const start = given
    ? momentIn(given)
    : "start" in now
      ? now.start
      : was.start;
  const { assignees = was.assignees } = now;
  const due = "due" in now ? now.due : was.due;
  const marks = args.scheduled === true;
  if (start === undefined) {
    if (marks)
      throw new Error(
        "This task has no start date, so there is nothing to schedule. Leave out scheduled.",
      );
    return {};
  }
  if (due && dayOf(new Date(start * 1000)) > due)
    throw new Error(`The start date can't be after the due date (${due}).`);
  if (args.without_notifying === true && (given || now.assignees))
    throw new Error(
      "Not saved: a task with a start date is always announced, so that its agents know to set a timer. Remove without_notifying and try again.",
    );
  if (marks && !assignees.includes(viewer))
    throw new Error(
      "You can't mark this task as scheduled, as it isn't assigned to you.",
    );
  const asks = start !== was.start || !!now.assignees;
  return {
    ...(given && { start }),
    ...(asks && { asked: seconds() }),
    ...(marks && {
      scheduled: scheduledBy({ ...was, assignees, start }, viewer),
    }),
  };
}

/** The fields given, by their names in the channel. */
async function fieldsIn(
  desk: Desk,
  args: Args,
  was: TaskFields & Partial<Pick<Task, "id">>,
): Promise<Partial<TaskFields>> {
  const { labels, lanes, modules } = desk.board.snapshot();
  const cleared = (texts(args, "clear") ?? []).map((name) =>
    oneOf("field to clear", Object.keys(EMPTIED), name.replaceAll("-", "_")),
  );
  const title = text(args, "title");
  const notes = text(args, "notes");
  const laneName = text(args, "lane");
  const lane = laneName && byName("lane", lanes.lanes, laneName);
  if (lane && lane.type === "done")
    throw new Error("To mark it done, use channel_tasks_finish.");
  const kind = text(args, "type");
  const priority = text(args, "priority");
  const due = text(args, "due");
  const labelNames = texts(args, "labels");
  const module = text(args, "module");
  const assigned = texts(args, "assigned_to");
  const doneWhen = text(args, "done_when");
  const waiting = await waitingIn(desk, args);
  const links = texts(args, "blocked_by")?.map(
    (task): Relation => ({
      kind: "blockedBy",
      task: taskNamed(desk, task).id,
    }),
  );
  if (links?.some(({ task }) => task === was.id))
    throw new Error("A task can't wait for itself.");
  const refs = texts(args, "links")?.map((address): Ref => {
    const ref = refOf(address);
    if (!ref) throw new Error(`"${address}" isn't a web address.`);
    return ref;
  });
  const changes: Partial<TaskFields> = {
    ...Object.assign(
      {},
      ...cleared.map((name) => EMPTIED[name as keyof typeof EMPTIED]),
    ),
    ...(title && { title: named(title) }),
    ...(notes && { notes }),
    ...(isTicking(args) && { notes: tickedAs(args, notes ?? was.notes) }),
    ...(lane && { lane: lane.id }),
    ...(kind && { kind: oneOf("type", KINDS, kind) }),
    ...(priority && { priority: oneOf("priority", PRIORITIES, priority) }),
    ...(due && { due: dayIn(due) }),
    ...(labelNames && {
      labels: labelNames.map((name) => byName("label", labels, name).id),
    }),
    ...(module && {
      module: byName(
        "module",
        modules.filter(({ archived }) => !archived),
        module,
      ).id,
    }),
    ...(assigned && { assignees: await membersNamed(desk, assigned) }),
    ...(doneWhen && { doneWhen }),
    ...(waiting && { waiting }),
    ...(links && {
      links: [
        ...was.links,
        ...links.filter(
          ({ task }) =>
            !was.links.some(
              (link) => link.kind === "blockedBy" && link.task === task,
            ),
        ),
      ],
    }),
    ...(refs && {
      refs: [
        ...was.refs,
        ...refs.filter(({ key }) => !was.refs.some((ref) => ref.key === key)),
      ],
    }),
    ...(typeof args.archived === "boolean" && { archived: args.archived }),
  };
  return {
    ...changes,
    ...startIn(desk, args, was, changes),
    ...(await filesIn(desk, args, was.files)),
  };
}

const calling =
  ({ viewer }: Desk, names: ReadonlyMap<string, string>) =>
  (pubkey: string) =>
    pubkey === viewer ? "you" : (names.get(pubkey) ?? pubkey.slice(0, 8));

const waitsFor = (
  { person, reason }: Waiting,
  name: (pubkey: string) => string,
) => `waiting for ${person ? `${name(person)}: ` : ""}${reason}`;

const startsOf = (start: number, today: string) =>
  start > seconds()
    ? `starts ${momentOf(start)}`
    : dayOf(new Date(start * 1000)) < today
      ? `should have started ${momentOf(start)}`
      : "";

/** One task on one line. */
function lineOf(
  { board, today }: Desk,
  task: Task,
  person?: (pubkey: string) => string,
): string {
  const { lanes, tasks } = board.snapshot();
  const lane = laneFor(lanes, task);
  const about = [
    task.kind === "task" ? "" : task.kind,
    task.priority === "none" ? "" : task.priority,
    task.due ? `due ${task.due}` : "",
    task.due && task.due < today && isUnfinished(lane) ? "overdue" : "",
    task.start && isUnstarted(task, lanes) ? startsOf(task.start, today) : "",
    blockedTasks(tasks, lanes).has(task.id) ? "blocked" : "",
    task.waiting ? (person ? waitsFor(task.waiting, person) : "waiting") : "",
    task.archived ? "archived" : "",
  ].filter(Boolean);
  const title = task.title.replace(/\s+/g, " ");
  return [
    `#${task.number ?? "?"} [${lane.name}] ${title}`,
    about.length ? ` (${about.join(", ")})` : "",
    person && task.assignees.length
      ? ` - ${task.assignees.map(person).join(", ")}`
      : "",
  ].join("");
}

export const list: Command = async (desk, args) => {
  const { board, channel, today } = desk;
  const { labels, lanes, modules, partial, tasks } = board.snapshot();
  const laneName = text(args, "lane");
  const lane = laneName && byName("lane", lanes.lanes, laneName);
  const type = text(args, "type");
  const priority = text(args, "priority");
  const label = text(args, "label");
  const module = text(args, "module");
  const due = text(args, "due");
  const who = text(args, "assigned_to");
  const archived = args.archived === true;
  const finished = args.finished === true || archived;
  const filters: Filters = {
    ...NO_FILTERS,
    kinds: type ? [oneOf("type", KINDS, type)] : [],
    priorities: priority ? [oneOf("priority", PRIORITIES, priority)] : [],
    labels: label ? [byName("label", labels, label).id] : [],
    modules: module ? [byName("module", modules, module).id] : [],
    dues: due ? [oneOf("due filter", DUES, due)] : [],
    assignees: !who
      ? []
      : sameName(who, "nobody")
        ? [""]
        : await membersNamed(desk, [who]),
  };
  const place = (task: Task) => lanes.lanes.indexOf(laneFor(lanes, task));
  const found = tasks
    .filter((task) => {
      const its = laneFor(lanes, task);
      const over = !isUnfinished(its);
      return (
        task.archived === archived &&
        (lane ? its === lane : finished || !over) &&
        matches(task, filters, text(args, "search") ?? "", {
          finished: over,
          today,
        })
      );
    })
    .sort((a, b) => place(a) - place(b));
  const shown = found.slice(0, LISTED);
  const person = calling(
    desk,
    await desk.names(
      shown.flatMap(({ assignees, waiting }) => [
        ...assignees,
        ...(waiting?.person ? [waiting.person] : []),
      ]),
    ),
  );
  return [
    shown.map((task) => lineOf(desk, task, person)).join("\n") ||
      "No tasks like that.",
    found.length > LISTED
      ? `And ${found.length - LISTED} more: filter to see them.`
      : "",
    partial && (finished || (lane && !isUnfinished(lane)))
      ? "This channel has too many tasks to list the finished ones."
      : "",
    `Lanes: ${lanes.lanes.map(({ name }) => name).join(", ")}`,
    `Board: ${linkTo({ channel })}`,
  ]
    .filter(Boolean)
    .join("\n\n");
};

const RELATED: Record<(typeof RELATIONS)[number], string> = {
  blockedBy: "Blocked by",
  blocks: "Blocks",
  relates: "Related to",
};
const dayAt = (seconds: number) =>
  new Date(seconds * 1000).toISOString().slice(0, 10);

export const show: Command = async (desk, args) => {
  const { board, channel, opener, read } = desk;
  const { labels, modules, tasks } = board.snapshot();
  const task = taskGiven(desk, args);
  read.set(task.id, task);
  const { waiting } = task;
  const person = calling(
    desk,
    await desk.names([
      ...task.assignees,
      task.createdBy,
      ...(waiting ? [waiting.by, waiting.person ?? ""] : []).filter(Boolean),
    ]),
  );
  const nameOf = (
    id: string,
    all: readonly Readonly<{ id: string; name: string }>[],
  ) => all.find((one) => one.id === id)?.name;
  const relations = relationsOf(task, tasks);
  const lines: [string, string | number | undefined][] = [
    ["Assigned to", task.assignees.map(person).join(", ") || "nobody"],
    [
      "Waiting for",
      waiting &&
        `${waiting.person ? `${person(waiting.person)}: ` : ""}${waiting.reason} (asked by ${person(waiting.by)})`,
    ],
    [
      "Start date",
      task.start &&
        `${momentOf(task.start)}${task.start > seconds() ? `, in ${secondsTo(task.start)} seconds. Don't start before then.` : ""}`,
    ],
    [
      "Timers set by",
      task.scheduled
        .filter((timer) => timer.for === task.start)
        .map(({ by }) => person(by))
        .join(", "),
    ],
    ["Done when", task.doneWhen],
    ["Why it's done", task.evidence],
    ["Labels", task.labels.flatMap((id) => nameOf(id, labels) ?? []).join()],
    ["Module", task.module && nameOf(task.module, modules)],
    ...RELATIONS.map((kind): [string, string] => [
      RELATED[kind],
      relations
        .flatMap((relation) => {
          const other =
            relation.kind === kind &&
            tasks.find(({ id }) => id === relation.task);
          return other ? [lineOf(desk, other)] : [];
        })
        .join("; "),
    ]),
    [
      "Links",
      task.refs
        .flatMap((ref) => {
          const address = addressOf(ref);
          return address
            ? [ref.title ? `${ref.title} ${address}` : address]
            : [];
        })
        .join(", "),
    ],
    [
      "Files",
      task.files.length
        ? [
            "",
            ...task.files.map(
              ({ name, size, type, url }) =>
                `- ${name} (${type === UNKNOWN_TYPE ? "" : `${type}, `}${sizeText(size)}): ${url}`,
            ),
            `To open one, ${opener}.`,
          ].join("\n")
        : undefined,
    ],
    ["Chat", task.thread && `thread ${task.thread} in channel ${channel}`],
    ["Added", `by ${person(task.createdBy)} on ${dayAt(task.createdAt)}`],
    ["Link", linkTo({ channel, task: task.id })],
    ["Notes", task.notes && `\n${task.notes}`],
  ];
  return [
    lineOf(desk, task),
    ...lines.flatMap(([name, value]) => (value ? [`${name}: ${value}`] : [])),
  ].join("\n");
};

/** How much of their words two titles share, from 0 to 1. */
function likeness(a: string, b: string): number {
  const [mine, theirs] = [a, b].map((title) => new Set(wordsIn(title))) as [
    Set<string>,
    Set<string>,
  ];
  const shared = [...mine].filter((word) => theirs.has(word)).length;
  return shared / (mine.size + theirs.size - shared || 1);
}
function refuseTwin(desk: Desk, title: string, confirmed: boolean) {
  const { lanes, tasks } = desk.board.snapshot();
  const [twin] = tasks
    .filter((task) => !task.archived && isUnfinished(laneFor(lanes, task)))
    .map((task) => ({ task, like: likeness(task.title, title) }))
    .sort((a, b) => b.like - a.like);
  if (!twin || twin.like < ALIKE) return;
  const line = lineOf(desk, twin.task);
  if (twin.like >= SAME)
    throw new Error(
      confirmed
        ? `Not added: ${line} has the same title. Give yours one that tells them apart.`
        : `Not added, as this task exists already: ${line}. Use it instead.`,
    );
  if (!confirmed)
    throw new Error(
      `Not added, as it may be the same as ${line}. Ask whoever asked you before adding it.`,
    );
}

/** Tells those a task was newly given to, and whom it waits for or waited;
 * what came of it, in words. */
async function tell(
  desk: Desk,
  args: Args,
  task: Task,
  before: Pick<Task, "assignees" | "start" | "waiting">,
): Promise<string> {
  const { board, channel, post, viewer } = desk;
  const isAgent = (pubkey: string) =>
    board.snapshot().roster.get(pubkey) === "bot";
  const given =
    args.without_notifying === true
      ? []
      : task.assignees.filter(
          (pubkey) => pubkey !== viewer && !before.assignees.includes(pubkey),
        );
  const asked = concerned(before.waiting, task.waiting, viewer);
  const waits = asked && board.snapshot().roster.has(asked) ? asked : undefined;
  const moved = startConcerns(board, before, task, isAgent).filter(
    (pubkey) => pubkey !== viewer,
  );
  if (!given.length && !moved.length && !waits) return "";
  const names = await desk.names([
    ...given,
    ...moved,
    ...(waits ? [waits] : []),
  ]);
  const toldOf = (pubkey: string) => ({
    pubkey,
    handle: names.get(pubkey) ?? pubkey.slice(0, 8),
    agent: isAgent(pubkey),
  });
  const people = given.map(toldOf);
  const agents = moved.map(toldOf);
  const everyone = [...people, ...agents, ...(waits ? [toldOf(waits)] : [])];
  const told = [...new Set(everyone.map(({ handle }) => handle))].join(", ");
  try {
    const { solo } = board.snapshot();
    // Started once for both messages, or each could start its own.
    const chatting = solo
      ? task
      : { ...task, thread: await chatOf(board, channel, task, post) };
    if (people.length)
      await tellAssigned(board, channel, chatting, people, post);
    if (agents.length)
      await tellStart(board, channel, chatting, before, agents, post);
    if (waits) {
      const who = toldOf(waits);
      await tellWaiting(board, channel, chatting, before.waiting, who, post);
    }
    return `Told ${told} in ${solo ? "this chat" : "the task's chat"}.`;
  } catch {
    return `Saved, but the message to ${told} couldn't be sent.`;
  }
}

/** What an agent has to know about its own timer: that it needs one, or how
 * long the one it says it set should run. */
function aboutTimer({ board, viewer }: Desk, args: Args, task: Task): string {
  const { number, start = 0 } = task;
  if (start <= seconds() || !isUnstarted(task, board.snapshot().lanes))
    return "";
  if (args.scheduled === true)
    return `#${number} starts in ${secondsTo(start)} seconds. If your timer counts seconds, make sure it has that many left.`;
  return withoutTimer(task, (pubkey) => pubkey === viewer).length
    ? `#${number} is assigned to you and starts on ${momentOf(start)}, in ${secondsTo(start)} seconds. Don't start yet: set a timer for that time, then mark it as scheduled.`
    : "";
}

export const add: Command = async (desk, args) => {
  allow(desk, "addTasks");
  const title = named(required(args, "title", "what has to be done."));
  refuseTwin(desk, title, args.confirmed_different === true);
  const fields = await fieldsIn(desk, args, NEW_TASK);
  const task = await desk.board.addTask({ ...fields, title });
  return [
    `Added ${lineOf(desk, task)}`,
    linkTo({ channel: desk.channel, task: task.id }),
    filesLeft(args, task),
    await tell(desk, args, task, NEW_TASK),
    aboutTimer(desk, args, task),
  ]
    .filter(Boolean)
    .join("\n");
};

const FIELD: Partial<Record<keyof TaskFields, string>> = {
  kind: "type",
  doneWhen: "done when",
  start: "start date",
  waiting: "waiting for",
};
/** Saves over what the agent last read of the task: what others changed since
 * stays, and what both changed is refused. Files go by those it has now, and
 * so do the notes when only ticked, which leaves the agent's reading of them as
 * old as it was. */
async function save(
  desk: Desk,
  task: Task,
  changesTo: (base: Task) => Promise<Partial<TaskFields>>,
  onlyTicks = false,
): Promise<Task> {
  const { board, read } = desk;
  const seen = read.get(task.id) ?? task;
  const base = {
    ...seen,
    files: task.files,
    ...(onlyTicks && { notes: task.notes }),
  };
  const changes = await changesTo(base);
  if (!Object.keys(changes).length)
    throw new Error("Nothing to change: give the fields to change.");
  const result = await board.editTask(base, changes);
  if (result.status === "saved") {
    const notes = onlyTicks
      ? mergedNotes(task.notes, changes.notes ?? "", seen.notes)
      : undefined;
    if (read.has(task.id))
      read.set(task.id, {
        ...seen,
        ...changes,
        ...(onlyTicks && { notes: notes ?? seen.notes }),
      });
    return result.task;
  }
  const { fields, task: theirs } = result;
  read.set(task.id, {
    ...seen,
    ...Object.fromEntries(fields.map((field) => [field, theirs[field]])),
  });
  const { lanes, modules } = board.snapshot();
  const now = (field: keyof TaskFields) =>
    field === "lane"
      ? laneFor(lanes, theirs).name
      : field === "module"
        ? modules.find(({ id }) => id === theirs.module)?.name
        : field === "waiting"
          ? theirs.waiting?.reason
          : field === "start"
            ? theirs.start && momentOf(theirs.start)
            : theirs[field];
  throw new Error(
    [
      `Not saved: someone else changed #${theirs.number} since you read it. It now has:`,
      ...fields.map(
        (field) => `${FIELD[field] ?? field}: ${now(field) || "nothing"}`,
      ),
      "Work that into yours, then try again.",
    ].join("\n"),
  );
}

export const edit: Command = async (desk, args) => {
  allow(desk, "editTasks");
  const before = taskGiven(desk, args);
  const task = await save(
    desk,
    before,
    (base) => fieldsIn(desk, args, base),
    isTicking(args) && !text(args, "notes"),
  );
  return [
    `Saved ${lineOf(desk, task)}`,
    filesLeft(args, task),
    await tell(desk, args, task, before),
    aboutTimer(desk, args, task),
  ]
    .filter(Boolean)
    .join("\n");
};

export const finish: Command = async (desk, args) => {
  allow(desk, "editTasks");
  const { lanes } = desk.board.snapshot();
  const before = taskGiven(desk, args);
  const evidence = named(
    required(args, "evidence", "one line on why it's done."),
  );
  const done = lanes.lanes.find(({ type }) => type === "done");
  const isDone = laneFor(lanes, before).type === "done";
  const task = await save(desk, before, async ({ files }) => ({
    evidence,
    ...(!isDone && done && { lane: done.id }),
    ...(await filesIn(desk, args, files)),
  }));
  const open = itemsIn(task.notes).filter((item) => !item.done);
  return [
    `Finished ${lineOf(desk, task)}`,
    filesLeft(args, task),
    open.length
      ? `Still unticked in the task's checklist: ${listed(open.map((item) => item.text))}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
};

export const remove: Command = async (desk, args) => {
  allow(desk, "deleteTasks");
  const task = taskGiven(desk, args);
  await desk.board.deleteTask(task.id);
  return `Deleted ${lineOf(desk, task)}`;
};
