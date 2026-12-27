import { afterEach, expect, test, vi } from "vitest";
import { type Board, type BoardOptions, openBoard } from "../src/board.ts";
import { momentIn } from "../src/dates.ts";
import { repeating } from "../src/repeat.ts";
import { laneFor } from "../src/settings.ts";
import type { Task, TaskFields } from "../src/task.ts";
import { fakeRelay } from "./relay.ts";

const ZONE = "Europe/Berlin";
const at = (day: string, clock = "09:00") => momentIn(day, clock, ZONE);
const open: Board[] = [];
afterEach(() => {
  for (const board of open.splice(0)) board.close();
  vi.restoreAllMocks();
});

/** A report every Wednesday, the first on 30 December. */
async function series(over: Partial<TaskFields> = {}, until?: string) {
  const relay = fakeRelay();
  for (const who of ["mia", "max"]) relay.setRole(who, "member");
  relay.setRole("bot", "bot");
  relay.clock = at("2026-12-27");
  const added: Task[] = [];
  const as = async (who: string, options: BoardOptions = {}) => {
    const board = openBoard(relay.port(who), {
      now: () => relay.clock,
      onNext: (task) => added.push(task),
      ...options,
    });
    open.push(board);
    await vi.waitFor(() => expect(board.snapshot().status).toBe("ready"));
    return board;
  };
  const mia = await as("mia");
  const dates = { start: at("2026-12-30"), due: "2026-12-31" };
  const first = await mia.addTask({
    title: "Report",
    assignees: ["bot"],
    ...over,
    ...repeating(
      { every: 1, unit: "week", days: [3], ...(until && { until }) },
      dates,
      relay.clock,
      { zone: ZONE },
    ),
  });
  relay.clock = dates.start;
  return { relay, as, mia, first, added };
}
const lane = (board: Board, name: string) =>
  board.snapshot().lanes.lanes.find((one) => one.name === name)?.id;
const move = (board: Board, task: Task, to: string) =>
  board.editTask(task, { lane: lane(board, to) });
const now = (board: Board, number: number) =>
  board.snapshot().tasks.find((task) => task.number === number) as Task;
const shown = async (board: Board, number: number) => {
  await vi.waitFor(() => expect(now(board, number)).toBeTruthy());
  return now(board, number);
};

test("starting one adds the next, a fresh copy on the next date", async () => {
  const { first, mia, added } = await series({
    notes: "- [x] Sales\n- [ ] Visitors",
    doneWhen: "Posted in the chat",
    priority: "high",
    evidence: "none yet",
  });
  await mia.addTask({ title: "Below it" });
  await mia.editTask(first, { scheduled: [{ by: "bot", for: 1 }] });
  await move(mia, now(mia, 1), "In progress");
  const next = await shown(mia, 3);
  expect(next).toMatchObject({
    title: "Report",
    notes: "- [ ] Sales\n- [ ] Visitors",
    doneWhen: "Posted in the chat",
    priority: "high",
    evidence: "",
    assignees: ["bot"],
    start: at("2027-01-06"),
    due: "2027-01-07",
    scheduled: [],
    previous: first.id,
    repeat: { for: "2027-01-06" },
  });
  expect(laneFor(mia.snapshot().lanes, next).name).toBe("To do");
  const inTodo = ({ lane }: Task) => lane === next.lane;
  expect(mia.snapshot().tasks.filter(inTodo)[0]).toBe(next);
  expect(added.map(({ number }) => number)).toEqual([3]);
  // The first one going on, or back and forth, adds no more.
  await move(mia, now(mia, 1), "To do");
  await move(mia, now(mia, 1), "Done");
  expect(mia.snapshot().tasks).toHaveLength(3);
});

test("canceling skips one, putting it away or its last date ends it", async () => {
  const skipped = await series();
  await move(skipped.mia, skipped.first, "Canceled");
  expect((await shown(skipped.mia, 2)).repeat?.for).toBe("2027-01-06");

  const away = await series();
  await away.mia.editTask(away.first, { archived: true });
  await away.mia.editTask(now(away.mia, 1), { notes: "Kept" });
  expect(away.added).toEqual([]);

  const last = await series({}, "2027-01-05");
  await move(last.mia, last.first, "Done");
  expect(last.added).toEqual([]);
});

test("two who start it at once add one between them", async () => {
  const { as, first, mia, added } = await series();
  const max = await as("max");
  await Promise.all([
    move(mia, first, "In progress"),
    move(max, now(max, 1), "Review").catch(() => {}),
  ]);
  await shown(max, 2);
  expect(max.snapshot().tasks).toHaveLength(2);
  expect(added).toHaveLength(1);
});

test("someone else's task with its number doesn't stop it", async () => {
  const { as, first, mia, relay, added } = await series();
  const max = await as("max");
  relay.beforeSave = () => max.addTask({ title: "Quicker" });
  await move(mia, first, "In progress");
  expect(added.map(({ number }) => number)).toEqual([3]);
  await vi.waitFor(() => expect(now(mia, 1).next?.number).toBe(3));
});

test("a change is for one task, or for all later ones too", async () => {
  const { first, mia } = await series({ notes: "Sales" });
  await mia.editTask(first, { title: "Report, with the year", notes: "Year" });
  await mia.editTask(now(mia, 1), { assignees: ["bot", "max"] }, true);
  await mia.editTask(now(mia, 1), { notes: "Sales and visitors" }, true);
  await mia.editTask(now(mia, 1), { start: at("2026-12-30", "15:00") });
  await move(mia, now(mia, 1), "In progress");
  expect(await shown(mia, 2)).toMatchObject({
    title: "Report",
    notes: "Sales and visitors",
    assignees: ["bot", "max"],
    start: at("2027-01-06"),
  });
  // The day stays the rule's, the time and the days until it's due go along.
  await mia.editTask(
    now(mia, 2),
    { start: at("2027-01-07", "14:00"), due: "2027-01-09" },
    true,
  );
  await move(mia, now(mia, 2), "In progress");
  expect(await shown(mia, 3)).toMatchObject({
    start: at("2027-01-13", "14:00"),
    due: "2027-01-15",
  });
});

test("one that was never added is added by a board that is open", async () => {
  vi.spyOn(Math, "random").mockReturnValue(0);
  const { as, first, mia, relay, added } = await series();
  // Buzz closes between the two saves.
  relay.beforeSave = async () => {
    relay.beforeSave = async () => {
      throw new Error("Closed");
    };
  };
  await move(mia, first, "In progress");
  expect(now(mia, 1).next?.number).toBe(2);
  expect(added).toEqual([]);
  relay.clock += 120;
  const [max] = await Promise.all([
    as("max", { tends: true }),
    as("olive", { tends: true }),
  ]);
  await shown(max, 2);
  expect(added).toHaveLength(1);
  // A deleted one ends the series: nobody puts it back.
  const owner = await as("olive");
  await owner.deleteTask(now(owner, 2).id);
  const later = await as("max", { tends: true });
  await new Promise((done) => setTimeout(done, 50));
  expect(later.snapshot().tasks).toHaveLength(1);
});
