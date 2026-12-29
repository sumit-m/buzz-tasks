import { afterEach, expect, test, vi } from "vitest";
import { type Board, openBoard } from "../src/board.ts";
import { linkTo } from "../src/links.ts";
import type { Task } from "../src/task.ts";
import { TOOLS } from "../src/tools.ts";
import { CHANNEL, fakeRelay } from "./relay.ts";

const open: Board[] = [];
afterEach(() => {
  for (const board of open.splice(0)) board.close();
});

/** Each with a conversation of its own, as reads are kept by conversation. */
let conversations = 0;
function channel() {
  const relay = fakeRelay();
  relay.setRole("adam", "admin");
  relay.setRole("mia", "member");
  relay.setRole("bo", "bot");
  const agent = (who: string) => {
    const root = `conversation-${++conversations}`;
    return (name: string, args: Record<string, unknown> = {}) => {
      const tool = TOOLS.find((one) => one.name === `channel_tasks_${name}`);
      if (!tool) throw new Error(`No tool ${name}`);
      return tool.call(relay.client(who), { channel: CHANNEL, root }, args);
    };
  };
  const person = async (who: string) => {
    const board = openBoard(relay.port(who));
    open.push(board);
    await vi.waitFor(() => expect(board.snapshot().status).toBe("ready"));
    return board;
  };
  return { agent, person, relay };
}
const only = (board: Board) => {
  const [task] = board.snapshot().tasks;
  if (!task) throw new Error("No task");
  return task;
};

test("an agent takes a task from added to done", async () => {
  const { agent, person } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  await bo("add", {
    title: "Check the backup log",
    priority: "high",
    done_when: "Every night is there",
    links: ["https://example.org/runbook"],
  });
  expect(await bo("list")).toContain("#1 [To do] Check the backup log (high)");
  expect(await bo("show", { task: "1" })).toMatch(
    /Done when: Every night is there\n(.*\n)*Links: https:\/\/example.org\/runbook/,
  );
  await bo("edit", { task: "#1", lane: "in progress", assigned_to: ["me"] });
  expect(await bo("list", { assigned_to: "me" })).toContain(
    "#1 [In progress] Check the backup log (high) - you",
  );
  await expect(bo("edit", { task: "1", lane: "Done" })).rejects.toThrow(
    "channel_tasks_finish",
  );
  await expect(bo("finish", { task: "1" })).rejects.toThrow("evidence");
  await bo("finish", { task: "1", evidence: "All 31 nights are there" });
  await vi.waitFor(() =>
    expect(only(mia)).toMatchObject({
      status: "done",
      evidence: "All 31 nights are there",
      assignees: ["bo"],
    }),
  );
  expect(await bo("list")).toContain("No tasks like that.");
  expect(await bo("list", { finished: true })).toContain("#1 [Done]");
});

test("a task there already isn't added again", async () => {
  const { agent } = channel();
  const bo = agent("bo");
  await bo("add", { title: "Check the backup log" });
  const same = { title: "check the backup log!" };
  await expect(bo("add", same)).rejects.toThrow(
    "exists already: #1 [To do] Check the backup log",
  );
  await expect(
    bo("add", { ...same, confirmed_different: true }),
  ).rejects.toThrow("tells them apart");
  const alike = { title: "Check the restore log" };
  await expect(bo("add", alike)).rejects.toThrow("Ask whoever asked you");
  await bo("add", { ...alike, confirmed_different: true });
  await bo("finish", { task: "1", evidence: "Read it" });
  expect(await bo("add", { ...same, confirmed_different: true })).toContain(
    "Added #3",
  );
});

test("notes that changed since the agent read them aren't lost", async () => {
  const { agent, person } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  const task = await mia.addTask({ title: "Ship it", notes: "First" });
  await bo("show", { task: "1" });
  await mia.editTask(task, { notes: "Mia's", priority: "low" });
  await bo("edit", { task: "1", lane: "In progress" });
  await expect(bo("edit", { task: "1", notes: "Bo's" })).rejects.toThrow(
    "notes: Mia's",
  );
  await bo("edit", { task: "1", notes: "Mia's and Bo's" });
  await vi.waitFor(() =>
    expect(only(mia)).toMatchObject({
      notes: "Mia's and Bo's",
      priority: "low",
      lane: "doing",
    }),
  );
});

test("an agent ticks items by their words, in the notes as they are now", async () => {
  const { agent, person } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  const task = await mia.addTask({
    title: "Ship it",
    notes: "- [ ] Write **unit** tests\n- [ ] Write docs\n- [x] Build",
  });
  await bo("show", { task: "1" });
  await mia.editTask(task, { notes: `${task.notes}\n- [ ] Tell Max` });
  await bo("edit", { task: "1", tick: ["unit tests", "tell max"] });
  await bo("edit", { task: "1", untick: "build", priority: "high" });
  const notes =
    "- [x] Write **unit** tests\n- [ ] Write docs\n- [ ] Build\n- [x] Tell Max";
  await vi.waitFor(() =>
    expect(only(mia)).toMatchObject({ notes, priority: "high" }),
  );
  await expect(bo("edit", { task: "1", tick: "write" })).rejects.toThrow(
    "matches 2 checklist items: Write **unit** tests, Write docs",
  );
  await expect(bo("edit", { task: "1", tick: "rite docs" })).rejects.toThrow(
    'No checklist item matches "rite docs". Available items: Write **unit** tests,',
  );
  // It never saw Mia's new item, so its own text doesn't go over it.
  await expect(bo("edit", { task: "1", notes: "Bo's" })).rejects.toThrow(
    "Tell Max",
  );
  expect(await bo("finish", { task: "1", evidence: "Shipped" })).toContain(
    "Still unticked in the task's checklist: Write docs, Build",
  );
});

test("an agent's files go on the task, one of the same name in place of the old", async () => {
  const { agent, person, relay } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  expect(
    await bo("add", { title: "Report", files: ["/work/report.md"] }),
  ).toContain("Files on the task now: report.md");
  const shown = () => bo("show", { task: "1" });
  expect(await shown()).toContain(
    "- report.md (15 B): https://example.org/media/0\nTo open one, call media_get with its address.",
  );
  await vi.waitFor(() => expect(only(mia).files).toHaveLength(1));
  const theirs = {
    name: "log.txt",
    url: "https://example.org/media/log",
    type: "text/plain",
    size: 3,
    hash: "log",
  };
  const task = only(mia);
  await mia.editTask(task, { files: [...task.files, theirs] });
  await bo("edit", { task: "1", files: "C:\\work\\new\\report.md" });
  await bo("finish", {
    task: "1",
    evidence: "Sent",
    files: ["/work/chart.png"],
  });
  const names = () => only(mia).files.map(({ name }) => name);
  await vi.waitFor(() =>
    expect(names()).toEqual(["log.txt", "report.md", "chart.png"]),
  );
  expect(relay.uploads.get(only(mia).files[1]?.url ?? "")).toContain("new");
  expect(
    await bo("edit", { task: "1", remove_files: ["log.txt", "chart.png"] }),
  ).toContain("Files on the task now: report.md");
  await vi.waitFor(() => expect(names()).toEqual(["report.md"]));
});

test("files that can't go on a task leave it as it was", async () => {
  const { agent, person, relay } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  const { head } = await mia.addTask({ title: "Report" });
  const edit = (args: object) => bo("edit", { task: "1", ...args });
  const refused = async (args: object, why: string) =>
    expect(edit({ priority: "high", ...args })).rejects.toThrow(why);
  await refused({ files: ["a.txt", "missing.txt"] }, "No file missing.txt");
  await refused({ files: ["huge.bin"] }, "File too large");
  await refused({ files: ["a/log.txt", "b/log.txt"] }, "named log.txt");
  await refused({ remove_files: "old.txt" }, 'No file "old.txt"');
  const uploaded = relay.uploads.size;
  const many = Array.from({ length: 22 }, (_, at) => `${at}.txt`);
  await refused({ files: many }, "Remove at least 2 files");
  await refused({ files: ["a.txt"], lane: "Nowhere" }, "No lane");
  expect(relay.uploads.size).toBe(uploaded);
  expect(only(mia).head.id).toBe(head.id);
});

test("a field left blank keeps its value; clear empties it", async () => {
  const { agent, person } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  await mia.addTask({ title: "Ship it", notes: "Keep", due: "2026-12-31" });
  await bo("edit", {
    task: "1",
    title: "Ship it now",
    notes: "",
    due: "",
    labels: [],
    clear: ["due"],
  });
  await vi.waitFor(() =>
    expect(only(mia)).toMatchObject({
      title: "Ship it now",
      notes: "Keep",
      due: undefined,
    }),
  );
});

test("people given a task are told in its chat, once", async () => {
  const { agent, person, relay } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  await expect(
    bo("add", { title: "Ship it", assigned_to: ["Nobody Here"] }),
  ).rejects.toThrow("There are: Olive, Adam, Mia, Bo");
  await bo("add", { title: "Ship it", assigned_to: ["me", "@mia"] });
  const [chat, told, ...more] = relay.messages();
  expect(more).toEqual([]);
  expect(told?.content).toMatch(/^@Mia I assigned you #1: Ship it\n/);
  expect(told?.tags).toEqual([
    ["h", CHANNEL],
    ["e", chat?.id, "", "reply"],
    ["p", "mia"],
  ]);
  await vi.waitFor(() => expect(only(mia).thread).toBe(chat?.id));
  await bo("edit", { task: "1", assigned_to: ["mia", "adam"] });
  expect(relay.messages().at(-1)?.tags).toEqual([
    ["h", CHANNEL],
    ["e", chat?.id, "", "reply"],
    ["p", "adam"],
  ]);
  await bo("edit", {
    task: "1",
    assigned_to: ["Olive"],
    without_notifying: true,
  });
  expect(relay.messages()).toHaveLength(3);
});

test("a task that waits asks whom it waits for, and tells who asked when it's over", async () => {
  const { agent, person, relay } = channel();
  relay.setRole("kit", "bot");
  const [bo, kit, mia] = [agent("bo"), agent("kit"), await person("mia")];
  await bo("add", { title: "Choose photos" });
  await expect(bo("edit", { task: "1", waiting_for: "mia" })).rejects.toThrow(
    "waiting_reason",
  );
  await bo("edit", {
    task: "1",
    waiting_for: "Mia",
    waiting_reason: "Which of the three?",
  });
  const [chat, asked, ...more] = relay.messages();
  expect(more).toEqual([]);
  expect(asked?.content).toMatch(/^@Mia #1 is waiting for you: Which of the/);
  expect(asked?.tags).toEqual([
    ["h", CHANNEL],
    ["e", chat?.id, "", "reply"],
    ["p", "mia"],
  ]);
  expect(await kit("list")).toContain("waiting for Mia: Which of the three?");
  expect(await kit("show", { task: "1" })).toContain(
    "Waiting for: Mia: Which of the three? (asked by Bo)",
  );
  await kit("edit", { task: "1", clear: ["waiting_reason", "waiting_for"] });
  expect(relay.messages().at(-1)).toMatchObject({
    content: expect.stringMatching(/^@Bo #1 isn't waiting any more/),
    tags: [
      ["h", CHANNEL],
      ["e", chat?.id, "", "reply"],
      ["p", "bo"],
    ],
  });
  await bo("edit", { task: "1", waiting_reason: "The printer's quote" });
  await bo("finish", { task: "1", evidence: "Printed" });
  await vi.waitFor(() =>
    expect(only(mia)).toMatchObject({ status: "done", waiting: undefined }),
  );
  expect(relay.messages()).toHaveLength(3);
});

test("an agent waits for the tasks that block its own, and is told when the last is over", async () => {
  const { agent, relay } = channel();
  relay.setRole("kit", "bot");
  const [bo, kit] = [agent("bo"), agent("kit")];
  const last = () => relay.messages().at(-1);
  await bo("add", { title: "Design the menu", assigned_to: ["me"] });
  await bo("add", { title: "Choose the paper" });
  await bo("add", {
    title: "Print it",
    assigned_to: ["Kit", "Mia"],
    blocked_by: ["1", "2"],
  });
  const [forMia, forKit] = relay.messages().slice(-2);
  expect(forMia?.content).toMatch(/^@Mia I assigned you #3.*\n\S+$/);
  expect(forKit?.content).toMatch(
    /^@Kit I assigned you #3.*\n\S+\n\nDon't start yet: Tasks #1 and #2 have to be finished first\./,
  );
  expect(await kit("show", { task: "3" })).toContain("Don't start yet: Tasks");

  const said = relay.messages().length;
  expect(await bo("finish", { task: "2", evidence: "Matte" })).not.toContain(
    "Told",
  );
  expect(relay.messages()).toHaveLength(said);
  expect(await kit("edit", { task: "3", lane: "In progress" })).toContain(
    "Task #3 is still blocked by Task #1 (To do). Unless",
  );
  await kit("edit", { task: "3", lane: "To do" });

  expect(await bo("finish", { task: "1", evidence: "Drawn" })).toContain(
    "Told Kit, Mia in the chat of #3.",
  );
  expect(last()).toMatchObject({
    content: expect.stringMatching(
      /^@Kit @Mia Task #1 is finished, so you can start Task #3 now\.\n/,
    ),
    tags: expect.arrayContaining([
      ["p", "kit"],
      ["p", "mia"],
    ]),
  });
});

test("a task blocked later, and one freed without its blocker being done", async () => {
  const { agent, relay } = channel();
  relay.setRole("kit", "bot");
  const [bo, kit, adam] = [agent("bo"), agent("kit"), agent("adam")];
  const last = () => relay.messages().at(-1)?.content;
  await bo("add", { title: "Print it", assigned_to: ["Kit", "Mia"] });
  for (const title of ["Design the menu", "Choose paper", "Ask for a quote"])
    await bo("add", { title });

  await bo("edit", { task: "1", blocked_by: ["2"] });
  expect(last()).toMatch(
    /^@Kit Don't start Task #1 yet: Task #2 has to be finished first\./,
  );
  await bo("edit", { task: "2", lane: "Canceled" });
  expect(last()).toMatch(
    /Task #2 is canceled and no longer blocks Task #1\. Confirm that Task #1 remains valid without Task #2's results/,
  );
  await bo("edit", { task: "1", blocked_by: ["3"] });
  await adam("delete", { task: "3" });
  expect(last()).toContain("Task #3 is deleted and no longer blocks Task #1.");

  await bo("edit", { task: "1", blocked_by: ["4"] });
  const said = relay.messages().length;
  await kit("edit", { task: "1", lane: "In progress" });
  await bo("finish", { task: "4", evidence: "Got it" });
  expect(relay.messages()).toHaveLength(said);
});

test("an agent that frees its own task hears so at once; a start date ahead stays", async () => {
  const { agent, relay } = channel();
  const bo = agent("bo");
  await bo("add", { title: "Design the menu", assigned_to: ["me"] });
  await bo("add", {
    title: "Print it",
    assigned_to: ["me"],
    blocked_by: ["1"],
  });
  await bo("add", {
    title: "Hang it up",
    assigned_to: ["me"],
    blocked_by: ["1"],
    start: "2099-01-01",
  });
  expect(await bo("finish", { task: "1", evidence: "Drawn" })).toMatch(
    /\nTask #1 is finished, so you can start Task #2 now\.$/,
  );
  expect(relay.messages()).toHaveLength(0);
});

test("an agent may do what its own role allows", async () => {
  const { agent, person, relay } = channel();
  const mia = await person("mia");
  await mia.addTask({ title: "Ship it" });
  await expect(agent("bo")("delete", { task: "1" })).rejects.toThrow(
    "Only this channel's owner and admins can delete tasks.",
  );
  relay.setRole("bo", "admin");
  expect(await agent("bo")("delete", { task: "1" })).toBe(
    "Deleted #1 [To do] Ship it",
  );
  relay.setRole("bo", undefined);
  await expect(agent("bo")("add", { title: "New" })).rejects.toThrow(
    "You aren't a member",
  );
});

test("every task is found, however many there are", async () => {
  const { agent, person } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  for (let number = 1; number <= 230; number++)
    await mia.addTask({ title: `Item ${number}` });
  expect(await bo("list")).toContain("And 130 more");
  for (const number of [1, 115, 230])
    expect(await bo("show", { task: `${number}` })).toContain(`Item ${number}`);
});

test("a task given away and waiting in one call has one chat", async () => {
  const { agent, person, relay } = channel();
  const [bo, mia] = [agent("bo"), await person("mia")];
  await bo("add", { title: "Choose photos" });
  await bo("edit", {
    task: "1",
    assigned_to: ["mia"],
    waiting_for: "mia",
    waiting_reason: "Which of the three?",
  });
  const [chat, ...told] = relay.messages();
  expect(told.map(({ content }) => content)).toEqual([
    expect.stringMatching(/^@Mia I assigned you #1/),
    expect.stringMatching(/^@Mia #1 is waiting for you/),
  ]);
  for (const { tags } of told)
    expect(tags).toContainEqual(["e", chat?.id, "", "reply"]);
  await vi.waitFor(() => expect(only(mia).thread).toBe(chat?.id));
});

test("a call that is canceled stops waiting for the relay", async () => {
  const { person, relay } = channel();
  await (await person("mia")).addTask({ title: "Ship it" });
  const canceled = new AbortController();
  const client = {
    ...relay.client("bo"),
    signal: canceled.signal,
    publish: async () => {
      setTimeout(() => canceled.abort(new Error("The turn ended")), 20);
      throw new Error("rate-limited: quota exceeded; retry in 9s");
    },
  };
  const edit = TOOLS.find(({ name }) => name === "channel_tasks_edit");
  await expect(
    edit?.call(client, { channel: CHANNEL }, { task: "1", priority: "low" }),
  ).rejects.toThrow();
}, 2_000);

test("in a Solo chat they are told in the chat itself, which has no threads", async () => {
  const { agent, person, relay } = channel();
  relay.channelType = "solo";
  const mia = await person("mia");
  expect(
    await agent("bo")("add", { title: "Ship it", assigned_to: ["mia"] }),
  ).toContain("Told Mia in this chat.");
  const [told, ...more] = relay.messages();
  expect(more).toEqual([]);
  expect(told?.content).toMatch(/^@Mia I assigned you #1: Ship it\n/);
  expect(told?.tags).toEqual([
    ["h", CHANNEL],
    ["p", "mia"],
  ]);
  await vi.waitFor(() => expect(only(mia).title).toBe("Ship it"));
  expect(only(mia).thread).toBeUndefined();
});

test("a task's link says which channel; direct messages have none", async () => {
  const { agent, person, relay } = channel();
  const mia = await person("mia");
  const { id } = await mia.addTask({ title: "Ship it" });
  const show = TOOLS.find(({ name }) => name === "channel_tasks_show");
  const task = linkTo({ channel: CHANNEL, task: id });
  expect(await show?.call(relay.client("bo"), {}, { task })).toContain(
    "Ship it",
  );
  relay.channelType = "dm";
  await expect(agent("bo")("list")).rejects.toThrow("Direct messages");
});

/** Seconds of a moment that many days from now, on the minute. */
const inDays = (days: number) =>
  Math.floor((Date.now() + days * 86_400_000) / 60_000) * 60;
const isoOf = (seconds: number) => new Date(seconds * 1000).toISOString();

test("an agent told to start later sets a timer and says so", async () => {
  const { agent, person, relay } = channel();
  const [bo, mia] = [agent("bo"), agent("mia")];
  const board = await person("adam");
  const start = inDays(3);
  await mia("add", {
    title: "Write the weekly report",
    assigned_to: ["bo", "adam"],
    start: isoOf(start),
  });
  const said = () => relay.messages().map(({ content }) => content);
  // The person as for any task, the agent with what to do.
  expect(said().filter((text) => text.includes("I assigned you"))).toEqual([
    expect.stringMatching(/^@Adam I assigned you #1: .*\n\S+$/),
    expect.stringMatching(/^@Bo I assigned you #1: .*\n\S+\n\nDon't start yet/),
  ]);
  expect(await bo("list")).toContain("starts ");
  // Buzz Desktop's timers take seconds, so agents needn't work them out.
  const left = (text: string) => Number(/in (\d+) seconds/.exec(text)?.[1]);
  const now = Math.floor(Date.now() / 1000);
  for (const text of [
    await bo("show", { task: "1" }),
    await bo("edit", { task: "1", scheduled: true }),
  ])
    expect(Math.abs(now + left(text) - start)).toBeLessThan(5);
  await vi.waitFor(() =>
    expect(only(board)).toMatchObject({
      start,
      scheduled: [{ by: "bo", for: start }],
    }),
  );
  // Another date: the timer is for the old one, and the agent hears of it.
  await mia("edit", { task: "1", start: isoOf(inDays(4)) });
  expect(said().at(-1)).toMatch(/^@Bo #1 now starts on .* instead of /);
  expect(await mia("show", { task: "1" })).not.toContain("Timers set by");
  await mia("edit", { task: "1", clear: ["start"] });
  expect(said().at(-1)).toMatch(/^@Bo #1 no longer has a start date/);
});

test("a start date is announced, and not after the due date", async () => {
  const { agent } = channel();
  const mia = agent("mia");
  const task = { title: "Renew the certificate", assigned_to: ["bo"] };
  await expect(
    mia("add", { ...task, start: "2027-02-01", without_notifying: true }),
  ).rejects.toThrow("always announced");
  await expect(
    mia("add", { ...task, start: "2027-02-01", due: "2027-01-31" }),
  ).rejects.toThrow("after the due date");
  await expect(mia("add", { ...task, start: "soon" })).rejects.toThrow(
    "Unable to read the start date",
  );
  expect(await mia("list")).toContain("No tasks like that.");
});

test("an agent that starts a repeating task hears of the next one", async () => {
  const { agent, person, relay } = channel();
  const [bo, mia] = [agent("bo"), agent("mia")];
  const board = await person("olive");
  const numbered = async (number: number) => {
    const at = () =>
      board.snapshot().tasks.find((one) => one.number === number);
    await vi.waitFor(() => expect(at()).toBeTruthy());
    return at() as Task;
  };
  await mia("add", {
    title: "Weekly report",
    notes: "- [ ] Sales",
    assigned_to: ["Bo", "Olive"],
    repeat: "every day",
    repeat_until: "2099-12-31",
  });
  expect(await bo("list")).toMatch(/#1 .*starts .*, repeats every day\)/);
  expect(await bo("show", { task: "1" })).toContain(
    "Repeats: every day, until 2099-12-31. The next one is added when this one starts.",
  );
  await bo("edit", { task: "1", notes: "- [ ] Sales this week" });
  const started = await bo("edit", { task: "1", lane: "In progress" });
  expect(started).toMatch(
    /Added the next one: #2 \[To do\] Weekly report[\s\S]*Told Olive[\s\S]*#2 is assigned to you as well\. .* Before you go on with #1, set a timer/,
  );
  expect(relay.messages().at(-1)?.content).toMatch(
    /^@Olive I assigned you #2: /,
  );
  // Asked again until it has a timer.
  const ticked = { task: "1", tick: ["Sales this week"] };
  expect(await bo("edit", ticked)).toContain("haven't set a timer for #2");
  await bo("edit", { task: "2", scheduled: true });
  expect(await bo("edit", { task: "1", priority: "low" })).not.toContain(
    "timer",
  );
  expect((await numbered(2)).notes).toBe("- [ ] Sales");
  // Once it has started, how it goes on is up to the next one.
  const later = await mia("edit", {
    task: "1",
    repeat: "every month on 31",
    notes: "- [x] Sales\n- [ ] Visitors",
    later_too: true,
  });
  expect(later).toContain("#1 has already started");
  expect(later).toContain("Changed in #2 too");
  await vi.waitFor(async () =>
    expect(await numbered(2)).toMatchObject({
      notes: "- [ ] Sales\n- [ ] Visitors",
      repeat: { unit: "month", day: 31, until: "2099-12-31" },
      later: {},
    }),
  );
  await mia("edit", { task: "2", repeat: "never" });
  expect(await bo("finish", { task: "2", evidence: "Sent" })).not.toContain(
    "Added the next one",
  );
});

test("several started at once by two agents each get one next", async () => {
  const { agent, person, relay } = channel();
  relay.setRole("al", "bot");
  const starters = [agent("bo"), agent("al")] as const;
  for (const title of ["Backup", "Invoices", "Newsletter"])
    await starters[0]("add", { title, repeat: "every day" });
  await Promise.all(
    starters.flatMap((starts) =>
      ["1", "2", "3"].map((task) =>
        starts("edit", { task, lane: "In progress" }),
      ),
    ),
  );
  const { tasks } = (await person("olive")).snapshot();
  const after = ({ id }: Task) =>
    tasks.filter(({ previous }) => previous === id).length;
  expect(tasks.filter(({ previous }) => !previous).map(after)).toEqual([
    1, 1, 1,
  ]);
  expect(tasks).toHaveLength(6);
});

test("a repeat that can't be is refused", async () => {
  const { agent } = channel();
  const mia = agent("mia");
  const task = { title: "Send the invoices" };
  await expect(mia("add", { ...task, repeat: "now and then" })).rejects.toThrow(
    "Unable to read the repeat",
  );
  await expect(
    mia("add", { ...task, repeat: "daily", repeat_until: "2020-01-01" }),
  ).rejects.toThrow("can't be before the first start date");
  await mia("add", task);
  await expect(
    mia("edit", { task: "1", repeat_until: "2099-01-01" }),
  ).rejects.toThrow("Give repeat too");
  await expect(
    mia("edit", { task: "1", notes: "Net", later_too: true }),
  ).rejects.toThrow("there are no later ones");
});
