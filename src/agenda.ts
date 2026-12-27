/** Tasks of many channels by how soon they matter, and what of them is the
 * viewer's own. */
import { addDays } from "./dates.ts";
import type { HomeTask } from "./home.ts";
import { isPutOff } from "./start.ts";
import { PRIORITIES } from "./task.ts";

/** The first that fits is a task's group. */
export const GROUPS = [
  "waiting",
  "late",
  "today",
  "week",
  "doing",
  "todo",
  "backlog",
  "done",
] as const;
export type GroupName = (typeof GROUPS)[number];
export const GROUP_NAME: Record<GroupName, string> = {
  waiting: "Waiting for you",
  late: "Late",
  today: "Today",
  week: "Next 7 days",
  doing: "In progress",
  todo: "To do",
  backlog: "Backlog",
  done: "Done today",
};

export function groupOf(
  { lane, task }: HomeTask,
  viewer: string,
  today: string,
): GroupName {
  if (lane === "done" || lane === "canceled") return "done";
  if (task.waiting?.person === viewer) return "waiting";
  if (task.due) {
    if (task.due < today) return "late";
    if (task.due === today) return "today";
    if (task.due <= addDays(today, 7)) return "week";
  }
  return lane;
}

/** Assigned to the viewer or one of their agents, or waiting for them. */
export const isMine = (
  { task }: HomeTask,
  viewer: string,
  isOwnAgent: (pubkey: string) => boolean,
) =>
  task.waiting?.person === viewer ||
  task.assignees.some((pubkey) => pubkey === viewer || isOwnAgent(pubkey));

/** Urgent first, no priority last. */
const byPriority = (a: HomeTask, b: HomeTask) =>
  PRIORITIES.indexOf(a.task.priority) - PRIORITIES.indexOf(b.task.priority);
/** The earliest first, those without a day last. */
const byDue = (a: HomeTask, b: HomeTask) =>
  (a.task.due ?? "~").localeCompare(b.task.due ?? "~");
const byAge = (a: HomeTask, b: HomeTask) => a.task.createdAt - b.task.createdAt;
const lastFinished = (a: HomeTask, b: HomeTask) =>
  (b.task.finishedAt ?? 0) - (a.task.finishedAt ?? 0);

export type Agenda = Readonly<Record<GroupName, readonly HomeTask[]>>;

/** Those put off to a later day come with that day. */
export function agendaOf(
  tasks: readonly HomeTask[],
  viewer: string,
  today: string,
): Agenda {
  const groups = Object.fromEntries(
    GROUPS.map((name) => [name, [] as HomeTask[]]),
  ) as Record<GroupName, HomeTask[]>;
  for (const one of tasks) {
    const group = groupOf(one, viewer, today);
    const unstarted = one.lane === "todo" || one.lane === "backlog";
    if (group === "waiting" || !unstarted || !isPutOff(one.task.start, today))
      groups[group].push(one);
  }
  for (const name of GROUPS)
    groups[name].sort(
      name === "done"
        ? lastFinished
        : (a, b) => byDue(a, b) || byPriority(a, b) || byAge(a, b),
    );
  return groups;
}

export const isLate = ({ lane, task }: HomeTask, today: string) =>
  lane !== "done" && lane !== "canceled" && !!task.due && task.due < today;

/** What can't wait for another day. */
export const pressing = ({ late, today, waiting }: Agenda) => [
  ...waiting,
  ...late,
  ...today,
];

/** Seven days from today, what is late on today's, and what has no day in
 * them. */
export function weekOf(agenda: Agenda, today: string) {
  const open = GROUPS.filter(
    (name) => name !== "done" && name !== "backlog",
  ).flatMap((name) => agenda[name]);
  const last = addDays(today, 6);
  const isIn = ({ task }: HomeTask) => !!task.due && task.due <= last;
  const rest = (name: GroupName) => agenda[name].filter((one) => !isIn(one));
  return {
    days: Array.from({ length: 7 }, (_, at) => {
      const day = addDays(today, at);
      return {
        day,
        tasks: open
          .filter(
            ({ task }) =>
              task.due === day || (!at && isDueBefore(task.due, day)),
          )
          .sort(byDue),
      };
    }),
    waiting: rest("waiting"),
    doing: rest("doing"),
    /** Due on the seventh day after today, too. */
    todo: [...rest("week"), ...rest("todo")],
  };
}
const isDueBefore = (due: string | undefined, day: string) =>
  !!due && due < day;

const NUMBERS = "no one two three four five six seven eight nine ten".split(
  " ",
);
const many = (count: number, one: string, more: string) =>
  `${NUMBERS[count] ?? count} ${count === 1 ? one : more}`;

/** The day in a sentence. `isAgent` tells who asks. */
export function summaryOf(
  agenda: Agenda,
  today: string,
  isAgent: (pubkey: string) => boolean,
): string {
  const { waiting } = agenda;
  const late = pressing(agenda).filter((one) => isLate(one, today)).length;
  const due = pressing(agenda).filter(({ task }) => task.due === today).length;
  const askers = new Set(waiting.map(({ task }) => task.waiting?.by ?? ""));
  const agents = [...askers].every((pubkey) => pubkey && isAgent(pubkey));
  const parts = [
    ...(waiting.length
      ? [
          agents
            ? many(
                askers.size,
                "agent waits for your answer",
                "agents wait for your answer",
              )
            : many(
                waiting.length,
                "task waits for your answer",
                "tasks wait for your answer",
              ),
        ]
      : []),
    ...(late ? [many(late, "task is late", "tasks are late")] : []),
    ...(due ? [many(due, "is due today", "are due today")] : []),
  ];
  const last = parts.pop();
  if (!last)
    return agenda.doing.length || agenda.todo.length || agenda.week.length
      ? "Nothing is late, due today or waiting for you."
      : "You have no tasks right now.";
  // On its own, "one is due today" needs saying what.
  const said =
    !parts.length && due && !late && !waiting.length
      ? many(due, "task is due today", "tasks are due today")
      : last;
  const text = parts.length ? `${parts.join(", ")} and ${said}` : said;
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

/** "since Tuesday" for the past week, then the day itself. */
export function sinceLabel(due: string, today: string): string {
  if (due === addDays(today, -1)) return "since yesterday";
  return due > addDays(today, -7)
    ? `since ${weekday(due)}`
    : `since ${shortDay(due, today)}`;
}
/** "tomorrow", "Monday" for the coming week, then the day itself. */
export function comingLabel(due: string, today: string): string {
  if (due === today) return "today";
  if (due === addDays(today, 1)) return "tomorrow";
  return due < addDays(today, 7) ? weekday(due) : shortDay(due, today);
}
const dateOf = (day: string) => new Date(`${day}T12:00`);
export const weekday = (day: string, length: "long" | "short" = "long") =>
  dateOf(day).toLocaleDateString(undefined, { weekday: length });
export const monthName = (day: string) =>
  dateOf(day).toLocaleDateString(undefined, { month: "long" });
const shortDay = (day: string, today: string) =>
  dateOf(day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
