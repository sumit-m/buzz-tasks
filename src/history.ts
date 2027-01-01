/** A task's versions told as what changed from one to the next. */
import { ticksBetween } from "./checklist.ts";
import { dateLabel, dayOf, pastMoment } from "./dates.ts";
import { isSameFile, type TaskFile } from "./files.ts";
import { addressOf, type Ref, type Relation } from "./relations.ts";
import { type Repeat, ruleText } from "./repeat.ts";
import type { Task, TaskFields, Waiting } from "./task.ts";

/** Names for what a task only has ids of. */
export type Names = Readonly<{
  lane(task: Task): string;
  label(id: string): string;
  module(id: string): string;
  person(pubkey: string): string;
  task(id: string): string;
}>;
export const RELATED = {
  blocks: "Blocks",
  blockedBy: "Blocked by",
  relates: "Relates to",
} as const;

const startOf = ({ start }: Task) =>
  start === undefined ? undefined : pastMoment(start);

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export type Change = Readonly<{
  text: string;
  /** What it was, where the sentence doesn't say. */
  was?: string;
  /** What it is, where that is too long for a sentence. */
  now?: string;
  /** What it changed; none for what has another way back. */
  field?: keyof TaskFields;
}>;

function added<T>(
  field: keyof TaskFields,
  before: readonly T[],
  after: readonly T[],
  name: (one: T) => string,
  [add, remove]: readonly [string, string],
): Change[] {
  const listed = (some: readonly T[]) => some.map(name).join(", ");
  const has = (some: readonly T[], one: T) =>
    some.some((other) => JSON.stringify(other) === JSON.stringify(one));
  const more = after.filter((one) => !has(before, one));
  const less = before.filter((one) => !has(after, one));
  return [
    ...(more.length ? [{ field, text: `${add} ${listed(more)}` }] : []),
    ...(less.length ? [{ field, text: `${remove} ${listed(less)}` }] : []),
  ];
}

export const refName = (ref: Ref) => ref.title ?? addressOf(ref) ?? ref.key;

function filesChanged(
  before: readonly TaskFile[],
  after: readonly TaskFile[],
): Change[] {
  const without = (some: readonly TaskFile[], others: readonly TaskFile[]) =>
    some.filter((one) => !others.some((other) => isSameFile(one, other)));
  const [more, less] = [without(after, before), without(before, after)];
  const renewed = more.filter(({ name }) =>
    less.some((old) => old.name === name),
  );
  const rest = (some: readonly TaskFile[]) =>
    some.filter(({ name }) => !renewed.some((one) => one.name === name));
  const name = (file: TaskFile) => file.name;
  return [
    ...added("files", [], renewed, name, ["Replaced file", ""]),
    ...added("files", rest(less), rest(more), name, [
      "Added file",
      "Removed file",
    ]),
  ];
}

function notesChanged(before: string, after: string): Change[] {
  if (before === after) return [];
  const field = "notes";
  const ticks = ticksBetween(before, after);
  if (!ticks)
    return [
      {
        field,
        text: before ? "Changed notes" : "Added notes",
        was: before,
        now: after,
      },
    ];
  return [true, false].flatMap((done) => {
    const items = ticks.filter((tick) => tick.done === done);
    const names = items.map(({ text }) => `“${text}”`).join(", ");
    return items.length
      ? [{ field, text: `${done ? "Ticked" : "Unticked"} ${names}` }]
      : [];
  });
}

/** How it repeats, told by the first that changed of the rule and its end. */
function repeatChanged(
  before: Repeat | undefined,
  after: Repeat | undefined,
): Change[] {
  if (!after) return before ? [{ text: "Stopped it from repeating" }] : [];
  const rule = ruleText(after);
  const until = after.until && dateLabel(after.until, dayOf(new Date()));
  const end = until ? `until ${until}` : "without an end date";
  const dates = (some: readonly string[], others: readonly string[]) =>
    some
      .filter((date) => !others.includes(date))
      .map((date) => dateLabel(date, dayOf(new Date())))
      .join(", ");
  if (!before || ruleText(before) !== rule)
    return [{ text: `Repeats ${rule}${until ? `, ${end}` : ""}` }];
  const [more, less] = [
    dates(after.skip, before.skip),
    dates(before.skip, after.skip),
  ];
  return [
    ...(before.until === after.until ? [] : [{ text: `Repeats ${end}` }]),
    ...(more ? [{ text: `Skips ${more}` }] : []),
    ...(less ? [{ text: `No longer skips ${less}` }] : []),
  ];
}

/** What `after` changed, without who; empty when only its place in the lane
 * did. */
export function changesOf(
  before: Task | undefined,
  after: Task | undefined,
  names: Names,
): Change[] {
  if (!after) return [{ text: "Deleted it" }];
  if (!before) return [{ text: "Added it" }];
  const set = (
    field: keyof TaskFields,
    name: string,
    was: string | undefined,
    now: string | undefined,
  ): Change[] =>
    was === now
      ? []
      : [
          {
            field,
            text: now ? `Set ${name} to ${now}` : `Cleared ${name}`,
            ...(was ? { was } : {}),
          },
        ];
  const lanes = [names.lane(before), names.lane(after)] as const;
  const waits = ({ person, reason }: Waiting) =>
    `${person ? `${names.person(person)}: ` : ""}“${reason}”`;
  const waited = [before, after].map(
    ({ waiting }) => waiting && waits(waiting),
  ) as [string | undefined, string | undefined];
  const link: readonly [string, string] = ["Added link", "Removed link"];
  return [
    ...(before.title === after.title
      ? []
      : [
          {
            field: "title" as const,
            text: `Renamed it to “${after.title}”`,
            was: before.title,
          },
        ]),
    ...(lanes[0] === lanes[1]
      ? []
      : [
          {
            field: "lane" as const,
            text: `Moved it from ${lanes[0]} to ${lanes[1]}`,
          },
        ]),
    ...added("assignees", before.assignees, after.assignees, names.person, [
      "Assigned",
      "Unassigned",
    ]),
    ...(before.parent === after.parent
      ? []
      : [
          {
            field: "parent" as const,
            text: after.parent
              ? `Made it a subtask of ${names.task(after.parent)}`
              : "Made it a separate task",
            ...(before.parent && after.parent
              ? { was: names.task(before.parent) }
              : {}),
          },
        ]),
    ...set("kind", "type", capital(before.kind), capital(after.kind)),
    ...set(
      "priority",
      "priority",
      capital(before.priority),
      capital(after.priority),
    ),
    ...added("labels", before.labels, after.labels, names.label, [
      "Added label",
      "Removed label",
    ]),
    ...set(
      "module",
      "module",
      before.module && names.module(before.module),
      after.module && names.module(after.module),
    ),
    ...set("due", "due date", before.due, after.due),
    ...set("start", "start date", startOf(before), startOf(after)),
    ...repeatChanged(before.repeat, after.repeat),
    ...after.scheduled
      .filter(
        ({ by, for: at }) =>
          !before.scheduled.some(
            (timer) => timer.by === by && timer.for === at,
          ),
      )
      .map((timer) => ({ text: `Set a timer for ${pastMoment(timer.for)}` })),
    ...added(
      "links",
      before.links,
      after.links,
      ({ kind, task }: Relation) => `“${RELATED[kind]} ${names.task(task)}”`,
      link,
    ),
    ...added("refs", before.refs, after.refs, refName, link),
    ...filesChanged(before.files, after.files),
    ...notesChanged(before.notes, after.notes),
    ...set("doneWhen", "done when", before.doneWhen, after.doneWhen),
    ...set("evidence", "evidence", before.evidence, after.evidence),
    ...(waited[0] === waited[1]
      ? []
      : [
          {
            field: "waiting" as const,
            text: waited[1]
              ? `Waiting for ${waited[1]}`
              : "Cleared waiting for",
            ...(waited[0] ? { was: waited[0] } : {}),
          },
        ]),
    ...(before.archived === after.archived
      ? []
      : [{ text: after.archived ? "Archived it" : "Restored it" }]),
  ];
}
