/** Which tasks show, and where a dropped one goes. */
import { between } from "./order.ts";
import type { Kind, Priority, Task } from "./task.ts";

export type Filters = Readonly<{
  /** Public keys; "" stands for nobody. */
  assignees: readonly string[];
  kinds: readonly Kind[];
  priorities: readonly Priority[];
  labels: readonly string[];
  modules: readonly string[];
}>;
export const NO_FILTERS: Filters = {
  assignees: [],
  kinds: [],
  priorities: [],
  labels: [],
  modules: [],
};
export const isFiltered = (filters: Filters) =>
  Object.values(filters).some((chosen) => chosen.length > 0);

export const toggled = <T>(values: readonly T[], value: T): T[] =>
  values.includes(value)
    ? values.filter((other) => other !== value)
    : [...values, value];

/** Within one filter any choice will do; every filter has to agree. */
export function matches(task: Task, filters: Filters, search: string): boolean {
  const any = <T>(chosen: readonly T[], has: (value: T) => boolean) =>
    !chosen.length || chosen.some(has);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const text = `#${task.number} ${task.title} ${task.notes}`.toLowerCase();
  return (
    words.every((word) => text.includes(word)) &&
    any(filters.assignees, (who) =>
      who ? task.assignees.includes(who) : !task.assignees.length,
    ) &&
    any(filters.kinds, (kind) => task.kind === kind) &&
    any(filters.priorities, (priority) => task.priority === priority) &&
    any(filters.labels, (id) => task.labels.includes(id)) &&
    any(filters.modules, (id) => task.module === id)
  );
}

/** The order for a task dropped at `slot` among the `shown` tasks of a lane,
 * next to the one it was dropped on whatever filters hide from `all`. Both
 * without the dropped task. */
export function orderAt(
  slot: number,
  shown: readonly Task[],
  all: readonly Task[],
): string {
  const next = shown[slot];
  if (next) return between(all[all.indexOf(next) - 1]?.order, next.order);
  const last = shown.at(-1) ?? all.at(-1);
  return between(last?.order, last && all[all.indexOf(last) + 1]?.order);
}
