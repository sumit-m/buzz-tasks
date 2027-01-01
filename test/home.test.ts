import { afterEach, expect, test, vi } from "vitest";
import {
  agendaOf,
  comingLabel,
  GROUPS,
  isMine,
  pressing,
  sinceLabel,
  summaryOf,
  weekOf,
} from "../src/agenda.ts";
import { openBoard, TYPE } from "../src/board.ts";
import { type HomeTask, openHome } from "../src/home.ts";
import { type RelayEvent, revision, tag } from "../src/record.ts";
import type { LaneType } from "../src/settings.ts";
import {
  NEW_TASK,
  type Task,
  type TaskFields,
  taskSnapshot,
} from "../src/task.ts";
import { CHANNEL, fakeRelay } from "./relay.ts";

const TODAY = "2026-12-25";
const one = (
  id: string,
  lane: LaneType,
  fields: Partial<Task> = {},
): HomeTask => ({
  channel: CHANNEL,
  lane,
  task: {
    ...NEW_TASK,
    id,
    number: 1,
    title: id,
    status: "open",
    createdBy: "",
    createdAt: 0,
    updatedAt: 0,
    finishedAt: undefined,
    newer: false,
    head: { id, pubkey: "", kind: 0, created_at: 0, content: "", tags: [] },
    ...fields,
  },
});
const asks = (by: string) => ({ waiting: { by, person: "me", reason: "?" } });

test("each task is in the first group that fits, the soonest first", () => {
  const agenda = agendaOf(
    [
      one("plain", "todo"),
      one("next", "backlog", { due: "2027-01-01" }),
      one("far", "doing", { due: "2027-01-02" }),
      one("asked", "doing", { ...asks("opus"), due: "2026-12-20" }),
      one("older", "todo", { due: "2026-12-22" }),
      one("old", "todo", { due: "2026-12-24", priority: "urgent" }),
      one("now", "todo", { due: TODAY }),
      one("now-high", "todo", { due: TODAY, priority: "high" }),
      one("shelf", "backlog"),
      one("over", "done", { due: "2026-12-01", ...asks("opus") }),
    ],
    "me",
    TODAY,
  );
  expect(GROUPS.map((name) => agenda[name].map(({ task }) => task.id))).toEqual(
    [
      ["asked"],
      ["older", "old"],
      ["now-high", "now"],
      ["next"],
      ["far"],
      ["plain"],
      ["shelf"],
      ["over"],
    ],
  );
  expect(pressing(agenda)).toHaveLength(5);
});

test("mine are those I or my agents have, and those that wait for me", () => {
  const mine = (fields: Partial<Task>) =>
    isMine(one("a", "todo", fields), "me", (pubkey) => pubkey === "sonnet");
  expect(mine({ assignees: ["me"] })).toBe(true);
  expect(mine({ assignees: ["mia", "sonnet"] })).toBe(true);
  expect(mine(asks("mia"))).toBe(true);
  expect(mine({ assignees: ["mia"] })).toBe(false);
  expect(mine({})).toBe(false);
});

test("the day in a sentence", () => {
  const say = (...tasks: HomeTask[]) =>
    summaryOf(agendaOf(tasks, "me", TODAY), TODAY, (who) => who !== "mia");
  const late = one("late", "todo", { due: "2026-12-20" });
  const now = one("now", "todo", { due: TODAY });
  const opus = one("a", "todo", { ...asks("opus"), due: "2026-12-20" });
  const sonnet = one("b", "todo", asks("sonnet"));
  expect(say(opus, sonnet, late, now)).toBe(
    "Two agents wait for your answer, two tasks are late and one is due today.",
  );
  expect(say(sonnet, one("c", "todo", asks("mia")))).toBe(
    "Two tasks wait for your answer.",
  );
  expect(say(now)).toBe("One task is due today.");
  expect(say(late)).toBe("One task is late.");
  expect(say(one("x", "todo"))).toBe(
    "Nothing is late, due today or waiting for you.",
  );
  expect(say()).toBe("You have no tasks right now.");
  expect(sinceLabel("2026-12-24", TODAY)).toBe("since yesterday");
  expect(sinceLabel("2026-12-22", TODAY)).toBe("since Tuesday");
  expect(comingLabel("2026-12-26", TODAY)).toBe("tomorrow");
  expect(comingLabel("2026-12-30", TODAY)).toBe("Wednesday");
});

test("the week has what is late on its first day", () => {
  const { days, doing, todo, waiting } = weekOf(
    agendaOf(
      [
        one("late", "doing", { due: "2026-12-20" }),
        one("now", "todo", { due: TODAY }),
        one("last", "todo", { due: "2026-12-31" }),
        one("after", "todo", { due: "2027-01-01" }),
        one("asked", "todo", { ...asks("opus"), due: "2026-12-28" }),
        one("asked, no day", "todo", asks("opus")),
        one("no day", "doing"),
        one("shelf", "backlog"),
      ],
      "me",
      TODAY,
    ),
    TODAY,
  );
  const ids = (tasks: readonly HomeTask[]) => tasks.map(({ task }) => task.id);
  expect(days.map(({ tasks }) => ids(tasks))).toEqual([
    ["late", "now"],
    [],
    [],
    ["asked"],
    [],
    [],
    ["last"],
  ]);
  expect([waiting, doing, todo].map(ids)).toEqual([
    ["asked, no day"],
    ["no day"],
    ["after"],
  ]);
});

/** Two channels: one with the board tests' relay behind it, one of others. */
const AWAY = "0c4d7a52-5f0e-4a43-8a67-0f5a3d1b9c11";
const NOW = 5_000;
afterEach(() => vi.useRealTimers());
async function setUp() {
  const relay = fakeRelay("me");
  relay.setRole("opus", "bot");
  const port = relay.port("me");
  let channels = [CHANNEL];
  const listeners = new Set<() => void>();
  const task = (
    id: string,
    fields: Partial<TaskFields> & { finishedAt?: number; status?: string },
  ): RelayEvent => {
    const next = revision(
      { channel: AWAY, type: TYPE.task, id },
      undefined,
      taskSnapshot(
        {
          ...NEW_TASK,
          title: id,
          number: 1,
          lane: "todo",
          status: "open",
          createdBy: "mia",
          createdAt: 1,
          finishedAt: undefined,
          ...fields,
        } as never,
        1,
      ),
    );
    return { ...next, id: `away-${id}`, pubkey: "mia", created_at: 1 };
  };
  const away = [
    task("given", { assignees: ["me"] }),
    task("theirs", { assignees: ["mia"] }),
  ];
  const wants = (event: RelayEvent, filter: Record<string, unknown>) =>
    Object.entries(filter).every(
      ([name, values]) =>
        !name.startsWith("#") ||
        event.tags.some(
          ([key, value]) =>
            key === name.slice(1) && (values as string[]).includes(value ?? ""),
        ),
    );
  const board = openBoard(port, { now: () => NOW });
  const home = openHome(
    {
      viewer: "me",
      relay: port.relay,
      channels: () => channels,
      onChannels(listener) {
        listeners.add(listener);
        return () => void listeners.delete(listener);
      },
      onChange: () => () => {},
      live: (filter) => port.live(filter),
      async read(filter, signal) {
        if ((filter.kinds as number[]).includes(39002))
          return [
            ...(await port.read({ ...filter, limit: 2 }, signal)).map(
              (event) => ({ ...event, tags: [["d", CHANNEL], ...event.tags] }),
            ),
            {
              id: "about",
              pubkey: port.relay,
              kind: 39000,
              created_at: 1,
              content: "",
              tags: [
                ["d", AWAY],
                ["name", "bakery"],
                ["t", "stream"],
              ],
            },
          ];
        return [
          ...(await port.read(filter, signal)),
          ...away.filter((event) => wants(event, filter)),
        ];
      },
      board: () => ({ board, done: () => {} }),
    },
    () => NOW - 100,
  );
  const titles = () =>
    home
      .snapshot()
      .tasks.map(({ lane, task: { title } }) => `${title}:${lane}`)
      .sort();
  return {
    board,
    home,
    titles,
    leave() {
      channels = [];
      for (const listener of listeners) listener();
    },
  };
}
const settled = (check: () => void) => vi.waitFor(check, { timeout: 3_000 });

test("shows every channel's unfinished tasks, and mine from elsewhere", async () => {
  const { board, home, leave, titles } = await setUp();
  await settled(() => expect(board.snapshot().status).toBe("ready"));
  await home.add(CHANNEL, { title: "Bread" });
  expect(titles()).toContain("Bread:todo");
  await settled(() => expect(titles()).toEqual(["Bread:todo", "given:todo"]));
  const { channels, tasks } = home.snapshot();
  expect(channels.get(AWAY)).toMatchObject({ name: "bakery", joined: false });
  expect(channels.get(AWAY)?.can("editTasks")).toBe(false);
  expect(channels.get(CHANNEL)?.can("editTasks")).toBe(true);
  expect(channels.get(CHANNEL)?.isAgent("opus")).toBe(true);
  expect(channels.get(CHANNEL)?.isAgent("me")).toBe(false);

  // Finished: at once in today's, and still when it has left the live set.
  const bread = tasks.find(({ task }) => task.title === "Bread") as HomeTask;
  const saving = home.edit(bread, () => ({ lane: "done" }));
  expect(titles()).toEqual(["Bread:done", "given:todo"]);
  await saving;
  await settled(() => expect(titles()).toEqual(["Bread:done", "given:todo"]));
  const finished = home
    .snapshot()
    .tasks.find(({ task }) => task.title === "Bread") as HomeTask;
  await home.edit(finished, () => ({ lane: "todo" }));
  await settled(() => expect(titles()).toEqual(["Bread:todo", "given:todo"]));

  leave();
  await settled(() => expect(titles()).toEqual(["given:todo"]));
  home.close();
  board.close();
});

test("knows what a subtask is part of, and how many are done", async () => {
  const { board, home } = await setUp();
  await settled(() => expect(board.snapshot().status).toBe("ready"));
  const main = await board.addTask({ title: "Launch" });
  const texts = await board.addTask({ title: "Texts", parent: main.id });
  await board.addTask({ title: "Icons", parent: main.id });
  // Long before today, so that it isn't listed.
  await board.editTask(texts, { lane: "done" });
  await settled(() =>
    expect(home.snapshot().progress.get(main.id)).toEqual({ done: 1, all: 2 }),
  );
  const icons = home
    .snapshot()
    .tasks.find(({ task }) => task.title === "Icons");
  expect(home.snapshot().parents.get(icons?.task.id ?? "")?.title).toBe(
    "Launch",
  );
  home.close();
  board.close();
});

test("a refused change is taken back", async () => {
  const { board, home, titles } = await setUp();
  await settled(() => expect(board.snapshot().status).toBe("ready"));
  await settled(() => expect(home.snapshot().status).toBe("ready"));
  const given = home.snapshot().tasks[0] as HomeTask;
  const saving = home.edit(given, () => ({ lane: "done" }));
  expect(titles()).toEqual(["given:done"]);
  await expect(saving).rejects.toThrow();
  expect(titles()).toEqual(["given:todo"]);
  expect(tag(given.task.head, "h")).toBe(AWAY);
  home.close();
  board.close();
});
