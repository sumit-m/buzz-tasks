/** Rows across the lanes, one for each module, priority or label. */
import type { Label, Module } from "./settings.ts";
import { PRIORITIES, type Task, type TaskFields } from "./task.ts";

export const SWIMLANES = ["none", "module", "priority", "label"] as const;
export type Swimlanes = (typeof SWIMLANES)[number];
export type Swimlane = Readonly<{
  /** The module, priority or label it is for; "" for tasks without one. */
  key: string;
  has(task: Task): boolean;
  /** What a task added in it starts with. */
  starts: Partial<TaskFields>;
  /** What a task becomes when dropped in it from `from`. */
  take(task: Task, from: Swimlane): Partial<TaskFields>;
}>;

export function swimlanesOf(
  by: Swimlanes,
  modules: readonly Module[],
  labels: readonly Label[],
): Swimlane[] {
  switch (by) {
    case "none":
      return [];
    case "priority":
      return PRIORITIES.map((priority) => ({
        key: priority,
        has: (task) => task.priority === priority,
        starts: { priority },
        take: () => ({ priority }),
      }));
    // Tasks keep the ids of deleted modules and labels: those are without.
    case "module": {
      const known = new Set(modules.map(({ id }) => id));
      return [
        ...modules.map(({ id }) => ({
          key: id,
          has: (task: Task) => task.module === id,
          starts: { module: id },
          take: () => ({ module: id }),
        })),
        {
          key: "",
          has: ({ module }) => !module || !known.has(module),
          starts: {},
          take: () => ({ module: undefined }),
        },
      ];
    }
    case "label": {
      const known = new Set(labels.map(({ id }) => id));
      return [
        ...labels.map(({ id }) => ({
          key: id,
          has: (task: Task) => task.labels.includes(id),
          starts: { labels: [id] },
          take: (task: Task, from: Swimlane) => ({
            labels: [
              ...task.labels.filter((one) => one !== from.key && one !== id),
              id,
            ],
          }),
        })),
        {
          key: "",
          has: (task) => !task.labels.some((id) => known.has(id)),
          starts: {},
          take: () => ({ labels: [] }),
        },
      ];
    }
  }
}
