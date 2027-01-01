/** A task's chat, the thread below a message that names the task, for the
 * pages and for agents alike. */

import type { Blocks } from "./blocks.ts";
import type { Board } from "./board.ts";
import {
  againMessage,
  assignedMessage,
  blockedBy,
  chatMessage,
  completeMessage,
  freedMessage,
  heldMessage,
  startMessage,
  startsLater,
  waitedMessage,
  waitingMessage,
} from "./links.ts";
import { blockersOf } from "./relations.ts";
import { isUnstarted, seconds, withoutTimer } from "./start.ts";
import type { Complete } from "./subtasks.ts";
import type { Task, Waiting } from "./task.ts";

/** Posts in the channel, or in the thread below `root`, and gives the
 * message's id. */
export type Post = (
  content: string,
  to?: Readonly<{ root?: string; mentions: readonly string[] }>,
) => Promise<string>;

/** Posts the task in the channel and makes the thread below it its chat,
 * unless someone started one meanwhile. */
export async function newChat(
  board: Board,
  channel: string,
  task: Task,
  post: Post,
): Promise<string> {
  const thread = await post(chatMessage(task, channel));
  if (!(await board.messageArrives(thread)))
    throw new Error("Unable to send the message.");
  if (board.can("editTasks")) await board.editTask(task, { thread });
  return thread;
}

/** The task's chat, started when it has none, or one that was deleted. */
export async function chatOf(
  board: Board,
  channel: string,
  task: Task,
  post: Post,
): Promise<string> {
  const { thread } = task;
  return thread && (await board.hasMessage(thread))
    ? thread
    : newChat(board, channel, task, post);
}

type Told = Readonly<{ pubkey: string; handle: string; agent: boolean }>;

/** Tells people something in the task's chat, and gives the message's id. An
 * agent answers where it was told, so never in the channel, unless that is a
 * Solo chat. */
export async function tell(
  board: Board,
  channel: string,
  task: Task,
  people: readonly Told[],
  message: string,
  post: Post,
): Promise<string> {
  const mentions = people.map(({ pubkey }) => pubkey);
  return board.snapshot().solo
    ? post(message, { mentions })
    : post(message, {
        root: await chatOf(board, channel, task, post),
        mentions,
      });
}

const handles = (people: readonly Told[]) => people.map(({ handle }) => handle);

const blockersNow = (board: Board, task: Task) => {
  const { lanes, tasks } = board.snapshot();
  return isUnstarted(task, lanes) ? blockersOf(task, tasks, lanes) : [];
};

/** Tells people that the task is theirs, and agents when to start on it. */
export async function tellAssigned(
  board: Board,
  channel: string,
  task: Task,
  people: readonly Told[],
  post: Post,
): Promise<void> {
  const { start = 0 } = task;
  const later = start > seconds() && isUnstarted(task, board.snapshot().lanes);
  const blockers = blockersNow(board, task);
  const waits =
    later || blockers.length ? people.filter(({ agent }) => agent) : [];
  const rest = people.filter((one) => !waits.includes(one));
  // Started once for both messages, or each could start its own.
  const chatting =
    waits.length && rest.length && !board.snapshot().solo
      ? { ...task, thread: await chatOf(board, channel, task, post) }
      : task;
  for (const [some, more] of [
    [rest, ""],
    // Its timer has the agent read the task again, blocked or not by then.
    [
      waits,
      `\n\n${later ? startsLater(start) : `Don't start yet: ${blockedBy(blockers)}`}`,
    ],
  ] as const)
    if (some.length)
      await tell(
        board,
        channel,
        chatting,
        some,
        `${assignedMessage(handles(some), task, channel)}${more}`,
        post,
      );
}

/** Agents that a new start date concerns: those that had the task before and
 * haven't begun it. */
export const startConcerns = (
  board: Board,
  before: Pick<Task, "assignees" | "start">,
  after: Task,
  isAgent: (pubkey: string) => boolean,
) =>
  before.start !== after.start && isUnstarted(after, board.snapshot().lanes)
    ? after.assignees.filter(
        (pubkey) => isAgent(pubkey) && before.assignees.includes(pubkey),
      )
    : [];

export const tellStart = (
  board: Board,
  channel: string,
  task: Task,
  before: Pick<Task, "start">,
  agents: readonly Told[],
  post: Post,
) =>
  tell(
    board,
    channel,
    task,
    agents,
    startMessage(
      handles(agents),
      task,
      before.start,
      seconds(),
      channel,
      blockersNow(board, task),
    ),
    post,
  );

/** Tells whom `viewer`'s change concerns that they can start a task now, or no
 * longer; people see the latter on its card. */
export async function tellBlocks(
  board: Board,
  channel: string,
  { freed, held }: Blocks,
  viewer: string,
  known: (pubkeys: readonly string[]) => Promise<readonly Told[]>,
  post: Post,
): Promise<readonly Told[]> {
  const { roster } = board.snapshot();
  const others = (pubkeys: readonly string[]) =>
    known(pubkeys.filter((who) => who !== viewer && roster.has(who)));
  const told: Told[] = [];
  const say = async (task: Task, people: readonly Told[], message: string) => {
    if (!people.length) return;
    await tell(board, channel, task, people, message, post);
    told.push(...people);
  };
  for (const one of freed) {
    const people = await others(one.task.assignees);
    await say(one.task, people, freedMessage(handles(people), one, channel));
  }
  for (const one of held) {
    const agents = (await others(one.assignees)).filter(
      ({ agent, pubkey }) => agent && one.task.assignees.includes(pubkey),
    );
    await say(one.task, agents, heldMessage(handles(agents), one, channel));
  }
  return told;
}

/** Tells whoever has the task that its subtasks are over, but not `viewer`,
 * who ended the last one. */
export async function tellComplete(
  board: Board,
  channel: string,
  complete: Complete,
  viewer: string,
  known: (pubkeys: readonly string[]) => Promise<readonly Told[]>,
  post: Post,
): Promise<readonly Told[]> {
  const { roster } = board.snapshot();
  const people = await known(
    complete.task.assignees.filter((who) => who !== viewer && roster.has(who)),
  );
  if (people.length)
    await tell(
      board,
      channel,
      complete.task,
      people,
      completeMessage(handles(people), complete, channel),
      post,
    );
  return people;
}

/** Asks those agents again that have no timer yet. */
export async function askAgain(
  board: Board,
  channel: string,
  task: Task,
  people: readonly Told[],
  post: Post,
): Promise<void> {
  const { start } = task;
  const missing = withoutTimer(task, (pubkey) =>
    people.some((one) => one.agent && one.pubkey === pubkey),
  );
  const asked = people.filter(({ pubkey }) => missing.includes(pubkey));
  if (start === undefined || !asked.length) return;
  await tell(
    board,
    channel,
    task,
    asked,
    againMessage(handles(asked), { ...task, start }, channel),
    post,
  );
}

/** Whom a change to what a task waits for concerns, other than `viewer` who
 * made it: the one it waits for now, or, once that is over, whoever asked. */
export function concerned(
  before: Waiting | undefined,
  after: Waiting | undefined,
  viewer: string,
): string | undefined {
  const who = after ? after.person : before?.by;
  const known =
    !!after &&
    after.person === before?.person &&
    after.reason === before?.reason;
  return who && who !== viewer && !known ? who : undefined;
}

export function tellWaiting(
  board: Board,
  channel: string,
  task: Task,
  before: Waiting | undefined,
  who: Told,
  post: Post,
): Promise<string> {
  const { waiting } = task;
  const message = waiting
    ? waitingMessage(who.handle, waiting.reason, task, channel)
    : waitedMessage(who.handle, before?.reason ?? "", task, channel);
  return tell(board, channel, task, [who], message, post);
}
