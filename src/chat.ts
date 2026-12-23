/** A task's chat, the thread below a message that names the task, for the
 * pages and for agents alike. */
import type { Board } from "./board.ts";
import { assignedMessage, chatMessage } from "./links.ts";
import type { Task } from "./task.ts";

/** Posts in the channel, or in the thread below `root`, and gives the
 * message's id. */
export type Post = (
  content: string,
  to?: Readonly<{ root: string; mentions: readonly string[] }>,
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

/** Tells people in the task's chat that it is theirs. An agent answers where
 * it was told, so never in the channel. */
export async function tellAssigned(
  board: Board,
  channel: string,
  task: Task,
  people: readonly Readonly<{ pubkey: string; handle: string }>[],
  post: Post,
): Promise<void> {
  const { thread } = task;
  const root =
    thread && (await board.hasMessage(thread))
      ? thread
      : await newChat(board, channel, task, post);
  await post(
    assignedMessage(
      people.map(({ handle }) => handle),
      task,
      channel,
    ),
    { root, mentions: people.map(({ pubkey }) => pubkey) },
  );
}
