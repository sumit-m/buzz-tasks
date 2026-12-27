import { expect, test } from "vitest";
import { momentIn } from "../src/dates.ts";
import {
  againText,
  comingDates,
  firstDate,
  nextDate,
  type Repeat,
  type Rule,
  repeating,
  ruleIn,
  ruleName,
  ruleText,
} from "../src/repeat.ts";

const ZONE = "Europe/Berlin";
const WED = "2026-12-30";
const at = (day: string, clock = "09:00", zone = ZONE) =>
  momentIn(day, clock, zone);
const weekly = (days: readonly number[], every = 1): Rule => ({
  every,
  unit: "week",
  days,
});
const monthly = (day: number | "last", every = 1): Rule => ({
  every,
  unit: "month",
  day,
});
type Rest = Partial<Pick<Repeat, "for" | "skip" | "until">>;
const from = (rule: Rule, over: Rest = {}): Repeat => ({
  ...rule,
  for: WED,
  clock: "09:00",
  zone: ZONE,
  skip: [],
  ...over,
});

test("a rule names its dates, over weeks, months and years", () => {
  const dates = (rule: Rule, day = WED) =>
    comingDates(from(rule, { for: day }), 3);
  expect(dates(weekly([3]))).toEqual([
    "2027-01-06",
    "2027-01-13",
    "2027-01-20",
  ]);
  expect(dates(weekly([1, 5], 2))).toEqual([
    "2027-01-01",
    "2027-01-11",
    "2027-01-15",
  ]);
  expect(dates(monthly(30))).toEqual([
    "2027-01-30",
    "2027-02-28",
    "2027-03-30",
  ]);
  expect(dates(monthly("last", 2), "2026-12-31")).toEqual([
    "2027-02-28",
    "2027-04-30",
    "2027-06-30",
  ]);
  expect(firstDate(weekly([1], 3), WED)).toBe("2027-01-04");
  expect(firstDate(weekly([3], 3), WED)).toBe(WED);
});

test("the next date leaves out those missed, skipped or after the end", () => {
  const every = from(weekly([3]), { skip: ["2027-01-13"] });
  expect(nextDate(every, at(WED))).toBe("2027-01-06");
  // Finished a week late, and the one after is skipped.
  expect(nextDate(every, at("2027-01-06", "10:00"))).toBe("2027-01-20");
  // Started before its day.
  expect(nextDate(every, at("2026-12-28"))).toBe("2027-01-06");
  expect(
    nextDate({ ...every, until: "2027-01-19" }, at("2027-01-07")),
  ).toBeUndefined();
});

test("later ones start at the same time on the wall, also in summer", () => {
  expect(at("2027-01-06")).toBe(Date.parse("2027-01-06T08:00Z") / 1000);
  expect(at("2027-07-07")).toBe(Date.parse("2027-07-07T07:00Z") / 1000);
  expect(at("2027-01-06", "00:30", "Asia/Tokyo")).toBe(
    Date.parse("2027-01-05T15:30Z") / 1000,
  );
});

test("a task's first date is one of the rule's, and its due date goes along", () => {
  const task = { start: at(WED, "14:00"), due: "2026-12-31" };
  const now = at("2026-12-27");
  expect(repeating(weekly([3]), task, now, { zone: ZONE })).toMatchObject({
    start: task.start,
    due: "2026-12-31",
    repeat: { for: WED, clock: "14:00", dueAfter: 1 },
  });
  expect(repeating(weekly([1]), task, now, { zone: ZONE })).toMatchObject({
    start: at("2027-01-04", "14:00"),
    due: "2027-01-05",
  });
  // A start that only the rule gave it doesn't hold back another rule.
  const given = { start: at("2027-01-03"), due: "2027-01-04" };
  expect(
    repeating(weekly([3]), given, now, { chosen: false, zone: ZONE }),
  ).toMatchObject({ start: at(WED), due: "2026-12-31" });
  const skipping = { ...weekly([3], 2), skip: ["2027-01-06", "2027-01-13"] };
  expect(repeating(skipping, task, now, { zone: ZONE }).repeat.skip).toEqual([
    "2027-01-13",
  ]);
  const none = { start: undefined, due: undefined };
  // A Sunday, at nine: today's is over.
  expect(repeating(weekly([0]), none, now, { zone: ZONE }).start).toBe(
    at("2027-01-03"),
  );
  expect(repeating(weekly([0]), none, now - 60, { zone: ZONE }).start).toBe(
    now,
  );
});

test("a rule and what comes after it read as a sentence", () => {
  expect(ruleName(weekly([3]))).toBe("Every Wednesday");
  expect(ruleName(weekly([1, 4], 2))).toBe(
    "Every 2 weeks on Monday and Thursday",
  );
  expect(ruleName(weekly([1, 2, 3, 4, 5]))).toBe("Every weekday");
  expect(ruleName(monthly(22))).toBe("Every month on the 22nd");
  expect(ruleName(monthly("last"))).toBe("Last day of every month");
  expect(ruleText(monthly("last"))).toBe("on the last day of every month");
  const said = (over: Rest) => againText(from(weekly([3]), over), "2026-12-27");
  expect(said({})).toBe("Again on Jan 6, Jan 13, Jan 20…");
  expect(said({ skip: ["2027-01-13"], until: "2027-01-20" })).toBe(
    "Again on Jan 6 and Jan 20, then it ends",
  );
  expect(said({ until: "2027-01-05" })).toBe("This is the last one");
  // Not "Again on Tomorrow".
  expect(againText(from(weekly([3])), "2027-01-05")).toMatch(
    /^Again on Jan 6,/,
  );
});

test("agents give a rule in words", () => {
  const read = (words: string) => ruleIn(words, WED);
  expect(read("every Wednesday")).toEqual(weekly([3]));
  expect(read("every mon, thu")).toEqual(weekly([1, 4]));
  expect(read("every 2 weeks on Fridays")).toEqual(weekly([5], 2));
  expect(read("every weekday")).toEqual(weekly([1, 2, 3, 4, 5]));
  expect(read("daily")).toEqual(weekly([0, 1, 2, 3, 4, 5, 6]));
  expect(read("weekly")).toEqual(weekly([3]));
  expect(read("every month on the 15th")).toEqual(monthly(15));
  expect(read("monthly on 1")).toEqual(monthly(1));
  expect(read("every 3 months on the last day")).toEqual(monthly("last", 3));
  expect(read("monthly")).toEqual(monthly(30));
  expect(read("now and then")).toBeUndefined();
  expect(read("every month on 32")).toBeUndefined();
});
