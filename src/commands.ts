/** What an agent can do with a channel's tasks: words in, words out. Nothing
 * here knows what runs the agent or connects it to the relay. */
import type { Blocks } from "./blocks.ts";
import type { Board, Reopened } from "./board.ts";
import {
  chatOf,
  concerned,
  type Post,
  startConcerns,
  tellAssigned,
  tellBlocks,
  tellComplete,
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
import { blockedBy, completeText, freedText, linkTo, taskIn } from "./links.ts";
import { DUES } from "./overview.ts";
import {
  addressOf,
  blockedTasks,
  blockersOf,
  RELATIONS,
  type Ref,
  type Relation,
  refOf,
  relationsOf,
} from "./relations.ts";
import {
  forNext,
  newestOf,
  type Repeat,
  type Rule,
  repeating,
  repeatingFrom,
  ruleIn,
  ruleText,
} from "./repeat.ts";
import type { Action } from "./roles.ts";
import { isUnfinished, laneFor, named, sameName } from "./settings.ts";
import {
  isStarted,
  isUnstarted,
  scheduledBy,
  seconds,
  withoutTimer,
} from "./start.ts";
import {
  type Complete,
  familiesOf,
  openParts,
  progressOf,
} from "./subtasks.ts";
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
  /** The next ones of series that this call has added. */
  added: readonly Task[];
  /** What this call has held up or freed that nobody was told of yet. */
  blocks: Blocks[];
  /** Tasks whose last subtask it ended, and those it put back in progress. */
  complete: Complete[];
  reopened: readonly Reopened[];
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
  subtask_of: { parent: undefined },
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
      `Unable to read the start date "${value}". Write it as 2026-12-31, which starts at 9:00, or with a time, as 2026-12-31T14:00Z.`,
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

const inEnglish = (rule: Rule) => ruleText(rule, "en-GB");

/** What the call changes about how the task comes back. A first date that isn't
 * one of the rule's moves to one. */
function repeatIn(
  { board }: Desk,
  args: Args,
  was: TaskFields,
  now: Partial<TaskFields>,
): Partial<TaskFields> {
  const words = text(args, "repeat");
  const end = text(args, "repeat_until");
  if (!words && !end) return {};
  if (words && sameName(words, "never")) return { repeat: undefined };
  const { due, lane, start } = { ...was, ...now };
  const today = dayOf(new Date((start ?? seconds()) * 1000));
  const rule = words ? ruleIn(words, today) : was.repeat;
  if (!rule)
    throw new Error(
      words
        ? `Unable to read the repeat "${words}". Write it as "every wednesday", "every 2 weeks on mon, thu", "every month on 30" or "every month on the last day". "never" stops it.`
        : "This task doesn't repeat yet. Give repeat too.",
    );
  const until = !end
    ? was.repeat?.until
    : sameName(end, "never")
      ? undefined
      : dayIn(end);
  const given = { ...rule, until, skip: was.repeat?.skip ?? [] };
  // One that came after it was deleted: another may again.
  const again = was.next && { next: undefined };
  if (isStarted({ lane, status: "open" }, board.snapshot().lanes))
    return {
      ...again,
      repeat: repeatingFrom(given, { due, start }, seconds()),
    };
  const first = repeating(given, { due, start }, seconds());
  if (until && until < first.repeat.for)
    throw new Error(
      `repeat_until (${until}) can't be before the first start date (${first.repeat.for}).`,
    );
  return { ...again, ...first };
}

/** What the call changes about when the task starts, and who has a timer. */
function startIn(
  { viewer }: Desk,
  args: Args,
  was: TaskFields,
  now: Partial<TaskFields>,
): Partial<TaskFields> {
  const start = "start" in now ? now.start : was.start;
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
  const moves = start !== was.start;
  if (args.without_notifying === true && (moves || now.assignees))
    throw new Error(
      "Not saved: a task with a start date is always announced, so that its agents know to set a timer. Remove without_notifying and try again.",
    );
  if (marks && !assignees.includes(viewer))
    throw new Error(
      "You can't mark this task as scheduled, as it isn't assigned to you.",
    );
  return {
    ...((moves || now.assignees) && { asked: seconds() }),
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
  const start = text(args, "start");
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
  const parent = text(args, "subtask_of");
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
    ...(start && { start: momentIn(start) }),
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
    ...(parent && { parent: taskNamed(desk, parent).id }),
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
  const dated = { ...changes, ...repeatIn(desk, args, was, changes) };
  return {
    ...dated,
    ...startIn(desk, args, was, dated),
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
  const families = familiesOf(tasks);
  const parent = families.parentOf(task.id);
  const { all, done } = progressOf(families.partsOf(task.id), lanes);
  const about = [
    task.kind === "task" ? "" : task.kind,
    task.priority === "none" ? "" : task.priority,
    task.due ? `due ${task.due}` : "",
    task.due && task.due < today && isUnfinished(lane) ? "overdue" : "",
    task.start && isUnstarted(task, lanes) ? startsOf(task.start, today) : "",
    task.repeat && isUnstarted(task, lanes)
      ? `repeats ${inEnglish(task.repeat)}`
      : "",
    parent ? `subtask of #${parent.number}` : "",
    all ? `${done} of ${all} subtasks finished` : "",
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
function repeatsOf(repeat: Repeat): string {
  const { skip, until } = repeat;
  const rule = [
    inEnglish(repeat),
    ...(until ? [`until ${until}`] : []),
    ...(skip.length ? [`but not on ${listed(skip)}`] : []),
  ].join(", ");
  return `${rule}. The next one is added when this one starts.`;
}
const dayAt = (seconds: number) =>
  new Date(seconds * 1000).toISOString().slice(0, 10);

export const show: Command = async (desk, args) => {
  const { board, channel, opener, read, viewer } = desk;
  const { labels, lanes, modules, solo, tasks } = board.snapshot();
  const task = taskGiven(desk, args);
  read.set(task.id, task);
  const { waiting } = task;
  const person = calling(
    desk,
    await desk.names([
      ...task.assignees,
      ...familiesOf(tasks)
        .partsOf(task.id)
        .flatMap(({ assignees }) => assignees),
      task.createdBy,
      ...(waiting ? [waiting.by, waiting.person ?? ""] : []).filter(Boolean),
    ]),
  );
  const nameOf = (
    id: string,
    all: readonly Readonly<{ id: string; name: string }>[],
  ) => all.find((one) => one.id === id)?.name;
  const relations = relationsOf(task, tasks);
  const families = familiesOf(tasks);
  const parent = families.parentOf(task.id);
  const parts = families.partsOf(task.id);
  const next = tasks.find(({ previous }) => previous === task.id);
  const blockers =
    task.assignees.includes(viewer) && isUnstarted(task, lanes)
      ? blockersOf(task, tasks, lanes)
      : [];
  const lines: [string, string | number | false | undefined][] = [
    ["Assigned to", task.assignees.map(person).join(", ") || "nobody"],
    ["Subtask of", parent && lineOf(desk, parent)],
    [
      "Subtasks",
      parts.length &&
        ["", ...parts.map((part) => `- ${lineOf(desk, part, person)}`)].join(
          "\n",
        ),
    ],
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
    ["Repeats", task.repeat && !task.next && repeatsOf(task.repeat)],
    ["Next one", next && lineOf(desk, next)],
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
    ...(blockers.length
      ? [
          `Don't start yet: ${blockedBy(blockers, solo ? "in this chat" : "in the task's chat")}`,
        ]
      : []),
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
function refuseTwin(
  desk: Desk,
  { parent, title }: Pick<TaskFields, "parent" | "title">,
  confirmed: boolean,
) {
  const { lanes, tasks } = desk.board.snapshot();
  // A task and its subtasks have much of their titles in common.
  const isFamily = (task: Task) =>
    !!parent && (task.id === parent || task.parent === parent);
  const [twin] = tasks
    .filter((task) => !task.archived && isUnfinished(laneFor(lanes, task)))
    .map((task) => ({ task, like: likeness(task.title, title) }))
    .filter(({ like, task }) => like >= (isFamily(task) ? SAME : ALIKE))
    .sort((a, b) => b.like - a.like);
  if (!twin) return;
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
    return `Saved, but unable to send the message to ${told}.`;
  }
}

/** Tells those whose tasks this call held up or freed, the agent itself here. */
async function tellFreed(desk: Desk): Promise<string[]> {
  const { board, channel, post, viewer } = desk;
  const { roster, solo } = board.snapshot();
  const lines: string[] = [];
  for (const blocks of desk.blocks.splice(0)) {
    for (const freed of blocks.freed)
      if (freed.task.assignees.includes(viewer)) lines.push(freedText(freed));
    const known = async (pubkeys: readonly string[]) => {
      const names = await desk.names(pubkeys);
      return pubkeys.map((pubkey) => ({
        pubkey,
        handle: names.get(pubkey) ?? pubkey.slice(0, 8),
        agent: roster.get(pubkey) === "bot",
      }));
    };
    const numbers = [...blocks.freed, ...blocks.held]
      .map(({ task }) => `#${task.number}`)
      .join(", ");
    try {
      const told = await tellBlocks(
        board,
        channel,
        blocks,
        viewer,
        known,
        post,
      );
      const who = [...new Set(told.map(({ handle }) => handle))].join(", ");
      if (who)
        lines.push(
          `Told ${who} in ${solo ? "this chat" : `the chat of ${numbers}`}.`,
        );
    } catch {
      lines.push(`Saved, but unable to send the message about ${numbers}.`);
    }
  }
  return lines;
}

/** Tells whoever has a task that this call ended its last subtask, the agent
 * itself here, and which finished ones went on again. */
async function tellParents(desk: Desk): Promise<string[]> {
  const { board, channel, complete, post, reopened, viewer } = desk;
  const { lanes, roster, solo } = board.snapshot();
  const lines = reopened.map(
    ({ parent: { now } }) =>
      `Task #${now.number} was finished. It moved back to ${laneFor(lanes, now).name}, as it has an unfinished subtask again.`,
  );
  for (const one of complete.splice(0)) {
    const { assignees, number } = one.task;
    if (assignees.includes(viewer)) lines.push(completeText(one));
    try {
      const told = await tellComplete(
        board,
        channel,
        one,
        viewer,
        async (pubkeys) => {
          const names = await desk.names(pubkeys);
          return pubkeys.map((pubkey) => ({
            pubkey,
            handle: names.get(pubkey) ?? pubkey.slice(0, 8),
            agent: roster.get(pubkey) === "bot",
          }));
        },
        post,
      );
      if (told.length)
        lines.push(
          `Told ${told.map(({ handle }) => handle).join(", ")} in ${solo ? "this chat" : `the chat of #${number}`} that all its subtasks are complete.`,
        );
    } catch {
      lines.push(`Saved, but unable to send the message about #${number}.`);
    }
  }
  return lines;
}

const lanesOfParts = ({ board }: Desk, parts: readonly Task[]) => {
  const { lanes } = board.snapshot();
  const names = parts.map(
    (part) => `#${part.number} (${laneFor(lanes, part).name})`,
  );
  const last = names.pop();
  return names.length ? `${names.join(", ")} and ${last}` : `${last}`;
};
/** Why a task can't be finished, and what to do about it. */
function unfinishedText(desk: Desk, { number }: Task, parts: readonly Task[]) {
  const it = `Task #${number}`;
  const named = lanesOfParts(desk, parts);
  return parts.length > 1
    ? `${it} can't be finished yet: subtasks ${named} aren't finished. Wait for them, or finish one yourself if you've checked that its work is done. If a subtask is no longer needed, cancel it. If it's still needed, but not for ${it}, remove it from ${it} and it becomes a separate task.`
    : `${it} can't be finished yet: subtask ${named} isn't finished. Wait for it, or finish it yourself if you've checked that its work is done. If it's no longer needed, cancel it. If it's still needed, but not for ${it}, remove it from ${it} and it becomes a separate task.`;
}
const openOf = ({ board }: Desk, { id }: Task) => {
  const { lanes, tasks } = board.snapshot();
  return openParts(id, familiesOf(tasks), lanes);
};

/** For whoever gave a subtask away: they needn't look whether it's done. */
function aboutWaiting(desk: Desk, task: Task, before: TaskFields): string {
  const { lanes, solo, tasks } = desk.board.snapshot();
  const parent = familiesOf(tasks).parentOf(task.id);
  const given =
    task.parent !== before.parent ||
    task.assignees.some((who) => !before.assignees.includes(who));
  if (!parent?.assignees.includes(desk.viewer) || !given) return "";
  if (!task.assignees.some((who) => who !== desk.viewer)) return "";
  return isUnfinished(laneFor(lanes, task))
    ? `You'll get a message in ${solo ? "this chat" : `Task #${parent.number}'s chat`} when all its subtasks are finished or canceled. Don't wait or check until then.`
    : "";
}
/** For whoever cancels a task that is split. */
function aboutLeft(desk: Desk, task: Task, before: Task): string {
  const { lanes } = desk.board.snapshot();
  const canceled = (one: Task) => laneFor(lanes, one).type === "canceled";
  const parts = openOf(desk, task);
  if (!canceled(task) || canceled(before) || !parts.length) return "";
  return parts.length > 1
    ? `Its subtasks ${lanesOfParts(desk, parts)} aren't finished. Cancel those that are no longer needed.`
    : `Its subtask ${lanesOfParts(desk, parts)} isn't finished. Cancel it if it's no longer needed.`;
}

/** For whoever starts a task that others still block. */
function aboutBlockers({ board }: Desk, task: Task, before: Task | undefined) {
  const { lanes, tasks } = board.snapshot();
  const open = isUnfinished(laneFor(lanes, task)) && isStarted(task, lanes);
  if (!open || (before && isStarted(before, lanes))) return "";
  const by = blockersOf(task, tasks, lanes).map(
    (one) => `Task #${one.number} (${laneFor(lanes, one).name})`,
  );
  return by.length
    ? `Task #${task.number} is still blocked by ${by.join(" and ")}. Unless you were asked to start anyway, move it back and wait.`
    : "";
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

/** Asks the agent for a timer for the next one of `task`, again with each call
 * until it says it has one: without it the series would end there. */
function aboutNextTimer(
  { board, viewer }: Desk,
  task: Task,
  next: Task,
  isNew: boolean,
): string {
  const { number, start = 0 } = next;
  if (start <= seconds() || !isUnstarted(next, board.snapshot().lanes))
    return "";
  if (!withoutTimer(next, (pubkey) => pubkey === viewer).length) return "";
  const when = `It starts on ${momentOf(start)}, in ${secondsTo(start)} seconds, and nobody starts it without a timer.`;
  return isNew
    ? `#${number} is assigned to you as well. ${when} Before you go on with #${task.number}, set a timer for that time and mark #${number} as scheduled.`
    : `You haven't set a timer for #${number}, the next one, yet. ${when} Set one for that time now and mark #${number} as scheduled.`;
}

/** What there is to say about the next one of `task`: others are told in its
 * chat when this call added it, the agent itself here. */
async function nextUp(
  desk: Desk,
  task: Task,
  before?: Task,
): Promise<string[]> {
  const isNext = ({ previous }: Task) => previous === task.id;
  const added = desk.added.find(isNext);
  if (added)
    return [
      `Added the next one: ${lineOf(desk, added)}`,
      await tell(desk, {}, added, NEW_TASK),
      aboutNextTimer(desk, task, added, true),
    ];
  if (task.next && !before?.next)
    return [
      `Unable to add the next task for repeating task #${task.number}. No action is needed: it will be added automatically the next time someone opens this channel's tasks.`,
    ];
  const next = desk.board.snapshot().tasks.find(isNext);
  return next ? [aboutNextTimer(desk, task, next, false)] : [];
}

export const add: Command = async (desk, args) => {
  allow(desk, "addTasks");
  const title = named(required(args, "title", "what has to be done."));
  const main = text(args, "subtask_of");
  refuseTwin(
    desk,
    { title, parent: main && taskNamed(desk, main).id },
    args.confirmed_different === true,
  );
  const fields = await fieldsIn(desk, args, NEW_TASK);
  const task = await desk.board.addTask({ ...fields, title });
  return [
    `Added ${lineOf(desk, task)}`,
    linkTo({ channel: desk.channel, task: task.id }),
    filesLeft(args, task),
    await tell(desk, args, task, NEW_TASK),
    aboutTimer(desk, args, task),
    aboutBlockers(desk, task, undefined),
    aboutWaiting(desk, task, NEW_TASK),
    ...(await tellFreed(desk)),
    ...(await tellParents(desk)),
    ...(await nextUp(desk, task)),
  ]
    .filter(Boolean)
    .join("\n");
};

const FIELD: Partial<Record<keyof TaskFields, string>> = {
  kind: "type",
  doneWhen: "done when",
  parent: "subtask of",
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
  { forAll = false, onlyTicks = false } = {},
): Promise<Readonly<{ task: Task; changes: Partial<TaskFields> }>> {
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
  const result = await board.editTask(base, changes, forAll);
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
    return { task: result.task, changes };
  }
  const { fields, task: theirs } = result;
  read.set(task.id, {
    ...seen,
    ...Object.fromEntries(fields.map((field) => [field, theirs[field]])),
  });
  const { lanes, modules, tasks } = board.snapshot();
  const parent = tasks.find(({ id }) => id === theirs.parent);
  const now = (field: keyof TaskFields) =>
    field === "lane"
      ? laneFor(lanes, theirs).name
      : field === "parent"
        ? parent && `#${parent.number}`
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

/** Changes the next one too, which others may be given by that. */
async function changeNext(
  desk: Desk,
  started: Task,
  next: Task,
  changes: Partial<TaskFields>,
): Promise<string[]> {
  const copied = forNext(changes, seconds());
  if (!copied) return [];
  const { task } = await save(desk, next, async () => copied, { forAll: true });
  return [
    `Changed in #${task.number} too, and with it in all later ones.`,
    await tell(desk, {}, task, next),
    aboutNextTimer(desk, started, task, false),
  ];
}

const REPEATS = ["repeat", "repeat_until"] as const;

export const edit: Command = async (desk, args) => {
  allow(desk, "editTasks");
  const { lanes, tasks } = desk.board.snapshot();
  const before = taskGiven(desk, args);
  const newest = newestOf(before, tasks);
  const next =
    newest && newest !== before && isUnstarted(newest, lanes)
      ? newest
      : undefined;
  if (next && REPEATS.some((name) => text(args, name))) {
    const [repeat, repeat_until] = REPEATS.map((name) => args[name]);
    const its = { repeat, repeat_until, task: String(next.number) };
    const rest = { ...args, repeat: undefined, repeat_until: undefined };
    const changed = await edit(desk, its);
    const more = Object.entries(rest).some(
      ([name, value]) =>
        !["task", "channel"].includes(name) &&
        (value === true || texts({ value }, "value")),
    );
    return [
      `#${before.number} has already started, so its repeat was changed on the next one:`,
      changed,
      ...(more ? [await edit(desk, rest)] : []),
    ].join("\n");
  }
  const forAll = args.later_too === true;
  if (forAll && !next && !before.repeat && !text(args, "repeat"))
    throw new Error(
      "This task doesn't repeat, so there are no later ones. Leave out later_too.",
    );
  const { changes, task } = await save(
    desk,
    before,
    (base) => fieldsIn(desk, args, base),
    { forAll, onlyTicks: isTicking(args) && !text(args, "notes") },
  );
  return [
    `Saved ${lineOf(desk, task)}`,
    filesLeft(args, task),
    await tell(desk, args, task, before),
    aboutTimer(desk, args, task),
    aboutBlockers(desk, task, before),
    aboutWaiting(desk, task, before),
    aboutLeft(desk, task, before),
    ...(await tellFreed(desk)),
    ...(await tellParents(desk)),
    ...(forAll && next
      ? await changeNext(desk, task, next, changes)
      : await nextUp(desk, task, before)),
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
  const parts = openOf(desk, before);
  if (!isDone && parts.length)
    throw new Error(unfinishedText(desk, before, parts));
  const { task } = await save(desk, before, async ({ files }) => ({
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
    ...(await tellFreed(desk)),
    ...(await tellParents(desk)),
    ...(await nextUp(desk, task, before)),
  ]
    .filter(Boolean)
    .join("\n");
};

export const remove: Command = async (desk, args) => {
  allow(desk, "deleteTasks");
  const task = taskGiven(desk, args);
  await desk.board.deleteTask(task.id);
  const deleted = `Deleted ${lineOf(desk, task)}`;
  return [
    deleted,
    ...(await tellFreed(desk)),
    ...(await tellParents(desk)),
  ].join("\n");
};
