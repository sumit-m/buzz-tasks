/** Messages in the viewer's name, for a channel's pages and for what its board
 * does by itself. */
import type { Blocks } from "../blocks.ts";
import type { Board } from "../board.ts";
import { type Post, tellAssigned, tellBlocks, tellComplete } from "../chat.ts";
import type { Complete } from "../subtasks.ts";
import type { Task } from "../task.ts";
import type { PageSession } from "./host.ts";

export const postIn =
  ({ messages }: PageSession, channel: string): Post =>
  async (content, to) => {
    const id = to?.root
      ? messages?.reply(channel, to.root, content, to.mentions)
      : messages?.send(channel, content, to?.mentions);
    if (!id) throw new Error("Unable to send the message.");
    return id;
  };

/** `pubkeys` as a message names them. */
async function toldIn(
  { profiles }: PageSession,
  board: Board,
  pubkeys: readonly string[],
) {
  if (pubkeys.length) await profiles.ensure(pubkeys).catch(() => {});
  const { roster } = board.snapshot();
  return pubkeys.map((pubkey) => {
    const profile = profiles.snapshot().get(pubkey);
    return {
      pubkey,
      handle: profile?.name ?? pubkey.slice(0, 8),
      agent: roster.get(pubkey) === "bot" || !!profile?.isAgent,
    };
  });
}

export const announceBlocks = (
  session: PageSession,
  board: Board,
  channel: string,
  blocks: Blocks,
) =>
  tellBlocks(
    board,
    channel,
    blocks,
    session.viewer ?? "",
    (pubkeys) => toldIn(session, board, pubkeys),
    postIn(session, channel),
  );

export const announceComplete = (
  session: PageSession,
  board: Board,
  channel: string,
  complete: Complete,
) =>
  tellComplete(
    board,
    channel,
    complete,
    session.viewer ?? "",
    (pubkeys) => toldIn(session, board, pubkeys),
    postIn(session, channel),
  );

/** Tells everyone but the viewer that the next one of a series is theirs. When
 * that fails, its card says that no agent has a timer. */
export async function announceNext(
  session: PageSession,
  board: Board,
  channel: string,
  task: Task,
): Promise<void> {
  const others = task.assignees.filter((pubkey) => pubkey !== session.viewer);
  if (!others.length) return;
  await tellAssigned(
    board,
    channel,
    task,
    await toldIn(session, board, others),
    postIn(session, channel),
  ).catch(() => {});
}
