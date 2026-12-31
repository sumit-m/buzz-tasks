import { afterEach, describe, expect, test, vi } from "vitest";
import { type Board, openBoard, TYPE } from "../src/board.ts";
import {
  contentOf,
  deletion,
  derivedId,
  type RelayEvent,
  revision,
  tag,
} from "../src/record.ts";
import { type Lane, laneFor } from "../src/settings.ts";
import { PLUGIN_ID, type Task } from "../src/task.ts";
import { CHANNEL, fakeRelay } from "./relay.ts";

const open: Board[] = [];
afterEach(() => {
  for (const board of open.splice(0)) board.close();
});

function channel() {
  const relay = fakeRelay();
  relay.setRole("adam", "admin");
  relay.setRole("mia", "member");
  relay.setRole("max", "member");
  relay.setRole("bot", "bot");
  relay.setRole("gus", "guest");
  const as = async (who: string) => {
    const board = openBoard(relay.port(who), { now: () => relay.clock });
    open.push(board);
    await vi.waitFor(() => expect(board.snapshot().status).toBe("ready"));
    return board;
  };
  return { relay, as };
}
const titles = (board: Board) =>
  board.snapshot().tasks.map((task) => `${task.number} ${task.title}`);
const lane = (board: Board, id: string) => {
  const { lanes, tasks } = board.snapshot();
  return laneFor(lanes, tasks.find((task) => task.id === id) as Task).id;
};
const laneNames = (board: Board) =>
  board.snapshot().lanes.lanes.map(({ name }) => name);
const testing: Lane = { id: "testing", name: "Testing", type: "doing" };
const settingId = (type: string) => derivedId(CHANNEL, type, "channel");
const forge = (type: string, content: object, head?: RelayEvent) =>
  revision({ channel: CHANNEL, type, id: settingId(type) }, head, {
    title: "x",
    tags: [],
    content: JSON.stringify(content),
  });

describe("tasks", () => {
  test("added at once by several people, each gets its own number", async () => {
    const { as } = channel();
    const boards = await Promise.all(["olive", "adam", "mia", "bot"].map(as));
    await Promise.all(boards.map((board) => board.addTask({ title: "New" })));
    const [first] = boards as [Board];
    await vi.waitFor(() =>
      expect(titles(first).sort()).toEqual([
        "1 New",
        "2 New",
        "3 New",
        "4 New",
      ]),
    );
  });

  test("a deleted task's number isn't used again", async () => {
    const { as } = channel();
    const adam = await as("adam");
    await adam.addTask({ title: "Stays" });
    const gone = await adam.addTask({ title: "Goes" });
    await adam.deleteTask(gone.id);
    expect((await adam.addTask({ title: "Next" })).number).toBe(3);
  });

  test("an edit over someone else's keeps both changes", async () => {
    const { as, relay } = channel();
    const [mia, max] = await Promise.all([as("mia"), as("max")]);
    const task = await mia.addTask({
      title: "Ship it",
      labels: ["old", "gone"],
    });
    relay.beforeSave = () =>
      max.editTask(task, { priority: "high", labels: ["old", "gone", "max"] });
    const result = await mia.editTask(task, {
      notes: "Mind the tests",
      labels: ["old", "mia"],
    });
    expect(result).toMatchObject({
      status: "saved",
      task: {
        priority: "high",
        notes: "Mind the tests",
        labels: ["old", "max", "mia"],
      },
    });
  });

  test("two people tick at once; an item that is gone is left alone", async () => {
    const { as, relay } = channel();
    const [mia, max] = await Promise.all([as("mia"), as("max")]);
    const task = await mia.addTask({
      title: "Ship it",
      notes: "- [ ] Build\n- [ ] Test",
    });
    relay.beforeSave = () =>
      max.editTask(task, { notes: "Soon\n\n- [x] Build\n- [ ] Test" });
    const notes = "- [ ] Build\n- [x] Test";
    expect(await mia.editTask(task, { notes })).toMatchObject({
      status: "saved",
      task: { notes: "Soon\n\n- [x] Build\n- [x] Test" },
    });
    expect(
      await mia.editTask(
        { ...task, notes: "- [ ] Lint" },
        { notes: "- [x] Lint" },
      ),
    ).toMatchObject({ status: "clash", fields: ["notes"] });
  });

  test("two people's links both stay, and one taken away goes", async () => {
    const { as, relay } = channel();
    const [mia, max] = await Promise.all([as("mia"), as("max")]);
    const task = await mia.addTask({
      title: "Ship it",
      refs: [{ key: "url:https://example.org/a" }],
    });
    relay.beforeSave = () =>
      max.editTask(task, {
        refs: [...task.refs, { key: "url:https://example.org/b" }],
        links: [{ kind: "relates", task: "other" }],
      });
    const result = await mia.editTask(task, {
      refs: [{ key: "url:https://example.org/c" }],
    });
    expect(result).toMatchObject({
      status: "saved",
      task: {
        refs: [
          { key: "url:https://example.org/b" },
          { key: "url:https://example.org/c" },
        ],
        links: [{ kind: "relates", task: "other" }],
      },
    });
    expect(
      result.task.head.tags.filter(([name]) => name === "ref"),
    ).toHaveLength(2);
  });

  test("two people's files both stay, through later edits too", async () => {
    const { as } = channel();
    const [mia, max] = await Promise.all([as("mia"), as("max")]);
    const task = await mia.addTask({ title: "Ship it" });
    const file = (name: string) => ({
      name,
      url: `https://example.org/media/${name}`,
      type: "text/plain",
      size: 1,
      hash: name,
    });
    await max.editTask(task, { files: [file("max.txt")] });
    await mia.editTask(task, { files: [file("mia.txt")] });
    const { task: edited } = await max.editTask(task, { priority: "high" });
    const both = [file("max.txt"), file("mia.txt")];
    expect(edited.files).toEqual(both);
    const newer = (hash: string) => ({ ...file("max.txt"), hash });
    await max.editTask(edited, { files: [newer("2"), file("mia.txt")] });
    const last = await mia.editTask(edited, {
      files: [file("mia.txt"), newer("3")],
    });
    expect(last.task.files).toEqual([file("mia.txt"), newer("3")]);
    expect(edited.head.tags.filter(([name]) => name === "imeta")).toHaveLength(
      2,
    );
  });

  test("two different titles are left for the person to settle", async () => {
    const { as, relay } = channel();
    const [mia, max] = await Promise.all([as("mia"), as("max")]);
    const task = await mia.addTask({ title: "Ship it" });
    relay.beforeSave = () => max.editTask(task, { title: "Ship it today" });
    expect(await mia.editTask(task, { title: "Ship it now" })).toMatchObject({
      status: "clash",
      fields: ["title"],
      task: { title: "Ship it today" },
    });
  });

  test("what other plugins and versions wrote survives an edit", async () => {
    const { as, relay } = channel();
    const mia = await as("mia");
    const task = await mia.addTask({ title: "Shared" });
    const head = relay.head(task.id) as RelayEvent;
    const content = contentOf(head) as { ext: Record<string, object> };
    await relay.raw("max", {
      ...head,
      tags: [
        ...head.tags
          .filter(([name]) => name !== "prev" && name !== "op")
          .map((entry) => [...entry]),
        ["op", "update"],
        ["prev", head.id],
        ["ext", "example.other"],
        ["watch", "max"],
      ],
      content: JSON.stringify({
        ...content,
        future: 1,
        people: [{ pubkey: "rita", role: "reviewer" }],
        ext: {
          "example.other": { x: 1 },
          [PLUGIN_ID]: { ...content.ext[PLUGIN_ID], unknown: 2 },
        },
      }),
    });
    await mia.editTask(task, { priority: "low", assignees: ["bot"] });
    const saved = relay.head(task.id) as RelayEvent;
    expect(contentOf(saved)).toMatchObject({
      future: 1,
      people: [
        { pubkey: "rita", role: "reviewer" },
        { pubkey: "bot", role: "assignee" },
      ],
      ext: {
        "example.other": { x: 1 },
        [PLUGIN_ID]: { unknown: 2, priority: "low" },
      },
    });
    expect(tag(saved, "watch")).toBe("max");
    expect(
      saved.tags.filter(([name]) => name === "p").map(([, who]) => who),
    ).toEqual(["rita", "bot"]);
    expect(saved.tags.filter(([name]) => name === "ext")).toHaveLength(2);
  });

  test("changes show at once, are saved in turn, and go when refused", async () => {
    const { as, relay } = channel();
    const mia = await as("mia");
    const shown = () => mia.snapshot().tasks[0] as Task;
    await mia.addTask({ title: "Ship it" });
    const first = mia.editTask(shown(), { priority: "high" });
    expect(shown().priority).toBe("high");
    const second = mia.editTask(shown(), { priority: "low", notes: "Soon" });
    expect(shown()).toMatchObject({ priority: "low", notes: "Soon" });
    expect(
      (await Promise.all([first, second])).map(({ status }) => status),
    ).toEqual(["saved", "saved"]);
    const head = relay.head(shown().id) as RelayEvent;
    expect(contentOf(head)).toMatchObject({
      notes: "Soon",
      ext: { [PLUGIN_ID]: { priority: "low" } },
    });
    relay.setRole("mia", "guest");
    const refused = mia
      .editTask(shown(), { priority: "urgent" })
      .catch(() => "refused");
    expect(await refused).toBe("refused");
    await vi.waitFor(() => expect(shown().priority).toBe("low"));
  });

  test("moving to another lane sets the official status and when it finished", async () => {
    const { as, relay } = channel();
    const mia = await as("mia");
    const task = await mia.addTask({ title: "Ship it" });
    expect(tag(relay.head(task.id) as RelayEvent, "status")).toBe("open");
    relay.clock = 2_000;
    await mia.editTask(task, { lane: "done", evidence: "Merged" });
    expect(mia.snapshot().tasks[0]).toMatchObject({
      status: "done",
      finishedAt: 2_000,
    });
    const [done] = mia.snapshot().tasks as [Task];
    await mia.editTask(done, { lane: "review" });
    expect(mia.snapshot().tasks[0]).toMatchObject({
      status: "active",
      finishedAt: undefined,
    });
  });

  test("a deleted task comes back as it was, with its history", async () => {
    const { as } = channel();
    const adam = await as("adam");
    const task = await adam.addTask({ title: "Ship it", priority: "high" });
    const kept = await adam.addTask({ title: "Stays" });
    await adam.editTask(task, { notes: "Soon" });
    await adam.deleteTask(task.id);
    await vi.waitFor(() => expect(titles(adam)).toEqual(["2 Stays"]));
    const [gone, ...more] = await adam.deletedTasks();
    expect([gone?.task.title, gone?.task.notes, gone?.by]).toEqual([
      "Ship it",
      "Soon",
      "adam",
    ]);
    expect(more).toEqual([]);
    await adam.deleteTask(kept.id);
    await adam.restoreTask(task.id);
    expect((await adam.deletedTasks()).map((one) => one.task.id)).toEqual([
      kept.id,
    ]);
    await vi.waitFor(() => expect(titles(adam)).toEqual(["1 Ship it"]));
    expect(adam.snapshot().tasks[0]?.priority).toBe("high");
    expect(
      (await adam.history(task.id)).map((entry) => entry.task?.title),
    ).toEqual(["Ship it", "Ship it", undefined, "Ship it"]);
  });

  test("over the relay's limit, opening and saving wait instead of failing", async () => {
    const { as, relay } = channel();
    relay.overLimit = 2;
    const board = openBoard(relay.port("mia"));
    open.push(board);
    await vi.waitFor(
      () => expect(board.snapshot().status).toBe("ready"),
      3_000,
    );
    relay.overLimit = 1;
    await board.addTask({ title: "Ship it" });
    expect(titles(await as("max"))).toEqual(["1 Ship it"]);
  });

  test("a save whose answer got lost counts when it is there", async () => {
    const { as, relay } = channel();
    const mia = await as("mia");
    relay.silent = true;
    await mia.addTask({ title: "Ship it" });
    relay.silent = false;
    expect(titles(await as("max"))).toEqual(["1 Ship it"]);
  });

  test("with more records than the relay keeps live, unfinished ones still show", async () => {
    const { as, relay } = channel();
    const mia = await as("mia");
    const finished = await mia.addTask({ title: "Finished", lane: "done" });
    await mia.addTask({ title: "Open" });
    relay.limit = 1;
    const max = await as("max");
    expect(max.snapshot().partial).toBe(true);
    expect(titles(max)).toEqual(["2 Open"]);
    await max.editTask(finished, { notes: "Still reachable" });
    relay.limit = Number.POSITIVE_INFINITY;
  });
});

describe("permissions", () => {
  test("go by role alone, whether a person or an agent", async () => {
    const { as, relay } = channel();
    const [mia, bot, gus, outsider] = (await Promise.all(
      ["mia", "bot", "gus", "nobody"].map(as),
    )) as [Board, Board, Board, Board];
    const task = await mia.addTask({ title: "Ship it" });
    for (const board of [mia, bot])
      await expect(board.deleteTask(task.id)).rejects.toThrow();
    for (const board of [gus, outsider])
      await expect(board.addTask({ title: "No" })).rejects.toThrow();
    relay.setRole("bot", "admin");
    await vi.waitFor(() => expect(bot.can("deleteTasks")).toBe(true));
    await bot.deleteTask(task.id);
    await expect(mia.addLabel("Docs")).rejects.toThrow();
    await bot.addLabel("Docs");
  });

  test("an admin changes them for everyone, a member can't", async () => {
    const { as } = channel();
    const [adam, mia] = await Promise.all([as("adam"), as("mia")]);
    await expect(
      mia.setPermissions({ deleteTasks: "everyone" }),
    ).rejects.toThrow();
    await adam.setPermissions({ addTasks: "admins", editLabels: "everyone" });
    await vi.waitFor(() => expect(mia.can("addTasks")).toBe(false));
    await mia.addLabel("Docs");
    await adam.setPermissions({ deleteLabels: "everyone" });
    await vi.waitFor(() => expect(mia.can("deleteLabels")).toBe(true));
    expect(mia.can("addTasks")).toBe(false);
  });

  test("a member's own version is ignored, even after deleting the admin's", async () => {
    const { as, relay } = channel();
    const [adam, mia] = await Promise.all([as("adam"), as("mia")]);
    const id = settingId(TYPE.permissions);
    await adam.setPermissions({ addTasks: "admins" });
    await relay.raw(
      "max",
      forge(
        TYPE.permissions,
        { addTasks: "everyone", deleteTasks: "everyone" },
        relay.head(id),
      ),
    );
    await new Promise((done) => setTimeout(done, 20));
    const late = await as("max");
    for (const board of [adam, mia, late])
      expect(board.snapshot().permissions).toMatchObject({
        addTasks: "admins",
        deleteTasks: "admins",
      });
    await relay.raw("max", deletion(relay.head(id) as RelayEvent));
    await new Promise((done) => setTimeout(done, 20));
    for (const board of [mia, await as("bot")])
      expect(board.can("addTasks")).toBe(false);
    await adam.setPermissions({ deleteTasks: "everyone" });
    await vi.waitFor(() =>
      expect(mia.snapshot().permissions).toMatchObject({
        addTasks: "admins",
        deleteTasks: "everyone",
      }),
    );
  });

  test("what an admin set stays after they are one no more, what they set later doesn't", async () => {
    const { as, relay } = channel();
    await (await as("adam")).setPermissions({ addTasks: "admins" });
    relay.clock = 2_000;
    relay.setRole("adam", "member");
    relay.clock = 3_000;
    await relay.raw(
      "adam",
      forge(
        TYPE.permissions,
        { deleteTasks: "everyone" },
        relay.head(settingId(TYPE.permissions)),
      ),
    );
    expect((await as("mia")).snapshot().permissions).toMatchObject({
      addTasks: "admins",
      deleteTasks: "admins",
    });
  });

  test("an archived channel is read only", async () => {
    const { as, relay } = channel();
    const olive = await as("olive");
    relay.archive();
    await vi.waitFor(() => expect(olive.can("addTasks")).toBe(false));
  });
});

describe("lanes", () => {
  test("are there before anyone saved any, and an admin changes them", async () => {
    const { as } = channel();
    const [adam, mia] = await Promise.all([as("adam"), as("mia")]);
    expect(laneNames(mia)).toEqual([
      "Backlog",
      "To do",
      "In progress",
      "Review",
      "Done",
      "Canceled",
    ]);
    await expect(mia.editLanes({ add: testing })).rejects.toThrow();
    await adam.editLanes({ add: testing, before: "review" });
    await adam.editLanes({ rename: "todo", name: "Next" });
    await vi.waitFor(() =>
      expect(laneNames(mia)).toEqual([
        "Backlog",
        "Next",
        "In progress",
        "Testing",
        "Review",
        "Done",
        "Canceled",
      ]),
    );
  });

  test("a guest, who isn't told who the admins are, sees them too", async () => {
    const { as } = channel();
    await (await as("adam")).editLanes({ rename: "todo", name: "Next" });
    expect(laneNames(await as("gus"))).toContain("Next");
  });

  test("two admins' changes at once both count", async () => {
    const { as, relay } = channel();
    const [adam, olive] = await Promise.all([as("adam"), as("olive")]);
    relay.beforeSave = () => olive.editLanes({ rename: "todo", name: "Next" });
    await adam.editLanes({ add: testing });
    expect(laneNames(adam)).toContain("Testing");
    await vi.waitFor(() => expect(laneNames(adam)).toContain("Next"));
  });

  test("deleting one moves its tasks without saving them, through later deletions too", async () => {
    const { as, relay } = channel();
    const adam = await as("adam");
    const task = await adam.addTask({ title: "Ship it", lane: "review" });
    const before = relay.head(task.id);
    await adam.editLanes({ add: testing });
    await adam.editLanes({ remove: "review", tasksTo: "testing" });
    await vi.waitFor(() => expect(lane(adam, task.id)).toBe("testing"));
    await adam.editLanes({ remove: "testing", tasksTo: "done" });
    await vi.waitFor(() => expect(lane(adam, task.id)).toBe("done"));
    expect(relay.head(task.id)).toBe(before);
  });

  test("the last lane for finished tasks, or for others, stays", async () => {
    const { as } = channel();
    const adam = await as("adam");
    await expect(
      adam.editLanes({ remove: "done", tasksTo: "todo" }),
    ).rejects.toThrow();
    await expect(
      adam.editLanes({ retype: "done", type: "todo" }),
    ).rejects.toThrow();
    for (const id of ["backlog", "doing", "review"])
      await adam.editLanes({ remove: id, tasksTo: "todo" });
    await expect(
      adam.editLanes({ remove: "todo", tasksTo: "done" }),
    ).rejects.toThrow();
  });

  test("a member's lanes stay when changing them becomes the admins'", async () => {
    const { as } = channel();
    const [adam, mia] = await Promise.all([as("adam"), as("mia")]);
    await adam.setPermissions({ changeLanes: "everyone" });
    await vi.waitFor(() => expect(mia.can("changeLanes")).toBe(true));
    await mia.editLanes({ add: testing });
    await vi.waitFor(() => expect(laneNames(adam)).toContain("Testing"));
    await adam.setPermissions({ changeLanes: "admins" });
    await vi.waitFor(() => expect(mia.can("changeLanes")).toBe(false));
    expect(laneNames(mia)).toContain("Testing");
  });
});

describe("labels and modules", () => {
  test("the same name added by two people at once makes one", async () => {
    const { as } = channel();
    const [adam, olive] = await Promise.all([as("adam"), as("olive")]);
    const [one, other] = await Promise.all([
      adam.addLabel("Docs"),
      olive.addLabel("docs"),
    ]);
    expect(one).toBe(other);
    await adam.addLabel("Design");
    await vi.waitFor(() =>
      expect(olive.snapshot().labels.map(({ name }) => name)).toHaveLength(2),
    );
    const colors = olive.snapshot().labels.map(({ color }) => color);
    expect(new Set(colors).size).toBe(2);
  });

  test("a renamed or deleted one doesn't come back when its old name is used", async () => {
    const { as } = channel();
    const adam = await as("adam");
    const docs = await adam.addModule("Docs");
    await adam.editModule(docs, { name: "Guides" });
    const again = await adam.addModule("Docs");
    expect(again).not.toBe(docs);
    await adam.deleteModule(again);
    await vi.waitFor(() => expect(adam.snapshot().modules).toHaveLength(1));
    expect(await adam.addModule("Docs")).not.toBe(again);
    await adam.editModule(docs, { archived: true, description: "How to" });
    expect(await adam.addModule("Guides")).toBe(docs);
    await vi.waitFor(() =>
      expect(adam.snapshot().modules).toContainEqual({
        id: docs,
        name: "Guides",
        description: "How to",
        archived: false,
      }),
    );
  });
});
