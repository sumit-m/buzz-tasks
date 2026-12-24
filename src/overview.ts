/** A channel's tasks in numbers. Archived tasks count nowhere, and canceled
 * ones neither as open nor as done. */
import { addDays } from "./dates.ts";
import { type Lanes, type LaneType, laneFor } from "./settings.ts";
import type { Task } from "./task.ts";

export const DUES = ["overdue", "today", "week", "none"] as const;
export type Due = (typeof DUES)[number];

/** Whether an unfinished task with that due day is due then; a week is today
 * and the seven days after it. */
export function isDue(day: string | undefined, due: Due, today: string) {
  switch (due) {
    case "overdue":
      return !!day && day < today;
    case "today":
      return day === today;
    case "week":
      return !!day && day >= today && day <= addDays(today, 7);
    case "none":
      return !day;
  }
}

/** What one person, or nobody, has open. */
export type Load = Readonly<{ open: number; doing: number; overdue: number }>;
const NO_LOAD: Load = { open: 0, doing: 0, overdue: 0 };

export type Overview = Readonly<{
  count(type: LaneType): number;
  open: number;
  overdue: number;
  waiting: readonly Task[];
  /** Overdue ones first. */
  dueSoon: readonly Task[];
  /** The latest first. */
  finished: readonly Task[];
  /** By public key, "" for nobody. A task of two counts for both. */
  loads: ReadonlyMap<string, Load>;
  progress(has: (task: Task) => boolean): Progress;
}>;
export type Progress = Readonly<{ done: number; total: number }>;

export function overviewOf(
  tasks: readonly Task[],
  lanes: Lanes,
  today: string,
): Overview {
  const counted = tasks
    .filter(({ archived }) => !archived)
    .map((task) => ({ task, type: laneFor(lanes, task).type }))
    .filter(({ type }) => type !== "canceled");
  const open = counted.filter(({ type }) => type !== "done");
  const loads = new Map<string, Load>();
  for (const { task, type } of open)
    for (const who of task.assignees.length ? task.assignees : [""]) {
      const load = loads.get(who) ?? NO_LOAD;
      loads.set(who, {
        open: load.open + 1,
        doing: load.doing + Number(type === "doing"),
        overdue: load.overdue + Number(isDue(task.due, "overdue", today)),
      });
    }
  const dueIn = (due: Due) =>
    open.map(({ task }) => task).filter((task) => isDue(task.due, due, today));
  const overdue = dueIn("overdue");
  return {
    count: (wanted) => counted.filter(({ type }) => type === wanted).length,
    open: open.length,
    overdue: overdue.length,
    waiting: open.map(({ task }) => task).filter(({ waiting }) => waiting),
    dueSoon: [...overdue, ...dueIn("week")].sort((a, b) =>
      (a.due ?? "").localeCompare(b.due ?? ""),
    ),
    finished: counted
      .filter(({ type }) => type === "done")
      .map(({ task }) => task)
      .sort(
        (a, b) => (b.finishedAt ?? b.updatedAt) - (a.finishedAt ?? a.updatedAt),
      ),
    loads,
    progress: (has) => {
      const mine = counted.filter(({ task }) => has(task));
      return {
        done: mine.filter(({ type }) => type === "done").length,
        total: mine.length,
      };
    },
  };
}
/** Never 100% while something is left. */
export const percentOf = ({ done, total }: Progress) =>
  total ? Math.floor((done * 100) / total) : 0;
