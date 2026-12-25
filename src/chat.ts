/** A task's chat, the thread below a message that names the task, for the
 * pages and for agents alike. */
import type { Board } from "./board.ts";
import {
  assignedMessage,
  chatMessage,
  waitedMessage,
  waitingMessage,
} from "./links.ts";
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
    throw new Error("The message couldn't be sent.");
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

type Told = Readonly<{ pubkey: string; handle: string }>;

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

/** Tells people that the task is theirs. */
export const tellAssigned = (
  board: Board,
  channel: string,
  task: Task,
  people: readonly Told[],
  post: Post,
) =>
  tell(
    board,
    channel,
    task,
    people,
    assignedMessage(
      people.map(({ handle }) => handle),
      task,
      channel,
    ),
    post,
  );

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
