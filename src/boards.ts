/** One open board a channel, shared by its tab and the cards in chats, and
 * which task each channel's tab shows. */
import type { Blocks } from "./blocks.ts";
import { type Board, openBoard, type Reopened } from "./board.ts";
import { portOf } from "./host.ts";
import type { Place } from "./links.ts";
import type { Complete } from "./subtasks.ts";
import type { Task } from "./task.ts";
import type { PageSession as Session } from "./ui/host.ts";

/** Kept this long after its last use, as chats scroll and tabs switch. */
const LINGER_MS = 30_000;

type Held = {
  board: Board;
  session: Session;
  uses: number;
  closing?: ReturnType<typeof setTimeout>;
};

/** Tells people what came of a change that `board` saved. */
type Announce<T> = (
  session: Session,
  board: Board,
  channel: string,
  what: T,
) => void;
/** The next one of a series was added; tasks were held up or freed; a task's
 * subtasks are over; a finished task went on, which only the viewer hears. */
type Announcers = Readonly<{
  next: Announce<Task>;
  blocks: Announce<Blocks>;
  complete: Announce<Complete>;
  reopened(board: Board, what: Reopened): void;
}>;

export function createBoards(announce: Announcers) {
  const held = new Map<string, Held>();
  const drop = (channel: string) => {
    const entry = held.get(channel);
    clearTimeout(entry?.closing);
    entry?.board.close();
    held.delete(channel);
  };
  const opened = new Map<string, string>();
  const listeners = new Set<() => void>();
  return {
    /** Throws where the session can't keep tasks. */
    use(session: Session, channel: string): { board: Board; done(): void } {
      if (held.get(channel)?.session !== session) drop(channel);
      let entry = held.get(channel);
      if (!entry) {
        const board: Board = openBoard(portOf(session, channel), {
          onNext: (task) => announce.next(session, board, channel, task),
          onBlocks: (blocks) =>
            announce.blocks(session, board, channel, blocks),
          onComplete: (complete) =>
            announce.complete(session, board, channel, complete),
          onReopened: (reopened) => announce.reopened(board, reopened),
          tends: true,
        });
        entry = { board, session, uses: 0 };
        held.set(channel, entry);
      }
      const using = entry;
      using.uses++;
      clearTimeout(using.closing);
      return {
        board: using.board,
        done() {
          if (--using.uses || held.get(channel) !== using) return;
          using.closing = setTimeout(() => drop(channel), LINGER_MS);
        },
      };
    },
    close() {
      for (const channel of [...held.keys()]) drop(channel);
      listeners.clear();
    },
    openTask: (channel: string) => opened.get(channel),
    show({ channel, task }: Place) {
      if (task) opened.set(channel, task);
      else opened.delete(channel);
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
export type Boards = ReturnType<typeof createBoards>;
