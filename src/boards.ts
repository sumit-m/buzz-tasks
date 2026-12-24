/** One open board a channel, shared by its tab and the cards in chats, and
 * which task each channel's tab shows. */
import { type Board, openBoard } from "./board.ts";
import { portOf, type Session } from "./host.ts";
import type { Place } from "./links.ts";

/** Kept this long after its last use, as chats scroll and tabs switch. */
const LINGER_MS = 30_000;

type Held = {
  board: Board;
  session: Session;
  uses: number;
  closing?: ReturnType<typeof setTimeout>;
};

export function createBoards() {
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
        entry = {
          board: openBoard(portOf(session, channel)),
          session,
          uses: 0,
        };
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
