/** Tasks that come back. Only the next one of a series is a task: starting it
 * adds the one after it, on the rule's next date. */
import { unticked } from "./checklist.ts";
import {
  addDays,
  addMonths,
  dateLabel,
  dayOf,
  daysBetween,
  momentIn,
  START_CLOCK,
  wallAt,
  weekdayOf,
  zoneHere,
} from "./dates.ts";
import type { Task, TaskFields } from "./task.ts";

/** On days of the week, from 0 for Sunday, or on one of the month. */
export type Rule = Readonly<{ every: number }> &
  (
    | Readonly<{ unit: "week"; days: readonly number[] }>
    | Readonly<{ unit: "month"; day: number | "last" }>
  );
export type Repeat = Rule &
  Readonly<{
    /** The date this task stands for, whenever it really starts. */
    for: string;
    /** When later ones start: a time on the wall in a time zone. */
    clock: string;
    zone: string;
    /** Days from the start to the due date of later ones. */
    dueAfter?: number | undefined;
    /** The last day one may start on. */
    until?: string | undefined;
    skip: readonly string[];
  }>;

/** The task after this one, promised with the save that started this one. */
export type Next = Readonly<{
  number: number;
  for: string;
  /** Where this one was, for the next to take its place. */
  lane?: string | undefined;
  order?: string | undefined;
}>;

/** What a later task takes over. */
export const COPIED = [
  "title",
  "notes",
  "doneWhen",
  "kind",
  "priority",
  "labels",
  "module",
  "assignees",
] as const;
export type Copied = (typeof COPIED)[number];
/** Fields changed for one task only, by the revision that has them as they are
 * for later ones. */
export type Later = Readonly<Partial<Record<Copied, string>>>;

/** The rule's dates after `after`, which is in a week or month that counts,
 * from `first` on. */
function* datesAfter(
  rule: Rule,
  after: string,
  first = addDays(after, 1),
): Generator<string> {
  const sunday = addDays(after, -weekdayOf(after));
  for (let at = 0; ; at += rule.every) {
    const month = addMonths(after, at);
    const end = addDays(addMonths(month, 1), -1);
    const dates =
      rule.unit === "week"
        ? rule.days.map((day) => addDays(sunday, at * 7 + day))
        : [
            rule.day === "last" || rule.day > Number(end.slice(8))
              ? end
              : addDays(month, rule.day - 1),
          ];
    for (const date of dates.sort())
      if (date > after && date >= first) yield date;
  }
}

/** The first `most` dates after this one's until the end, skipped ones too. */
export function comingDates(repeat: Repeat, most: number): string[] {
  const dates: string[] = [];
  for (const date of datesAfter(repeat, repeat.for)) {
    if (dates.length >= most || (repeat.until && date > repeat.until)) break;
    dates.push(date);
  }
  return dates;
}
/** The next date that is neither skipped nor over. */
export function nextDate(repeat: Repeat, now: number): string | undefined {
  for (const date of datesAfter(repeat, repeat.for)) {
    if (repeat.until && date > repeat.until) return undefined;
    if (repeat.skip.includes(date)) continue;
    if (momentIn(date, repeat.clock, repeat.zone) > now) return date;
  }
}
/** The rule's first date from `from` on. */
export const firstDate = (rule: Rule, from: string) =>
  datesAfter({ ...rule, every: 1 }, addDays(from, -1)).next().value as string;

/** What a person sets of it. */
export type Repeating = Rule & Partial<Pick<Repeat, "until" | "skip">>;

/** Those of `dates` that the rule has, as it may have changed since. */
const still = (repeat: Repeat, dates: readonly string[]) =>
  dates.filter(
    (date) => datesAfter(repeat, repeat.for, date).next().value === date,
  );

type HowTo = Readonly<{
  /** False for a start that only the rule before gave it. */
  chosen?: boolean;
  zone?: string;
}>;
/** `rule` for a task that starts at `start`, or at the first of its dates from
 * then on. The due date moves with it. */
export function repeating(
  rule: Repeating,
  { due, start }: Pick<TaskFields, "due" | "start">,
  now: number,
  { chosen = true, zone = zoneHere() }: HowTo = {},
): Readonly<{ repeat: Repeat; start: number; due: string | undefined }> {
  const [day = "", clock = START_CLOCK] = start
    ? wallAt(start, zone).split("T")
    : [];
  const today = wallAt(now, zone).slice(0, 10);
  const soonest =
    momentIn(today, clock, zone) > now ? today : addDays(today, 1);
  const date = firstDate(rule, chosen && day ? day : soonest);
  const dueAfter = due && day ? daysBetween(day, due) : undefined;
  const repeat = { ...rule, for: date, clock, zone, dueAfter, skip: [] };
  return {
    repeat: { ...repeat, skip: still(repeat, rule.skip ?? []) },
    start: date === day && start ? start : momentIn(date, clock, zone),
    due:
      dueAfter !== undefined
        ? addDays(date, dueAfter)
        : due && due < date
          ? date
          : due,
  };
}
/** The same for one that has started: it stays as it is, and the rule's first
 * date is for the next. */
export function repeatingFrom(
  rule: Repeating,
  { due, start }: Pick<TaskFields, "due" | "start">,
  now: number,
  zone = zoneHere(),
): Repeat {
  const [day = "", clock = ""] = wallAt(start ?? now, zone).split("T");
  const repeat = {
    ...rule,
    for: day,
    clock: start ? clock : START_CLOCK,
    zone,
    dueAfter: start && due ? daysBetween(day, due) : undefined,
    skip: [],
  };
  return { ...repeat, skip: still(repeat, rule.skip ?? []) };
}

/** `rule` on the day of `start`, if it has only one. */
export function movedTo(rule: Repeating, start: number): Repeating {
  const day = dayOf(new Date(start * 1000));
  if (rule.unit === "week")
    return rule.days.length > 1 ? rule : { ...rule, days: [weekdayOf(day)] };
  return rule.day === "last" ? rule : { ...rule, day: Number(day.slice(8)) };
}

/** The last there is of the series of `task`; undefined when it was deleted. */
export function newestOf(task: Task, tasks: readonly Task[]): Task | undefined {
  const seen = new Set<Task>();
  let newest: Task | undefined = task;
  while (newest?.next && !seen.has(newest)) {
    seen.add(newest);
    const { id }: Task = newest;
    newest = tasks.find(({ previous }) => previous === id);
  }
  return newest;
}
/** Whether another one comes after it. */
export const comesAgain = ({ next, repeat }: Task) =>
  !next &&
  !!repeat &&
  comingDates(repeat, repeat.skip.length + 1).some(
    (date) => !repeat.skip.includes(date),
  );

const same = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
/** Whether `field` differs in a way a later task would take over. */
const differs = (field: Copied, a: TaskFields, b: TaskFields) =>
  field === "notes"
    ? unticked(a.notes) !== unticked(b.notes)
    : !same(a[field], b[field]);

/** What of `changes` to a task that has started goes for the next one too, which
 * is a task of its own by then. */
export function forNext(
  changes: Partial<TaskFields>,
  now: number,
): Partial<TaskFields> | undefined {
  const copied: Partial<TaskFields> = Object.fromEntries(
    COPIED.flatMap((field) =>
      field in changes ? [[field, changes[field]]] : [],
    ),
  );
  if (!Object.keys(copied).length) return undefined;
  const { assignees, notes } = copied;
  return {
    ...copied,
    ...(notes !== undefined && { notes: unticked(notes) }),
    ...(assignees && { asked: now }),
  };
}

/** What an edit from `was` to `now` means for later ones: unless it is `forAll`
 * of them, they keep what `revision` has. */
export function laterOf(
  was: TaskFields,
  now: TaskFields,
  revision: string,
  forAll: boolean,
): Pick<TaskFields, "later" | "repeat"> {
  const { repeat } = now;
  if (!repeat || !was.repeat) return { repeat, later: {} };
  if (was.next) return { repeat, later: was.later };
  const later: Partial<Record<Copied, string>> = { ...now.later };
  for (const field of COPIED) {
    if (!differs(field, was, now)) continue;
    if (forAll) delete later[field];
    else later[field] ??= revision;
  }
  const moved = was.start !== now.start || was.due !== now.due;
  if (!forAll || !moved || !now.start || !same(was.repeat, repeat))
    return { repeat, later };
  const [day = "", clock = ""] = wallAt(now.start, repeat.zone).split("T");
  const dueAfter = now.due ? daysBetween(day, now.due) : undefined;
  return { repeat: { ...repeat, clock, dueAfter }, later };
}

/** The task after `task`, `revisions` being those its `later` names. */
export function followerOf(
  task: Task,
  { for: day }: Next,
  repeat: Repeat,
  revisions: ReadonlyMap<string, Task>,
  now: number,
): Partial<TaskFields> & Pick<TaskFields, "title"> {
  const { clock, dueAfter, skip, zone } = repeat;
  const kept = <Field extends Copied>(field: Field): TaskFields[Field] =>
    (revisions.get(task.later[field] ?? "") ?? task)[field];
  return {
    title: kept("title"),
    notes: unticked(kept("notes")),
    doneWhen: kept("doneWhen"),
    kind: kept("kind"),
    priority: kept("priority"),
    labels: kept("labels"),
    module: kept("module"),
    assignees: kept("assignees"),
    start: momentIn(day, clock, zone),
    asked: now,
    due: dueAfter === undefined ? undefined : addDays(day, dueAfter),
    repeat: { ...repeat, for: day, skip: skip.filter((date) => date > day) },
    previous: task.id,
  };
}

const nameOfDay = (
  day: number,
  weekday: "long" | "short",
  locale: string | undefined,
) =>
  // The first of February 2026 is a Sunday.
  new Date(2026, 1, 1 + day).toLocaleDateString(locale, { weekday });
const listed = (names: readonly string[]) =>
  names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
const ORDINALS = new Intl.PluralRules("en", { type: "ordinal" });
const ENDING: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "st",
  two: "nd",
  few: "rd",
};
export const ordinal = (day: number) =>
  `${day}${ENDING[ORDINALS.select(day)] ?? "th"}`;

/** "every Wednesday", within a sentence; for agents in English throughout. */
export function ruleText(rule: Rule, locale?: string): string {
  const { every } = rule;
  if (rule.unit === "month") {
    const day = rule.day === "last" ? "last day" : ordinal(rule.day);
    return every === 1
      ? rule.day === "last"
        ? "on the last day of every month"
        : `every month on the ${day}`
      : `every ${every} months on the ${day}`;
  }
  const days = rule.days;
  const names = listed(
    days.map((day) =>
      nameOfDay(day, days.length > 2 ? "short" : "long", locale),
    ),
  );
  if (every > 1) return `every ${every} weeks on ${names}`;
  if (days.length === 7) return "every day";
  return `every ${String(days) === "1,2,3,4,5" ? "weekday" : names}`;
}
/** The same on its own. */
export const ruleName = (rule: Rule): string => {
  const text = ruleText(rule).replace(/^on the /, "");
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const SHOWN = 3;
/** Below the rule: when it comes back after this one. */
export function againText(repeat: Repeat, today: string): string {
  const dates = comingDates(repeat, SHOWN + 1 + repeat.skip.length)
    .filter((date) => !repeat.skip.includes(date))
    .map((date) => dateLabel(date, today));
  if (!dates.length) return "This is the last one";
  return dates.length > SHOWN
    ? `Again on ${dates.slice(0, SHOWN).join(", ")}…`
    : `Again on ${listed(dates)}, then it ends`;
}

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
/** A rule in words, as "every 2 weeks on mon, thu"; a week or month without a
 * day has that of `from`. Undefined when it can't be read. */
export function ruleIn(words: string, from: string): Rule | undefined {
  const text = words.toLowerCase().trim();
  const every = Number(/\b(\d+)[ -]?(?:weeks?|months?)\b/.exec(text)?.[1] ?? 1);
  if (every < 1 || every > 99) return undefined;
  if (/\bmonth/.test(text)) {
    if (/\blast\b/.test(text)) return { every, unit: "month", day: "last" };
    const [, day = from.slice(8)] =
      /\bmonth(?:s|ly)?\b\D*(\d+)/.exec(text) ?? [];
    return Number(day) >= 1 && Number(day) <= 31
      ? { every, unit: "month", day: Number(day) }
      : undefined;
  }
  const week = (days: readonly number[]): Rule => ({
    every,
    unit: "week",
    days,
  });
  if (/\bweekdays?\b/.test(text)) return week([1, 2, 3, 4, 5]);
  if (/^(?:daily|every ?day)$/.test(text)) return week([0, 1, 2, 3, 4, 5, 6]);
  const named = DAYS.flatMap((name, day) =>
    new RegExp(`\\b${name}[a-z]*\\b`).test(text) ? [day] : [],
  );
  if (named.length) return week(named);
  return /^(?:weekly|every (?:\d+ )?weeks?)$/.test(text)
    ? week([weekdayOf(from)])
    : undefined;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isDay = (value: unknown): value is string =>
  typeof value === "string" && DAY.test(value);
const isZone = (value: unknown): value is string => {
  try {
    return (
      !!value && !!new Intl.DateTimeFormat("en", { timeZone: String(value) })
    );
  } catch {
    return false;
  }
};
const isWhole = (value: unknown, from: number, to: number): value is number =>
  Number.isInteger(value) &&
  (value as number) >= from &&
  (value as number) <= to;

/** A rule as a record has it; undefined when it isn't one. */
export function repeatOf(
  value: Readonly<Record<string, unknown>>,
): Repeat | undefined {
  const { clock, day, days, dueAfter, every, skip, unit, until, zone } = value;
  if (!isWhole(every, 1, 99) || !isDay(value.for)) return undefined;
  const rest = {
    for: value.for,
    clock: /^\d{2}:\d{2}$/.test(String(clock)) ? String(clock) : START_CLOCK,
    zone: isZone(zone) ? zone : zoneHere(),
    dueAfter: isWhole(dueAfter, 0, 9999) ? dueAfter : undefined,
    until: isDay(until) ? until : undefined,
    skip: Array.isArray(skip) ? skip.filter(isDay) : [],
  };
  if (unit === "month")
    return day === "last" || isWhole(day, 1, 31)
      ? { every, unit, day, ...rest }
      : undefined;
  const on = (Array.isArray(days) ? days : []).filter((one) =>
    isWhole(one, 0, 6),
  );
  return unit === "week" && on.length
    ? { every, unit, days: [...new Set<number>(on)].sort(), ...rest }
    : undefined;
}
