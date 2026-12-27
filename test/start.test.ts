import { expect, test } from "vitest";
import { dayOf, momentAt } from "../src/dates.ts";
import {
  type Deferred,
  startHint,
  startLine,
  startText,
} from "../src/start.ts";
import { NEW_TASK } from "../src/task.ts";

const TODAY = "2026-12-27";
const at = (day: string, clock = "09:00") => momentAt(day, clock);
const isAgent = (pubkey: string) => pubkey.startsWith("bot-");
const who = {
  isAgent,
  name: (pubkey: string) =>
    pubkey === "me" ? undefined : pubkey.replace("bot-", ""),
};
const START = at("2026-12-30");
const task = (over: Partial<Deferred>) =>
  ({
    ...NEW_TASK,
    assignees: ["bot-sonnet"],
    start: START,
    ...over,
  }) as Deferred;
const line = (over: Partial<Deferred>, now = at(TODAY, "12:00")) =>
  startLine(task(over), who, now);
const timer = (by: string, start = START) => ({ by, for: start });

test("a start date says whether its agents have a timer for it", () => {
  const now = at(TODAY, "12:00");
  expect(line({ asked: now - 60 }).text).toBe("Asked sonnet to set a timer");
  expect(line({ asked: now - 600 })).toMatchObject({
    again: true,
    text: "No timer yet.",
  });
  expect(line({ scheduled: [timer("bot-sonnet")] })).toMatchObject({
    look: "set",
    text: "Scheduled",
  });
  // For the date it was before.
  expect(line({ scheduled: [timer("bot-sonnet", START - 86_400)] }).look).toBe(
    "unset",
  );
  const both = ["bot-sonnet", "bot-sol"];
  expect(line({ assignees: both, scheduled: [timer("bot-sonnet")] }).text).toBe(
    "sol has no timer.",
  );
  expect(line({ assignees: both }).text).toBe("No timers yet.");
});

test("once it is time, it says who hasn't started", () => {
  const set = { scheduled: [timer("bot-sonnet")] };
  expect(line(set, START + 60).text).toBe("Scheduled");
  expect(line(set, START + 600)).toMatchObject({
    look: "set",
    text: "sonnet hasn’t started yet",
  });
  expect(line(set, START + 86_400).look).toBe("missed");
  // Asked to start at once, which no timer is for.
  expect(line({ start: at(TODAY, "12:00") })).toMatchObject({
    starting: true,
    text: "Asked sonnet to start now",
  });
});

test("people have no timer, and their start is missed the same way", () => {
  const mine = { assignees: ["me"] };
  expect(line(mine)).toEqual({ look: "plain", text: "Starts in 3 days" });
  expect(line(mine, START + 3600).text).toBe("Starts today");
  expect(line(mine, START + 86_400)).toEqual({
    look: "missed",
    text: "You haven’t started yet",
  });
});

test("the card names the day, its hint who has a timer", () => {
  const name = (pubkey: string) => pubkey.replace("bot-", "");
  const hint = (over: Partial<Deferred>, today = TODAY) =>
    startHint(task(over), isAgent, name, today);
  expect(startText(task({}), dayOf(new Date(START * 1000)))).toBe(
    "Starts today",
  );
  expect(startText(task({}), "2026-12-31")).toBe("Missed start");
  expect(hint({}, "2026-12-31")).toBe("Should have started yesterday");
  expect(
    hint({
      assignees: ["bot-sonnet", "bot-sol"],
      scheduled: [timer("bot-sonnet")],
    }),
  ).toBe("sonnet set a timer for Dec 30, sol hasn’t yet");
});
