/** Messages in the viewer's name, for a channel's pages and for what its board
 * does by itself. */
import type { Board } from "../board.ts";
import { type Post, tellAssigned } from "../chat.ts";
import type { Task } from "../task.ts";
import type { PageSession } from "./host.ts";

export const postIn =
  ({ messages }: PageSession, channel: string): Post =>
  async (content, to) => {
    const id = to?.root
      ? messages?.reply(channel, to.root, content, to.mentions)
      : messages?.send(channel, content, to?.mentions);
    if (!id) throw new Error("The message couldn't be sent.");
    return id;
  };

/** Tells everyone but the viewer that the next one of a series is theirs. When
 * that fails, its card says that no agent has a timer. */
export async function announceNext(
  session: PageSession,
  board: Board,
  channel: string,
  task: Task,
): Promise<void> {
  const { profiles, viewer } = session;
  const others = task.assignees.filter((pubkey) => pubkey !== viewer);
  if (!others.length) return;
  await profiles.ensure(others).catch(() => {});
  const { roster } = board.snapshot();
  const people = others.map((pubkey) => {
    const profile = profiles.snapshot().get(pubkey);
    return {
      pubkey,
      handle: profile?.name ?? pubkey.slice(0, 8),
      agent: roster.get(pubkey) === "bot" || !!profile?.isAgent,
    };
  });
  await tellAssigned(
    board,
    channel,
    task,
    people,
    postIn(session, channel),
  ).catch(() => {});
}
