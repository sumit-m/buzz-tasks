/** The parts a task is split into: tasks of their own that name it. One level
 * deep, so a part has no parts. */
import { isUnfinished, type Lanes, laneFor } from "./settings.ts";
import type { Task } from "./task.ts";

export type Families = Readonly<{
  /** What `id` is a subtask of. */
  parentOf(id: string): Task | undefined;
  /** Its subtasks by number, archived ones too. */
  partsOf(id: string): readonly Task[];
}>;

/** A parent that is gone, or is a subtask itself after two changes at once,
 * counts for nothing. */
export function familiesOf(tasks: readonly Task[]): Families {
  const known = new Map(tasks.map((task) => [task.id, task]));
  const named = ({ id, parent }: Task) =>
    parent && parent !== id ? known.get(parent) : undefined;
  const parents = new Map<string, Task>();
  const parts = new Map<string, Task[]>();
  for (const task of tasks) {
    const parent = named(task);
    if (!parent || named(parent)) continue;
    parents.set(task.id, parent);
    parts.set(parent.id, [...(parts.get(parent.id) ?? []), task]);
  }
  for (const some of parts.values())
    some.sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  return {
    parentOf: (id) => parents.get(id),
    partsOf: (id) => parts.get(id) ?? [],
  };
}

export const isOpen = (task: Task, lanes: Lanes) =>
  !task.archived && isUnfinished(laneFor(lanes, task));
export const openParts = (
  id: string,
  families: Families,
  lanes: Lanes,
): readonly Task[] =>
  families.partsOf(id).filter((part) => isOpen(part, lanes));

const inLane = (type: string, lanes: Lanes) => (task: Task) =>
  !task.archived && laneFor(lanes, task).type === type;

export type Progress = Readonly<{ done: number; all: number }>;
/** Without those canceled or archived. */
export function progressOf(parts: readonly Task[], lanes: Lanes): Progress {
  const done = parts.filter(inLane("done", lanes)).length;
  return {
    done,
    all: done + parts.filter((part) => isOpen(part, lanes)).length,
  };
}

/** What is lit beside the open task `id`. */
export const relatedTo = (
  id: string | undefined,
  { parentOf, partsOf }: Families,
): ReadonlySet<string> => {
  const parent = id && parentOf(id);
  return new Set(
    parent ? [parent.id] : id ? partsOf(id).map((part) => part.id) : [],
  );
};

/** Why `task` can't be a subtask of `parent`, if it can't. */
export function notPartOf(
  task: Pick<Task, "id" | "number"> | undefined,
  parent: Task,
  { parentOf, partsOf }: Families,
): string | undefined {
  if (task?.id === parent.id) return "A task can't be its own subtask.";
  const its = parentOf(parent.id);
  if (its)
    return `Task #${parent.number} is a subtask of Task #${its.number}, so it can't have subtasks. Make this one a subtask of Task #${its.number} instead.`;
  if (task && partsOf(task.id).length)
    return `Task #${task.number} has subtasks, so it can't be a subtask itself.`;
  return undefined;
}

/** A task can't be finished before `parts`, its subtasks. */
export class UnfinishedParts extends Error {
  readonly parts: readonly Task[];
  constructor(parts: readonly Task[]) {
    super("This task has unfinished subtasks.");
    this.parts = parts;
  }
}

export const finishes = (was: Task, now: Task, lanes: Lanes) =>
  laneFor(lanes, was).type !== "done" && laneFor(lanes, now).type === "done";

/** All subtasks of `task` are finished or canceled. */
export type Complete = Readonly<{
  task: Task;
  canceled: readonly Task[];
  /** None of them was finished. */
  none: boolean;
}>;

/** What `was` becoming `now` means for the task it is a subtask of: whose
 * subtasks it completed, and which finished one has to go on. */
export function partsChanged(
  tasks: readonly Task[],
  lanes: Lanes,
  was: Task | undefined,
  now: Task | undefined,
): Readonly<{ complete?: Complete; reopens?: Task }> {
  const id = (now ?? was)?.id;
  const others = tasks.filter((task) => task.id !== id);
  const [before, after] = [was, now].map((task) =>
    familiesOf(task ? [...others, task] : others),
  ) as [Families, Families];
  for (const parentId of new Set([was?.parent, now?.parent])) {
    const parent = others.find((task) => task.id === parentId);
    if (!parent) continue;
    const [had, has] = [before, after].map((families) =>
      openParts(parent.id, families, lanes),
    ) as [readonly Task[], readonly Task[]];
    if (
      laneFor(lanes, parent).type === "done" &&
      !parent.archived &&
      has.some((part) => !had.some((old) => old.id === part.id))
    )
      return { reopens: parent };
    if (!isOpen(parent, lanes) || !had.length || has.length) continue;
    const parts = after.partsOf(parent.id);
    const canceled = parts.filter(inLane("canceled", lanes));
    const none = !parts.some(inLane("done", lanes));
    if (!none || canceled.length)
      return { complete: { task: parent, canceled, none } };
  }
  return {};
}
