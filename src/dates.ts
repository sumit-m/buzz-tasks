/** Days as `YYYY-MM-DD` where the viewer is, with no time or zone. */
const pad = (value: number) => String(value).padStart(2, "0");

export const dayOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function dateOf(day: string, days = 0): Date {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return new Date(year, month - 1, date + days);
}
export const addDays = (day: string, days: number) => dayOf(dateOf(day, days));
/** The first of the month that many away. */
export const addMonths = (day: string, months: number) => {
  const date = dateOf(day);
  return dayOf(new Date(date.getFullYear(), date.getMonth() + months, 1));
};

/** The weeks that `day`'s month is in, whole, from a Sunday. */
export function monthDays(day: string): string[] {
  const first = addMonths(day, 0);
  const start = addDays(first, -dateOf(first).getDay());
  const past = addMonths(day, 1);
  const days: string[] = [];
  for (let at = start; at < past || days.length % 7; at = addDays(at, 1))
    days.push(at);
  return days;
}
export const WEEKDAYS = monthDays("2026-02-01")
  .slice(0, 7)
  .map((day) =>
    dateOf(day).toLocaleDateString(undefined, { weekday: "short" }),
  );
export const monthLabel = (day: string) =>
  dateOf(day).toLocaleDateString(undefined, { month: "long", year: "numeric" });
export const longDay = (day: string) =>
  dateOf(day).toLocaleDateString(undefined, { dateStyle: "full" });

export function dayLabel(day: string, today: string): string {
  if (day === today) return "Today";
  if (day === addDays(today, 1)) return "Tomorrow";
  if (day === addDays(today, -1)) return "Yesterday";
  return dateOf(day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
}
