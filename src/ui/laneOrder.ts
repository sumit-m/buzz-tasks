/** Lanes dragged into another order, by their headings. */
import { useDraggable } from "@dnd-kit/core";
import * as React from "react";
import type { Lane } from "../settings.ts";
import { type Point, useUnderPointer } from "./drag.ts";
import { UNDO_MS, useChanges, usePage } from "./page.tsx";

export type LiftedLane = Readonly<{
  lane: Lane;
  width: number;
  height: number;
  /** From the lane's left edge to the pointer. */
  grip: number;
}>;

const boxOf = (board: HTMLElement, { id }: Lane) =>
  board
    .querySelector(`[data-lane-id="${CSS.escape(id)}"]`)
    ?.getBoundingClientRect();

/** Where among the others the lane would land. It passes one once its edge is
 * over that one's middle, which holds for lanes of any width. */
function slotOf(
  board: HTMLElement,
  { x }: Point,
  { grip, lane, width }: LiftedLane,
): number | null {
  const own = boxOf(board, lane);
  if (!own) return null;
  const left = x - grip;
  return [...board.querySelectorAll<HTMLElement>("[data-lane-id]")].filter(
    (other) => {
      if (other.dataset.laneId === lane.id) return false;
      const box = other.getBoundingClientRect();
      const middle = box.left + box.width / 2;
      return box.left < own.left ? left >= middle : left + width > middle;
    },
  ).length;
}

/** What a lane's heading needs to be dragged by it. */
export function useLaneGrip(lane: Lane) {
  const { board } = usePage();
  const movable = board.can("changeLanes");
  const { listeners, setNodeRef } = useDraggable({
    id: `lane ${lane.id}`,
    data: { lane },
    disabled: !movable,
  });
  return { listeners, movable, ref: setNodeRef };
}

export function useLaneOrder(
  board: React.RefObject<HTMLElement | null>,
  shown: readonly Lane[],
) {
  const { state, ui } = usePage();
  const { moveLane } = useChanges();
  const [lifted, setLifted] = React.useState<LiftedLane | null>(null);
  /** The order after a drop, until the board has it. */
  const [landed, setLanded] =
    React.useState<Readonly<{ was: string; ids: readonly string[] }>>();
  const slot = useUnderPointer(board, lifted, slotOf);
  const was = shown.map(({ id }) => id).join();
  if (landed && landed.was !== was) setLanded(undefined);
  const resting = landed?.was === was ? landed.ids : shown.map(({ id }) => id);
  const ids =
    lifted && slot !== null
      ? resting
          .filter((id) => id !== lifted.lane.id)
          .toSpliced(slot, 0, lifted.lane.id)
      : resting;

  const lift = (lane: Lane, event: Event) => {
    const root = board.current;
    const box = root && boxOf(root, lane);
    if (!box) return;
    const { clientX } =
      "touches" in event
        ? ((event as TouchEvent).touches[0] as Touch)
        : (event as MouseEvent);
    // With swimlanes, the lane goes on below its heading as far as they show.
    const rows = root.querySelector(".cht-swimlanes")?.getBoundingClientRect();
    const bottom = rows
      ? Math.min(
          rows.bottom,
          root.getBoundingClientRect().top + root.clientHeight,
        )
      : box.bottom;
    setLifted({
      lane,
      width: box.width,
      height: bottom - box.top,
      grip: clientX - box.left,
    });
  };
  const land = async () => {
    setLifted(null);
    if (!lifted || ids.join() === resting.join()) return;
    const { id, name } = lifted.lane;
    const { lanes } = state.lanes;
    const others = lanes.filter((lane) => lane.id !== id);
    const at = ids.indexOf(id);
    // Hidden lanes after the last one shown stay after it.
    const before =
      ids[at + 1] ??
      others[others.findIndex((lane) => lane.id === ids[at - 1]) + 1]?.id;
    const wasBefore = lanes[lanes.findIndex((lane) => lane.id === id) + 1]?.id;
    setLanded({ was, ids });
    if (!(await moveLane(id, before))) return setLanded(undefined);
    ui.toast({
      message: `“${name}” moved for everyone.`,
      duration: UNDO_MS,
      action: { label: "Undo", onClick: () => void moveLane(id, wasBefore) },
    });
  };
  return {
    lifted,
    lift,
    land,
    putBack: () => setLifted(null),
    /** For each part of a lane: its place in the row, and whether it is out. */
    place: ({ id }: Lane) => ({
      style: { order: ids.indexOf(id) },
      "data-lifted": lifted?.lane.id === id || undefined,
    }),
  };
}
