import { describe, expect, test } from "vitest";
import { addDays, dayLabel, monthDays } from "../src/dates.ts";
import { matches, NO_FILTERS, orderAt } from "../src/filters.ts";
import { changesOf, type Names } from "../src/history.ts";
import { assignedMessage, linkTo, messageTask, placeIn } from "../src/links.ts";
import {
  blockedTasks,
  refOf,
  relationsOf,
  unlinked,
} from "../src/relations.ts";
import { COLORS, DEFAULT_LANES } from "../src/settings.ts";
import { type Swimlane, swimlanesOf } from "../src/swimlanes.ts";
import { NEW_TASK, type Task } from "../src/task.ts";

const task = (fields: Partial<Task>): Task => ({
  ...NEW_TASK,
  id: "4fbcb1d2-54a5-4f8b-9bd1-0f4a8d6f2f10",
  number: 12,
  title: "Login times out",
  status: "open",
  createdBy: "",
  createdAt: 0,
  updatedAt: 0,
  finishedAt: undefined,
  newer: false,
  head: { id: "", pubkey: "", kind: 0, created_at: 0, content: "", tags: [] },
  ...fields,
});
const CHANNEL = "9b353519-f4fe-4757-aef4-bec6cc0ae54c";

describe("filters", () => {
  const mine = task({ assignees: ["me"], kind: "bug", notes: "Slow network" });
  const open = task({ number: 7, title: "Release notes" });
  const show = (filters: object, search = "") =>
    [mine, open].filter((one) =>
      matches(one, { ...NO_FILTERS, ...filters }, search),
    );
  test("by who has it, nobody included", () => {
    expect(show({ assignees: ["me"] })).toEqual([mine]);
    expect(show({ assignees: [""] })).toEqual([open]);
    expect(show({ assignees: ["", "me"] })).toEqual([mine, open]);
    expect(show({ assignees: ["me"], kinds: ["task"] })).toEqual([]);
  });
  test("a search finds numbers, titles and notes", () => {
    expect(show({}, "#7")).toEqual([open]);
    expect(show({}, "network login")).toEqual([mine]);
  });
});

test("a task dropped among filtered ones lands next to the one it's dropped on", () => {
  const all = ["b", "d", "f", "h"].map((order) => task({ order }));
  const [b, d, f, h] = all as [Task, Task, Task, Task];
  const lands = (slot: number, shown: Task[]) => {
    const order = orderAt(slot, shown, all);
    return [...all.map((one) => one.order), order].sort().indexOf(order);
  };
  expect(lands(0, [b, d, f, h])).toBe(0);
  expect(lands(1, [b, f])).toBe(2);
  expect(lands(2, [b, d])).toBe(2);
  expect(lands(4, [b, d, f, h])).toBe(4);
  expect(lands(0, [])).toBe(4);
});

test("a due day reads as people say it", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(monthDays("2026-12-23")).toHaveLength(35);
  expect(monthDays("2026-12-23")[0]).toBe("2026-11-29");
  expect(dayLabel("2027-01-01", "2026-12-31")).toBe("Tomorrow");
  expect(dayLabel("2026-12-30", "2026-12-31")).toBe("Yesterday");
});

describe("links", () => {
  const { id } = task({});
  const link = linkTo({ channel: CHANNEL, task: id });
  test("name a channel and a task, and only this plugin's", () => {
    expect(placeIn(link)).toEqual({ channel: CHANNEL, task: id });
    expect(placeIn(linkTo({ channel: CHANNEL }))).toEqual({ channel: CHANNEL });
    expect(placeIn(link.replace("sumit-m", "someone"))).toBeUndefined();
    expect(placeIn(link.replace(CHANNEL, "x"))).toBeUndefined();
    expect(placeIn("https://example.org")).toBeUndefined();
  });
  test("a message is a card when it's only a link, or tells of an assignment", () => {
    const place = { channel: CHANNEL, task: id };
    expect(messageTask(link)).toEqual({ task: place, assigned: false });
    const told = assignedMessage(["Ana Lee", "opus"], task({}), CHANNEL);
    expect(told).toContain(
      "@Ana Lee @opus I assigned you #12: Login times out",
    );
    expect(messageTask(told)).toEqual({ task: place, assigned: true });
    expect(messageTask(`Look at ${link} please`)).toBeUndefined();
    expect(messageTask("@opus I assigned you #12: x\nhello")).toBeUndefined();
  });
});

describe("links", () => {
  const first = task({ id: "a", links: [{ kind: "blocks", task: "b" }] });
  const second = task({ id: "b", links: [{ kind: "relates", task: "c" }] });
  const done = task({
    id: "c",
    lane: "done",
    status: "done",
    links: [{ kind: "blocks", task: "a" }],
  });
  const all = [first, second, done];
  test("show on both tasks, and go from whichever keeps them", () => {
    expect(relationsOf(second, all)).toEqual([
      { kind: "relates", task: "c" },
      { kind: "blockedBy", task: "a" },
    ]);
    expect(unlinked(second, { kind: "blockedBy", task: "a" }, all)).toEqual([
      { task: first, links: [] },
    ]);
  });
  test("a finished or archived task blocks nothing", () => {
    expect([...blockedTasks(all, DEFAULT_LANES)]).toEqual(["b"]);
    const away = { ...first, archived: true };
    expect(blockedTasks([away, second, done], DEFAULT_LANES).size).toBe(0);
  });
  test("an address gets the key other clients give it", () => {
    const keys = [
      "https://github.com/Example-Org/Repo/pull/42#files",
      "https://linear.app/example/issue/eng-12/a-title",
      "HTTPS://Example.org/Design#top",
      "buzz://message?id=1",
      "javascript:alert(1)",
      "design notes",
    ].map((address) => refOf(address)?.key);
    expect(keys).toEqual([
      "github:pr:example-org/repo#42",
      "linear:issue:ENG-12",
      "url:https://example.org/Design",
      "url:buzz://message?id=1",
      undefined,
      undefined,
    ]);
  });
});

test("a task dropped in another swimlane takes what it stands for", () => {
  const modules = [
    { id: "app", name: "App", description: "", archived: false },
  ];
  const labels = ["docs", "ops"].map((id) => ({
    id,
    name: id,
    color: COLORS[0],
  }));
  const one = task({ labels: ["docs", "ops"], module: "deleted" });
  const [app, noModule] = swimlanesOf("module", modules, labels) as Swimlane[];
  expect([app?.has(one), noModule?.has(one)]).toEqual([false, true]);
  const [docs, ops, noLabel] = swimlanesOf("label", modules, labels);
  if (!app || !noModule || !docs || !ops || !noLabel) throw new Error();
  expect(app.take(one, noModule)).toEqual({ module: "app" });
  expect(ops.take(one, docs)).toEqual({ labels: ["ops"] });
  expect(noLabel.take(one, docs)).toEqual({ labels: [] });
  expect(noLabel.has(task({ labels: ["deleted"] }))).toBe(true);
});

test("history says what changed, and leaves out a move within a lane", () => {
  const names: Names = {
    lane: ({ lane }) => lane ?? "To do",
    label: (id) => `label ${id}`,
    module: (id) => `module ${id}`,
    person: (pubkey) => pubkey,
    task: (id) => `#${id}`,
  };
  const first = task({ lane: "To do", labels: ["a"] });
  const next = task({
    lane: "Done",
    labels: ["b"],
    assignees: ["opus"],
    evidence: "Merged",
    archived: true,
    links: [{ kind: "blockedBy", task: "7" }],
    refs: [{ key: "url:https://example.org/" }],
  });
  const said = (...versions: [Task | undefined, Task | undefined]) =>
    changesOf(...versions, names).map(({ text }) => text);
  expect(said(undefined, first)).toEqual(["Added it"]);
  expect(said(first, next)).toEqual([
    "Moved it from To do to Done",
    "Assigned opus",
    "Added label label b",
    "Removed label label a",
    "Added link “Blocked by #7”",
    "Added link https://example.org/",
    "Set evidence to Merged",
    "Archived it",
  ]);
  expect(said(first, { ...first, order: "z" })).toEqual([]);
  expect(said(next, undefined)).toEqual(["Deleted it"]);
  expect(changesOf(next, { ...next, notes: "New" }, names)).toEqual([
    { field: "notes", text: "Added notes", was: "", now: "New" },
  ]);
});
