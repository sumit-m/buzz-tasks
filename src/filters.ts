/** Which tasks show, and where a dropped one goes. */
import { addDays } from "./dates.ts";
import { between } from "./order.ts";
import { type Due, isDue } from "./overview.ts";
import {
  type Kind,
  NEW_TASK,
  type Priority,
  type Task,
  type TaskFields,
} from "./task.ts";

export type Filters = Readonly<{
  /** Public keys; "" stands for nobody. */
  assignees: readonly string[];
  kinds: readonly Kind[];
  priorities: readonly Priority[];
  labels: readonly string[];
  modules: readonly string[];
  dues: readonly Due[];
}>;
export const NO_FILTERS: Filters = {
  assignees: [],
  kinds: [],
  priorities: [],
  labels: [],
  modules: [],
  dues: [],
};
export const isFiltered = (filters: Filters) =>
  Object.values(filters).some((chosen) => chosen.length > 0);

/** What a new task starts with to show under `filters`: its usual value where
 * that will do, or the first one chosen. Nothing makes a new task overdue. */
export function startsUnder(
  filters: Filters,
  viewer: string,
  today: string,
): Partial<TaskFields> {
  const { assignees, dues, kinds, labels, modules, priorities } = filters;
  const one = <T>(chosen: readonly T[], usual: T) =>
    chosen.includes(usual) ? usual : (chosen[0] ?? usual);
  const who = one(assignees, assignees.includes(viewer) ? viewer : "");
  const due = dues.includes("none")
    ? undefined
    : dues.includes("today")
      ? today
      : dues.includes("week")
        ? addDays(today, 7)
        : undefined;
  return {
    kind: one(kinds, NEW_TASK.kind),
    priority: one(priorities, NEW_TASK.priority),
    module: modules[0],
    labels: labels.slice(0, 1),
    assignees: who ? [who] : [],
    due,
  };
}

export const toggled = <T>(values: readonly T[], value: T): T[] =>
  values.includes(value)
    ? values.filter((other) => other !== value)
    : [...values, value];

/** Whether its number, title or notes have every word. */
export function isFound(task: Task, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const text = `#${task.number} ${task.title} ${task.notes}`.toLowerCase();
  return words.every((word) => text.includes(word));
}

/** Within one filter any choice will do; every filter has to agree. What is
 * finished is due no more. */
export function matches(
  task: Task,
  filters: Filters,
  search: string,
  { finished, today }: Readonly<{ finished: boolean; today: string }>,
): boolean {
  const any = <T>(chosen: readonly T[], has: (value: T) => boolean) =>
    !chosen.length || chosen.some(has);
  return (
    isFound(task, search) &&
    any(filters.assignees, (who) =>
      who ? task.assignees.includes(who) : !task.assignees.length,
    ) &&
    any(filters.kinds, (kind) => task.kind === kind) &&
    any(filters.priorities, (priority) => task.priority === priority) &&
    any(filters.labels, (id) => task.labels.includes(id)) &&
    any(filters.modules, (id) => task.module === id) &&
    any(
      filters.dues,
      (due) => (!finished || due === "none") && isDue(task.due, due, today),
    )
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
