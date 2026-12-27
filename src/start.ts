/** Tasks put off to a start date: whether their agents have a timer for it, and
 * the words for that. */
import { addDays, clockLabel, dayLabel, dayOf } from "./dates.ts";
import { type Lanes, laneFor } from "./settings.ts";
import type { Task, TaskFields } from "./task.ts";

/** Agents need a moment to answer, and a timer goes off up to a minute late. */
const PATIENCE_S = 5 * 60;

export const seconds = () => Math.floor(Date.now() / 1000);

/** Whether work on it hasn't begun, so that its start date still counts. */
export const isUnstarted = (task: Task, lanes: Lanes) =>
  !task.archived && !isStarted(task, lanes);
/** Whether it was begun, or finished or canceled straight away, which is when
 * the next one of its series comes. */
export const isStarted = (task: Pick<Task, "lane" | "status">, lanes: Lanes) =>
  !["backlog", "todo"].includes(laneFor(lanes, task).type);

export type Deferred = Task & Readonly<{ start: number }>;
export const isDeferred = (task: Task, lanes: Lanes): task is Deferred =>
  task.start !== undefined && isUnstarted(task, lanes);

type Scheduled = Pick<TaskFields, "assignees" | "scheduled" | "start">;
/** Assigned agents with no timer for the start date as it is now. */
export const withoutTimer = (
  { assignees, scheduled, start }: Scheduled,
  isAgent: (pubkey: string) => boolean,
) =>
  assignees.filter(
    (pubkey) =>
      isAgent(pubkey) &&
      !scheduled.some((timer) => timer.by === pubkey && timer.for === start),
  );

/** The timers that still count, with `by`'s own for the start date. */
export const scheduledBy = (
  { assignees, scheduled, start }: Scheduled,
  by: string,
): TaskFields["scheduled"] =>
  start === undefined
    ? []
    : [
        ...scheduled.filter(
          (timer) =>
            timer.for === start &&
            timer.by !== by &&
            assignees.includes(timer.by),
        ),
        { by, for: start },
      ];

const startDay = (start: number) => dayOf(new Date(start * 1000));
const isBeside = (day: string, today: string) =>
  day >= addDays(today, -1) && day <= addDays(today, 1);
/** "tomorrow", or the day itself, within a sentence. */
const dayText = (day: string, today: string) =>
  isBeside(day, today)
    ? dayLabel(day, today).toLowerCase()
    : dayLabel(day, today);
/** Whether it stays off the Tasks page for now. */
export const isPutOff = (start: number | undefined, today: string) =>
  start !== undefined && startDay(start) > today;

export type Look = "plain" | "set" | "unset" | "missed";
/** How the start date of an unstarted task shows on its card. */
export function lookOf(
  task: Deferred,
  isAgent: (pubkey: string) => boolean,
  today: string,
): Look {
  if (startDay(task.start) < today) return "missed";
  if (!task.assignees.some(isAgent)) return "plain";
  return withoutTimer(task, isAgent).length ? "unset" : "set";
}

/** On a card: the day, or that it is over. */
export function startText({ start }: Deferred, today: string): string {
  const day = startDay(start);
  return day < today ? "Missed start" : `Starts ${dayText(day, today)}`;
}
/** What its color says, in words; the time for a plain one. */
export function startHint(
  task: Deferred,
  isAgent: (pubkey: string) => boolean,
  name: (pubkey: string) => string,
  today: string,
): string {
  const at = startDay(task.start);
  const day = dayText(at, today);
  const look = lookOf(task, isAgent, today);
  if (look === "missed")
    return `Should have started ${isBeside(at, today) ? "" : "on "}${day}`;
  if (look === "plain") return `Starts ${day}, ${clockLabel(task.start)}`;
  const missing = withoutTimer(task, isAgent);
  const have = task.assignees.filter(
    (pubkey) => isAgent(pubkey) && !missing.includes(pubkey),
  );
  const named = (some: readonly string[]) => some.map(name).join(" and ");
  if (!missing.length) return `${named(have)} set a timer for ${day}`;
  const verb = missing.length === 1 ? "hasn’t" : "haven’t";
  return have.length
    ? `${named(have)} set a timer for ${day}, ${named(missing)} ${verb} yet`
    : `${named(missing)} ${verb} set a timer for ${day} yet`;
}

export type StartLine = Readonly<{
  text: string;
  look: Look;
  /** Offers to ask those again who have no timer. */
  again?: true;
  /** Agents were just asked to start, so it isn't offered. */
  starting?: true;
}>;
/** What the line below an unstarted task's start date says. */
export function startLine(
  task: Deferred,
  who: Readonly<{
    isAgent(pubkey: string): boolean;
    /** Undefined for the viewer. */
    name(pubkey: string): string | undefined;
  }>,
  now: number,
): StartLine {
  const { asked = 0, assignees, start } = task;
  const today = dayOf(new Date(now * 1000));
  const look = lookOf(task, who.isAgent, today);
  const agents = assignees.filter(who.isAgent);
  const missing = withoutTimer(task, who.isAgent);
  const [first = ""] = missing;
  const several = (one: string) =>
    missing.length === 1 ? (who.name(first) ?? "You") : one;
  const lately = (since: number) => now - since < PATIENCE_S;
  if (look === "missed" || (agents.length && start <= now && !lately(start)))
    return { look, text: notStarted(agents.length ? agents : assignees, who) };
  if (!missing.length)
    return {
      look,
      text: agents.length ? "Scheduled" : `Starts ${inDays(start, now)}`,
    };
  if (start <= now)
    return {
      look,
      starting: true,
      text: `Asked ${several(`${missing.length} agents`)} to start now`,
    };
  if (lately(asked))
    return {
      look,
      text: `Asked ${several(`${missing.length} agents`)} to set a timer`,
    };
  return {
    look,
    again: true,
    text:
      missing.length < agents.length
        ? `${several(`${missing.length} agents`)} ${missing.length === 1 ? "has" : "have"} no timer.`
        : agents.length === 1
          ? "No timer yet."
          : "No timers yet.",
  };
}

function notStarted(
  people: readonly string[],
  { name }: Readonly<{ name(pubkey: string): string | undefined }>,
): string {
  const [first] = people;
  if (!first || people.length > 1) return "Nobody has started yet";
  const called = name(first);
  return called ? `${called} hasn’t started yet` : "You haven’t started yet";
}

function inDays(start: number, now: number): string {
  const noon = (at: number) => new Date(`${startDay(at)}T12:00`).getTime();
  const days = Math.round((noon(start) - noon(now)) / 86_400_000);
  if (days <= 0) return "today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
}
