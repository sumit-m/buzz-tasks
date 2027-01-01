/** The notice that a finished task went on with a subtask of it. */
import type { Board, Reopened } from "../board.ts";
import { laneFor } from "../settings.ts";
import type { HostUi } from "./host.ts";
import { messageOf, UNDO_MS } from "./page.tsx";

/** Can put both back: a subtask just added is archived. */
export function announceReopened(
  ui: HostUi,
  board: Board,
  { parent, part: { now, was } }: Reopened,
): void {
  const lane = laneFor(board.snapshot().lanes, parent.now).name;
  ui.toast({
    message: `#${parent.now.number} moved back to ${lane}, as #${now.number} isn't finished.`,
    duration: UNDO_MS,
    action: {
      label: "Undo",
      onClick: () =>
        void board
          .takeBack([parent, { was: was ?? { ...now, archived: true }, now }])
          .catch((reason: unknown) =>
            ui.toast({ message: messageOf(reason), tone: "error" }),
          ),
    },
  });
}
