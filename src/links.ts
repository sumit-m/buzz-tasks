/** Addresses of a channel's tasks, and the message that tells someone about
 * one. */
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

const ABOUT = /^(?:@(.+) I assigned you )?#\d+: .*\n(\S+)$/;

/** Starts a task's chat: it says which task without the plugin too. */
export const chatMessage = (
  task: Pick<Task, "number" | "title" | "id">,
  channel: string,
) => `#${task.number}: ${task.title}\n${linkTo({ channel, task: task.id })}`;

/** Reads well without the plugin, and to an agent. */
export const assignedMessage = (
  names: readonly string[],
  task: Pick<Task, "number" | "title" | "id">,
  channel: string,
) =>
  `${names.map((name) => `@${name}`).join(" ")} I assigned you ${chatMessage(task, channel)}`;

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
 * chat or tells people they were assigned it; `told` are their names. */
export function messageTask(
  content: string,
): Readonly<{ task: Required<Place>; told: readonly string[] }> | undefined {
  const text = content.trim();
  const about = ABOUT.exec(text);
  const task = taskIn(about?.[2] ?? text.replace(/^<(\S+)>$/, "$1"));
  return task && { task, told: about?.[1]?.split(" @") ?? [] };
}
