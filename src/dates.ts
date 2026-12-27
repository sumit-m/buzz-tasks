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

/** From 0, a Sunday. */
export const weekdayOf = (day: string) => dateOf(day).getDay();
/** Whole days from `from` to `to`. */
export const daysBetween = (from: string, to: string) =>
  Math.round((dateOf(to).getTime() - dateOf(from).getTime()) / 86_400_000);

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
  return dateLabel(day, today);
}
/** Never a word such as "Today", for what is read on other days too. */
export function dateLabel(day: string, today: string): string {
  return dateOf(day).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(isNear(day, today) ? {} : { year: "numeric" }),
  });
}
/** In January, "Dec 30" is the one just gone, and in December "Jan 5" the one
 * to come. */
const isNear = (day: string, today: string) =>
  day.slice(0, 4) === today.slice(0, 4) ||
  (day > addDays(today, -90) && day < addDays(today, 90));

/** As the viewer writes it: `9:00`, `9 AM` or `2:30 PM`. */
export function clockLabel(seconds: number): string {
  const at = new Date(seconds * 1000);
  const { hour12 } = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
  }).resolvedOptions();
  return at.toLocaleTimeString(undefined, {
    hour: "numeric",
    ...(hour12 && !at.getMinutes() ? {} : { minute: "2-digit" }),
  });
}
export const momentLabel = (seconds: number, today: string) =>
  `${dayLabel(dayOf(new Date(seconds * 1000)), today)}, ${clockLabel(seconds)}`;
export const pastMoment = (seconds: number) =>
  `${dateLabel(dayOf(new Date(seconds * 1000)), dayOf(new Date()))}, ${clockLabel(seconds)}`;

/** `day` at `HH:MM` where the viewer is, in seconds. */
export const momentAt = (day: string, clock: string) =>
  Math.floor(new Date(`${day}T${clock}`).getTime() / 1000);
export const clockOf = (seconds: number) => {
  const at = new Date(seconds * 1000);
  return `${pad(at.getHours())}:${pad(at.getMinutes())}`;
};
export const START_CLOCK = "09:00";

export const zoneHere = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
/** What a clock on the wall in `zone` shows, as `2026-12-31T09:00`. */
export const wallAt = (seconds: number, zone: string) =>
  new Date(seconds * 1000)
    .toLocaleString("sv-SE", { timeZone: zone })
    .slice(0, 16)
    .replace(" ", "T");
/** When that clock shows `day` and `clock`, in seconds. */
export function momentIn(day: string, clock: string, zone: string): number {
  const read = (wall: string) => Date.parse(`${wall}Z`) / 1000;
  const wanted = read(`${day}T${clock}`);
  // The second time with the offset of that day, not of the one a zone away.
  return [0, 1].reduce((at) => at + wanted - read(wallAt(at, zone)), wanted);
}
