import { afterEach, expect, test, vi } from "vitest";
import {
  type Answer,
  type Board,
  openBoard,
  type Reopened,
} from "../src/board.ts";
import { itemsIn, withoutItem, wordsOf } from "../src/checklist.ts";
import type { Complete } from "../src/subtasks.ts";
import type { Task } from "../src/task.ts";
import { TOOLS } from "../src/tools.ts";
import { CHANNEL, fakeRelay } from "./relay.ts";

const open: Board[] = [];
afterEach(() => {
  for (const board of open.splice(0)) board.close();
});

let conversations = 0;
function channel() {
  const relay = fakeRelay();
  relay.setRole("adam", "admin");
  relay.setRole("mia", "member");
  for (const who of ["bo", "kit"]) relay.setRole(who, "bot");
  const agent = (who: string) => {
    const root = `split-${++conversations}`;
    return (name: string, args: Record<string, unknown> = {}) => {
      const tool = TOOLS.find((one) => one.name === `channel_tasks_${name}`);
      if (!tool) throw new Error(`No tool ${name}`);
      return tool.call(relay.client(who), { channel: CHANNEL, root }, args);
    };
  };
  const person = async (who: string) => {
    const complete: Complete[] = [];
    const reopened: Reopened[] = [];
    const board = openBoard(relay.port(who), {
      onComplete: (one) => complete.push(one),
      onReopened: (one) => reopened.push(one),
    });
    open.push(board);
    await vi.waitFor(() => expect(board.snapshot().status).toBe("ready"));
    const task = (title: string): Task => {
      const found = board.snapshot().tasks.find((one) => one.title === title);
      if (!found) throw new Error(`No task ${title}`);
      return found;
    };
    return { board, complete, reopened, task };
  };
  return { agent, person, relay };
}

test("an agent splits a task, hands the parts out and is told when they are done", async () => {
  const { agent, relay } = channel();
  const [bo, kit, mia] = [agent("bo"), agent("kit"), agent("mia")];
  const last = () => relay.messages().at(-1)?.content;
  await bo("add", { title: "Launch the new home page", assigned_to: ["me"] });
  // Its title has a lot in common with the main task's.
  expect(
    await bo("add", {
      title: "Write the new home page",
      subtask_of: "1",
      assigned_to: ["Kit"],
    }),
  ).toMatch(
    /You'll get a message in Task #1's chat when all its subtasks are finished or canceled\. Don't wait or check until then\./,
  );
  expect(
    await bo("add", {
      title: "Draw the icons",
      subtask_of: 1,
      assigned_to: ["Mia"],
    }),
  ).toContain("#3 [To do] Draw the icons (subtask of #1)");
  await bo("add", { title: "Ask the printer", subtask_of: "1" });

  await expect(bo("finish", { task: "1", evidence: "Live" })).rejects.toThrow(
    "Task #1 can't be finished yet: subtasks #2 (To do), #3 (To do) and #4 (To do) aren't finished. Wait for them, or finish one yourself",
  );
  await bo("edit", { task: "4", lane: "Canceled" });
  await kit("finish", { task: "2", evidence: "Written" });
  expect(await bo("show", { task: "1" })).toMatch(
    /\(1 of 2 subtasks finished\)[\s\S]*Subtasks: \n- #2 \[Done\] .* - Kit\n- #3 \[To do\] .* - Mia\n- #4 \[Canceled\]/,
  );
  expect(await kit("show", { task: "2" })).toContain(
    "Subtask of: #1 [To do] Launch the new home page",
  );
  const said = relay.messages().length;
  expect(await mia("finish", { task: "3", evidence: "Drawn" })).toContain(
    "Told Bo in the chat of #1 that all its subtasks are complete.",
  );
  expect(relay.messages()).toHaveLength(said + 2);
  expect(last()).toMatch(
    /^@Bo All subtasks for Task #1 are complete\. Task #4 was canceled\. Check the combined results to ensure everything works together before finishing the task\.\n/,
  );
  expect(await bo("finish", { task: "1", evidence: "Live" })).toContain(
    "Finished #1",
  );
});

test("whoever ends the last subtask of their own task hears so at once", async () => {
  const { agent, relay } = channel();
  const bo = agent("bo");
  await bo("add", { title: "Move the shop", assigned_to: ["me"] });
  await bo("add", { title: "Pack the books", subtask_of: "1" });
  expect(await bo("edit", { task: "2", lane: "Canceled" })).toContain(
    "All subtasks for Task #1 were canceled. Check whether the task is still needed.",
  );
  expect(relay.messages()).toHaveLength(0);
});

test("of two who end the last subtasks at once, one tells that they are done", async () => {
  const { agent, relay } = channel();
  const [bo, kit, mia] = [agent("bo"), agent("kit"), agent("mia")];
  await bo("add", { title: "Launch", assigned_to: ["me"] });
  for (const title of ["Write texts", "Draw icons"])
    await bo("add", { title, subtask_of: "1" });
  // Kit has looked at the board by then, and sees Mia's still open.
  relay.beforeSave = () => mia("finish", { task: "3", evidence: "Drawn" });
  await kit("finish", { task: "2", evidence: "Written" });
  expect(
    relay.messages().filter(({ content }) => content.includes("complete")),
  ).toHaveLength(1);
});

test("subtasks are one level deep", async () => {
  const { agent } = channel();
  const bo = agent("bo");
  for (const title of ["Launch", "Bake bread", "Call Ann"])
    await bo("add", { title });
  await bo("edit", { task: "2", subtask_of: "1" });
  await expect(bo("edit", { task: "3", subtask_of: "2" })).rejects.toThrow(
    "Task #2 is a subtask of Task #1, so it can't have subtasks. Make this one a subtask of Task #1 instead.",
  );
  await expect(bo("edit", { task: "1", subtask_of: "3" })).rejects.toThrow(
    "Task #1 has subtasks, so it can't be a subtask itself.",
  );
  await expect(bo("edit", { task: "3", subtask_of: "3" })).rejects.toThrow(
    "its own subtask",
  );
  expect(await bo("edit", { task: "2", clear: ["subtask_of"] })).not.toContain(
    "subtask",
  );
  await bo("edit", { task: "1", subtask_of: "3" });
  expect(await bo("list")).toContain("Launch (subtask of #3)");
});

test("a task is finished with its subtasks, each as it was answered, and all of it undone", async () => {
  const { person } = channel();
  const { board, complete, task } = await person("adam");
  const main = await board.addTask({ title: "Launch", assignees: ["mia"] });
  for (const title of ["Texts", "Icons", "Form"])
    await board.addTask({ title, parent: main.id });
  await expect(board.editTask(main, { lane: "done" })).rejects.toMatchObject({
    parts: [{ title: "Texts" }, { title: "Icons" }, { title: "Form" }],
  });
  expect(task("Launch").status).toBe("open");

  const answers = new Map<string, Answer>([
    [task("Texts").id, "finish"],
    [task("Icons").id, "cancel"],
    [task("Form").id, "keep"],
  ]);
  const steps = await board.finishWith(main, { lane: "done" }, answers);
  const now = () =>
    ["Launch", "Texts", "Icons", "Form"].map((title) => [
      task(title).status,
      !!task(title).parent,
    ]);
  await vi.waitFor(() =>
    expect(now()).toEqual([
      ["done", false],
      ["done", true],
      ["canceled", true],
      ["open", false],
    ]),
  );
  // The person who finished it needs no message about its subtasks.
  expect(complete).toEqual([]);

  await board.takeBack(steps);
  await vi.waitFor(() =>
    expect(now()).toEqual([
      ["open", false],
      ["open", true],
      ["open", true],
      ["open", true],
    ]),
  );
});

test("a finished task goes on when a subtask of it does, or a new one comes", async () => {
  const { agent, person } = channel();
  const { board, reopened, task } = await person("adam");
  const main = await board.addTask({ title: "Launch" });
  const part = await board.addTask({ title: "Texts", parent: main.id });
  await board.editTask(part, { lane: "done" });
  await board.editTask(main, { lane: "done" });

  await board.editTask(task("Texts"), { lane: "doing" });
  expect(task("Launch").status).toBe("active");
  const [first] = reopened;
  if (!first?.part.was) throw new Error("Not told");
  await board.takeBack([
    first.parent,
    { was: first.part.was, now: first.part.now },
  ]);
  await vi.waitFor(() =>
    expect([task("Launch").status, task("Texts").status]).toEqual([
      "done",
      "done",
    ]),
  );

  expect(
    await agent("bo")("add", { title: "Icons", subtask_of: "1" }),
  ).toContain(
    "Task #1 was finished. It moved back to In progress, as it has an unfinished subtask again.",
  );
});

test("a deleted task leaves its subtasks as they are, and has them again when restored", async () => {
  const { agent, person } = channel();
  const { board, task } = await person("adam");
  const main = await board.addTask({ title: "Launch" });
  await board.addTask({ title: "Texts", parent: main.id });
  const bo = agent("bo");
  await board.deleteTask(main.id);
  expect(await bo("list")).toMatch(/#2 \[To do\] Texts$/m);
  await board.restoreTask(main.id);
  await vi.waitFor(() => expect(task("Launch")).toBeTruthy());
  expect(await bo("list")).toContain("Texts (subtask of #1)");
});

test("a canceled task keeps its subtasks; an agent is told which are left", async () => {
  const { agent } = channel();
  const bo = agent("bo");
  await bo("add", { title: "Launch" });
  await bo("add", { title: "Write texts", subtask_of: "1" });
  expect(await bo("edit", { task: "1", lane: "Canceled" })).toContain(
    "Its subtask #2 (To do) isn't finished. Cancel it if it's no longer needed.",
  );
  expect(await bo("list")).toContain("#2 [To do] Write texts");
});

test("an item leaves the checklist with what is below it", () => {
  const notes =
    "Before\n- [x] One\n- [ ] **Two** in [the plan](https://example.org)\n  - a detail\n\n    more\n- [ ] Three\nAfter";
  const [, two, three] = itemsIn(notes);
  if (!two || !three) throw new Error("No items");
  expect(wordsOf(two.text)).toBe("Two in the plan");
  expect(withoutItem(notes, two)).toEqual({
    notes: "Before\n- [x] One\n- [ ] Three\nAfter",
    below: "- a detail\n\n  more",
  });
  expect(withoutItem(notes, three).below).toBe("");
});
