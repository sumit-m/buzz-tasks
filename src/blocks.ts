/** What a saved change does to the tasks that wait for others: which it holds
 * up, and which it lets go on. */
import { blockersOf } from "./relations.ts";
import { type Lanes, laneFor } from "./settings.ts";
import { isUnstarted, seconds } from "./start.ts";
import type { Task } from "./task.ts";

/** How a task stopped blocking another. */
export type Ended =
  | "finished"
  | "canceled"
  | "archived"
  | "deleted"
  | "unlinked";
export type Freed = Readonly<{
  task: Task;
  /** The last that blocked it. */
  by: readonly Task[];
  how: Ended;
}>;
export type Held = Readonly<{
  task: Task;
  by: readonly Task[];
  /** Those who had the task before the change. */
  assignees: readonly string[];
}>;
export type Blocks = Readonly<{
  freed: readonly Freed[];
  held: readonly Held[];
}>;

function howEnded(task: Task | undefined, lanes: Lanes): Ended {
  if (!task) return "deleted";
  if (task.archived) return "archived";
  const { type } = laneFor(lanes, task);
  if (type === "done") return "finished";
  return type === "canceled" ? "canceled" : "unlinked";
}

/** Of `tasks`, those that `was` becoming `now` holds up or frees before anyone
 * began them. One that starts later is left to its timer. */
export function blocksOf(
  tasks: readonly Task[],
  lanes: Lanes,
  was: Task | undefined,
  now: Task | undefined,
): Blocks {
  const id = (now ?? was)?.id;
  const others = tasks.filter((task) => task.id !== id);
  const before = was ? [...others, was] : others;
  const after = now ? [...others, now] : others;
  const freed: Freed[] = [];
  const held: Held[] = [];
  for (const task of after) {
    if (!isUnstarted(task, lanes) || (task.start ?? 0) > seconds()) continue;
    const old = before.find((one) => one.id === task.id);
    // Whoever gets a new task is told all about it then.
    if (!old) continue;
    const blockers = blockersOf(old, before, lanes);
    const left = blockersOf(task, after, lanes);
    if (blockers.length && !left.length)
      freed.push({
        task,
        by: blockers,
        how: task.id === id ? "unlinked" : howEnded(now, lanes),
      });
    if (!blockers.length && left.length)
      held.push({ task, by: left, assignees: old.assignees });
  }
  return { freed, held };
}
