/** Addresses of a channel's tasks, and the message that tells someone about
 * one. */
import type { Freed, Held } from "./blocks.ts";
import type { Complete } from "./subtasks.ts";
import { PLUGIN_ID, type Task } from "./task.ts";

export const PAGE = "tasks";
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export type Place = Readonly<{ channel: string; task?: string | undefined }>;

export function linkTo({ channel, task }: Place): string {
  const place = `buzz://plugin?id=${PLUGIN_ID}&page=${PAGE}&route.channel=${channel}`;
  return task ? `${place}&route.task=${task}` : place;
}

/** What the app opens a channel's tab by: one tab a channel, whichever task a
 * link was to. */
export const tabOf = (channel: string) => `${PLUGIN_ID}:${channel}`;
export function channelOfTab(target: string): string | undefined {
  const channel = target.slice(PLUGIN_ID.length + 1);
  return target === tabOf(channel) && UUID.test(channel) ? channel : undefined;
}

export function placeOf(params: unknown): Place | undefined {
  if (typeof params !== "object" || !params) return undefined;
  const { channel, task } = params as Record<string, unknown>;
  if (typeof channel !== "string" || !UUID.test(channel)) return undefined;
  if (task === undefined) return { channel };
  return typeof task === "string" && UUID.test(task)
    ? { channel, task }
    : undefined;
}

export function placeIn(link: string): Place | undefined {
  if (!URL.canParse(link)) return undefined;
  const { protocol, host, searchParams } = new URL(link);
  if (protocol !== "buzz:" || host !== "plugin") return undefined;
  if (searchParams.get("id") !== PLUGIN_ID) return undefined;
  return placeOf({
    channel: searchParams.get("route.channel"),
    task: searchParams.get("route.task") ?? undefined,
  });
}

export function taskIn(link: string): Required<Place> | undefined {
  const place = placeIn(link);
  return place?.task ? { channel: place.channel, task: place.task } : undefined;
}

const ABOUT = /^(?:@(.+) I assigned you )?#\d+: .*\n(\S+)(?:\n\n([\s\S]+))?$/;

/** Starts a task's chat: it says which task without the plugin too. */
export const chatMessage = (
  task: Pick<Task, "number" | "title" | "id">,
  channel: string,
) => `#${task.number}: ${task.title}\n${linkTo({ channel, task: task.id })}`;

const called = (names: readonly string[]) =>
  names.map((name) => `@${name}`).join(" ");
/** Reads well without the plugin, and to an agent. */
export const assignedMessage = (
  names: readonly string[],
  task: Pick<Task, "number" | "title" | "id">,
  channel: string,
) => `${called(names)} I assigned you ${chatMessage(task, channel)}`;

type Numbered = Pick<Task, "number" | "id">;
const at = ({ id }: Numbered, channel: string) => linkTo({ channel, task: id });

/** For agents anywhere: in words, and in UTC, which their timers use. */
export function momentText(seconds: number): string {
  const moment = new Date(seconds * 1000);
  const written = (timeZone?: string) => ({
    day: moment.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone,
    }),
    clock: moment.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    }),
  });
  const [here, utc] = [written(), written("UTC")];
  if (here.day !== utc.day)
    return `${here.day} at ${here.clock} (${utc.day} at ${utc.clock} UTC)`;
  return here.clock === utc.clock
    ? `${here.day} at ${here.clock} UTC`
    : `${here.day} at ${here.clock} (${utc.clock} UTC)`;
}

const LATER =
  "Set a timer for that time now, then mark the task as scheduled. When the timer goes off, read the task again: if it's still assigned to you and not finished, do it and answer in the task's chat. Otherwise leave it alone.";
/** What an agent has to do about a task that starts later. */
export const startsLater = (start: number) =>
  `Don't start yet. This task starts on ${momentText(start)}. ${LATER}`;

/** Tells agents that a task they have starts at another time than `was`. */
export function startMessage(
  names: readonly string[],
  task: Numbered & Readonly<{ start: number | undefined }>,
  was: number | undefined,
  now: number,
  channel: string,
  by: readonly Pick<Task, "number">[] = [],
): string {
  const { number, start } = task;
  const then = was === undefined ? "" : momentText(was);
  const text =
    start === undefined
      ? `#${number} no longer has a start date. ${by.length ? `Delete your timer, but don't start yet: ${blockedBy(by)}` : "Delete your timer and start now."}`
      : start > now
        ? then
          ? `#${number} now starts on ${momentText(start)} instead of ${then}. Move your timer to the new time, then mark the task as scheduled again.`
          : `#${number} now has a start date. ${startsLater(start)}`
        : was !== undefined && was <= now
          ? `#${number} should have started on ${then}. Start it now. If you still have a timer for it, delete it.`
          : `Start #${number} now${then && ` instead of on ${then}`}. If you set a timer for it, delete it.`;
  return `${called(names)} ${text}\n${at(task, channel)}`;
}
/** In the form of "Tasks #2 and #5". */
const tasksNamed = (tasks: readonly Pick<Task, "number">[]) => {
  const numbers = tasks.map(({ number }) => `#${number}`);
  const last = numbers.pop();
  return numbers.length
    ? `Tasks ${numbers.join(", ")} and ${last}`
    : `Task ${last}`;
};
/** What an agent has to know of a task that others block. */
export const blockedBy = (
  by: readonly Pick<Task, "number">[],
  where = "here",
) =>
  `${tasksNamed(by)} ${by.length > 1 ? "have" : "has"} to be finished first. You'll get a message ${where} when ${by.length > 1 ? "they are" : "it is"}.`;

/** Tells agents that a task they have can't be started any more. */
export const heldMessage = (
  names: readonly string[],
  { task, by }: Pick<Held, "task" | "by">,
  channel: string,
) =>
  `${called(names)} Don't start Task #${task.number} yet: ${blockedBy(by)}\n${at(task, channel)}`;

/** That a task can be started, and what to look at before that. */
export function freedText({ task, by, how }: Freed): string {
  const [it, was] = [`Task #${task.number}`, tasksNamed(by)];
  const many = by.length > 1;
  if (how === "unlinked")
    return `${it} is no longer blocked by ${was}, so you can start it now.`;
  if (how === "finished")
    return `${was} ${many ? "are" : "is"} finished, so you can start ${it} now.`;
  return `${was} ${many ? "are" : "is"} ${how} and no longer ${many ? "block" : "blocks"} ${it}. Confirm that ${it} remains valid without ${was}'s results, then proceed to start it.`;
}
export const freedMessage = (
  names: readonly string[],
  freed: Freed,
  channel: string,
) => `${called(names)} ${freedText(freed)}\n${at(freed.task, channel)}`;

/** That the subtasks of a task are over, for whoever finishes it. */
export function completeText({ canceled, none, task }: Complete): string {
  const it = `Task #${task.number}`;
  if (none)
    return `All subtasks for ${it} were canceled. Check whether the task is still needed.`;
  const without = canceled.length
    ? ` ${tasksNamed(canceled)} ${canceled.length > 1 ? "were" : "was"} canceled.`
    : "";
  return `All subtasks for ${it} are complete.${without} Check the combined results to ensure everything works together before finishing the task.`;
}
export const completeMessage = (
  names: readonly string[],
  complete: Complete,
  channel: string,
) =>
  `${called(names)} ${completeText(complete)}\n${at(complete.task, channel)}`;

/** Asks agents again that haven't said they set a timer. */
export const againMessage = (
  names: readonly string[],
  task: Numbered & Readonly<{ start: number }>,
  channel: string,
) =>
  `${called(names)} #${task.number} starts on ${momentText(task.start)}, but it isn't marked as scheduled yet. Make sure you have a timer for that time, then mark the task as scheduled.\n${at(task, channel)}`;

/** Asks whom a task waits for. */
export const waitingMessage = (
  name: string,
  reason: string,
  { id, number }: Pick<Task, "number" | "id">,
  channel: string,
) =>
  `@${name} #${number} is waiting for you: ${reason}\n${linkTo({ channel, task: id })}`;

/** Tells whoever asked that the task can go on. */
export const waitedMessage = (
  name: string,
  reason: string,
  { id, number }: Pick<Task, "number" | "id">,
  channel: string,
) =>
  `@${name} #${number} isn't waiting any more, so it can go on. It waited for: ${reason}\n${linkTo({ channel, task: id })}`;

/** The task a message is about, when it is nothing but its link, starts its
 * chat or tells people they were assigned it; `told` are their names, `more`
 * is what else agents were told. */
export function messageTask(content: string):
  | Readonly<{
      task: Required<Place>;
      told: readonly string[];
      more: string | undefined;
    }>
  | undefined {
  const text = content.trim();
  const about = ABOUT.exec(text);
  const task = taskIn(about?.[2] ?? text.replace(/^<(\S+)>$/, "$1"));
  const [told, more] = [about?.[1]?.split(" @") ?? [], about?.[3]];
  // Someone's own words below a link aren't ours to draw.
  return task && (told.length || !more) ? { task, told, more } : undefined;
}
