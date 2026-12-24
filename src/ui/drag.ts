import * as React from "react";

export type Point = Readonly<{ x: number; y: number }>;

/** What `find` makes of the pointer, kept current while something is dragged
 * over the board; null before the pointer moves. */
export function useUnderPointer<Drag extends object, Found>(
  board: React.RefObject<HTMLElement | null>,
  drag: Drag | null,
  find: (board: HTMLElement, pointer: Point, drag: Drag) => Found | null,
  same: (one: Found | null, other: Found | null) => boolean = Object.is,
): Found | null {
  const [found, setFound] = React.useState<Found | null>(null);
  React.useEffect(() => {
    const root = board.current;
    if (!drag || !root) return;
    let pointer: Point | undefined;
    const look = () => {
      if (!pointer) return;
      const next = find(root, pointer, drag);
      setFound((was) => (same(was, next) ? was : next));
    };
    const move = ({ clientX, clientY }: PointerEvent) => {
      pointer = { x: clientX, y: clientY };
      look();
    };
    // Escape ends the drag, and isn't for the task or tab to close by.
    const stay = (event: KeyboardEvent) => {
      if (event.key === "Escape") event.preventDefault();
    };
    window.addEventListener("keydown", stay, true);
    window.addEventListener("pointermove", move, true);
    // Lanes scroll under a still pointer near their edges.
    root.addEventListener("scroll", look, true);
    return () => {
      window.removeEventListener("keydown", stay, true);
      window.removeEventListener("pointermove", move, true);
      root.removeEventListener("scroll", look, true);
      setFound(null);
    };
  }, [board, drag, find, same]);
  return found;
}
