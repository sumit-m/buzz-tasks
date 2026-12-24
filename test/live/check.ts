/** The board against a real relay, with real keys in every role. Each check
 * has a channel and people of its own, all removed at the end.
 *
 *   BUZZ_TEST_RELAY=https://… BUZZ_TEST_OWNER_KEY=<hex> node test/live/check.ts
 *
 * Names of checks after it, such as `agents lanes`, run only those.
 */
import { type Board, openBoard, TYPE } from "../../src/board.ts";
import { refusalOf } from "../../src/host.ts";
import type { LiveSet, Port } from "../../src/port.ts";
import {
  deletion,
  derivedId,
  isDeletion,
  type RelayEvent,
  recordOf,
  revision,
} from "../../src/record.ts";
import { laneFor } from "../../src/settings.ts";
import { TOOLS } from "../../src/tools.ts";
import {
  agentClient,
  type Person,
  pause,
  relayKey,
  testChannel,
} from "./relay.ts";

const relay = await relayKey();

let failed = 0;
const check = (what: string, ok: boolean, more: unknown = "") => {
  if (!ok) failed++;
  console.log(ok ? "ok  " : "FAIL", what, ok ? "" : more);
};
const until = async (what: string, ready: () => boolean) => {
  for (let waited = 0; waited < 8_000; waited += 50) {
    if (ready()) return check(what, true);
    await pause(50);
  }
  check(what, false, "not within 8 s");
};
const refused = (what: string, work: Promise<unknown>) =>
  work.then(
    () => check(what, false, "was allowed"),
    () => check(what, true),
  );

function portOf(person: Person, channel: string): Port {
  return {
    channel,
    viewer: person.pubkey,
    relay,
    read: (filter) => person.read([filter]),
    async save(template) {
      const event = person.sign(template);
      const message = await person.publish(event);
      if (message === undefined) return { event };
      return { event, message, refusal: refusalOf(message) };
    },
    live(filter) {
      const events = new Map<string, RelayEvent>();
      let set: LiveSet = { status: "loading", events: [] };
      const listeners = new Set<() => void>();
      const show = (status: LiveSet["status"], error?: string) => {
        set = { status, events: [...events.values()], error };
        for (const listener of listeners) listener();
      };
      const stop = person.subscribe(filter, {
        event(event) {
          if (isDeletion(event)) events.delete(recordOf(event));
          else events.set(recordOf(event), event);
          if (set.status === "live") show("live");
        },
        eose: () => show("live"),
        closed: (reason) => show("error", reason),
      });
      return {
        snapshot: () => set,
        subscribe(listener) {
          listeners.add(listener);
          return () => void listeners.delete(listener);
        },
        dispose: stop,
      };
    },
    onChannelChange: (listener) =>
      person.subscribe(
        { kinds: [39000, 39002], "#d": [channel], limit: 0 },
        { event: listener, eose() {}, closed() {} },
      ),
  };
}

async function opened(person: Person, channel: string): Promise<Board> {
  const board = openBoard(portOf(person, channel));
  for (let waited = 0; waited < 10_000; waited += 50) {
    if (board.snapshot().status === "ready") return board;
    await pause(50);
  }
  throw new Error(`Not open: ${JSON.stringify(board.snapshot().error)}`);
}

async function together() {
  const channel = await testChannel();
  try {
    const people = await Promise.all([
      channel.person("admin"),
      channel.person("member"),
      channel.person("bot"),
    ]);
    const boards = await Promise.all(
      [channel.owner, ...people].map((person) => opened(person, channel.id)),
    );
    const [owner, , mia, bot] = boards as [Board, Board, Board, Board];
    const tasks = await Promise.all(
      boards.map((board, at) => board.addTask({ title: `Task ${at}` })),
    );
    check(
      "four people adding at once get four numbers",
      tasks
        .map(({ number }) => number)
        .sort()
        .join() === "1,2,3,4",
      tasks.map(({ number }) => number),
    );
    await until("everyone sees all four, live", () =>
      boards.every((board) => board.snapshot().tasks.length === 4),
    );
    const [task] = tasks;
    if (!task) return;
    const both = await Promise.all([
      mia.editTask(task, { priority: "high" }),
      bot.editTask(task, {
        notes: "On it",
        assignees: [bot.snapshot().roster.keys().next().value ?? ""],
      }),
    ]);
    check(
      "two edits at once are both saved",
      both.every(({ status }) => status === "saved"),
      both,
    );
    await until("and both changes are there", () => {
      const now = owner.snapshot().tasks.find(({ id }) => id === task.id);
      return (
        now?.priority === "high" &&
        now.notes === "On it" &&
        now.assignees.length === 1
      );
    });
    const clash = await Promise.all([
      mia.editTask(task, { title: "One title" }),
      bot.editTask(task, { title: "Another title" }),
    ]);
    check(
      "of two titles one is saved, the other person is told",
      clash
        .map(({ status }) => status)
        .sort()
        .join() === "clash,saved",
      clash,
    );
    const last = owner.snapshot().tasks.find(({ id }) => id === task.id);
    await owner.deleteTask(task.id);
    await until("a deleted task is gone for everyone", () =>
      boards.every((board) => board.snapshot().tasks.length === 3),
    );
    const [deleted, ...others] = await owner.deletedTasks();
    check(
      "it is listed as it was, with who deleted it",
      !others.length &&
        deleted?.task.head.id === last?.head.id &&
        deleted?.by === channel.owner.pubkey,
      [deleted?.task.title, last?.title, others.length],
    );
    await owner.restoreTask(task.id);
    await until("a restored one is back for everyone", () =>
      boards.every((board) => board.snapshot().tasks.length === 4),
    );
    const history = await mia.history(task.id);
    check(
      "its history has every version in order",
      history.length === 6 &&
        history[4]?.task === undefined &&
        !!history[5]?.task,
      history.length,
    );
    for (const board of boards) board.close();
  } finally {
    await channel.remove();
  }
}

async function roles() {
  const channel = await testChannel();
  try {
    const { owner } = channel;
    const [admin, agentAdmin, member, agent, guest, outsider] =
      await Promise.all([
        channel.person("admin"),
        channel.person("bot"),
        channel.person("member"),
        channel.person("bot"),
        channel.person("guest"),
        channel.person(),
      ]);
    await channel.setRole(agentAdmin.pubkey, "admin");
    const who = {
      owner,
      admin,
      "agent as admin": agentAdmin,
      member,
      agent,
      guest,
    };
    const boards = new Map<string, Board>();
    for (const [name, person] of Object.entries(who))
      boards.set(name, await opened(person, channel.id));
    const task = await (boards.get("owner") as Board).addTask({
      title: "Ship it",
    });
    for (const [name, board] of boards) {
      const admins = ["owner", "admin", "agent as admin"].includes(name);
      await until(
        `${name} sees the task`,
        () => board.snapshot().tasks.length > 0,
      );
      const add = board.addTask({ title: `By ${name}` });
      if (name === "guest") await refused("guest can't add", add);
      else check(`${name} adds`, !!(await add));
      if (admins) {
        await board.deleteTask((await add).id);
        await board.addLabel(`From ${name}`);
        await board.editLanes({ rename: "todo", name: `Next by ${name}` });
        check(`${name} deletes, makes a label and changes lanes`, true);
      } else {
        await refused(`${name} can't delete`, board.deleteTask(task.id));
        await refused(`${name} can't make a label`, board.addLabel("No"));
        await refused(
          `${name} can't change lanes`,
          board.editLanes({ rename: "todo", name: "No" }),
        );
        await refused(
          `${name} can't change permissions`,
          board.setPermissions({ deleteTasks: "everyone" }),
        );
      }
    }
    const outside = openBoard(portOf(outsider, channel.id));
    await until("someone outside a private channel gets nothing", () => {
      const { roster, status, tasks } = outside.snapshot();
      return status !== "loading" && !tasks.length && !roster.size;
    });
    await refused("and can't add", outside.addTask({ title: "No" }));
    outside.close();
    for (const board of boards.values()) board.close();
  } finally {
    await channel.remove();
  }
}

async function permissions() {
  const channel = await testChannel();
  try {
    const [admin, member, viewer] = await Promise.all([
      channel.person("admin"),
      channel.person("member"),
      channel.person("guest"),
    ]);
    const [adam, mia] = await Promise.all([
      opened(admin, channel.id),
      opened(member, channel.id),
    ]);
    await adam.setPermissions({ addTasks: "admins", deleteTasks: "everyone" });
    await until(
      "changed permissions reach a member at once",
      () => !mia.can("addTasks") && mia.can("deleteTasks"),
    );
    const id = derivedId(channel.id, TYPE.permissions, "channel");
    const head = async () =>
      (
        await member.read([
          { artifact: "head", kinds: [45010], "#h": [channel.id], "#d": [id] },
        ])
      )[0] as RelayEvent;
    const forged = member.sign(
      revision(
        { channel: channel.id, type: TYPE.permissions, id },
        await head(),
        {
          title: "Permissions",
          tags: [],
          content: JSON.stringify({ addTasks: "everyone" }),
        },
      ),
    );
    check(
      "the relay takes a member's own version",
      (await member.publish(forged)) === undefined,
    );
    await pause(800);
    check(
      "nobody's board follows it",
      !mia.can("addTasks") && adam.snapshot().permissions.addTasks === "admins",
    );
    await member.publish(member.sign(deletion(await head())));
    await pause(800);
    const late = await opened(viewer, channel.id);
    check(
      "nor, once deleted, a board opened later",
      !mia.can("addTasks") && late.snapshot().permissions.addTasks === "admins",
      late.snapshot().permissions,
    );
    await channel.setRole(admin.pubkey, "member");
    await until(
      "a former admin may no more",
      () => !adam.can("changePermissions"),
    );
    check(
      "but what they set stays",
      adam.snapshot().permissions.addTasks === "admins",
      adam.snapshot().permissions,
    );
    const owner = await opened(channel.owner, channel.id);
    await owner.setPermissions({ addTasks: "everyone" });
    await until("the owner sets it anew", () => mia.can("addTasks"));
    for (const board of [adam, mia, late, owner]) board.close();
  } finally {
    await channel.remove();
  }
}

/** Everything a member can send to pass for an admin. */
async function attacks() {
  const channel = await testChannel("open");
  try {
    const [admin, member, leaver] = await Promise.all([
      channel.person("admin"),
      channel.person("member"),
      channel.person("admin"),
    ]);
    const [adam, mia] = await Promise.all([
      opened(admin, channel.id),
      opened(member, channel.id),
    ]);
    await adam.setPermissions({ addTasks: "admins" });
    const id = derivedId(channel.id, TYPE.permissions, "channel");
    const forge = async (person: Person) => {
      const [head] = await person.read([
        { artifact: "head", kinds: [45010], "#h": [channel.id], "#d": [id] },
      ]);
      const content = { addTasks: "everyone", by: Math.random() };
      return person.publish(
        person.sign(
          revision({ channel: channel.id, type: TYPE.permissions, id }, head, {
            title: "Permissions",
            tags: [],
            content: JSON.stringify(content),
          }),
        ),
      );
    };
    const holds = async (what: string) => {
      await pause(700);
      const late = await opened(member, channel.id);
      check(what, !late.can("addTasks") && !mia.can("addTasks"));
      late.close();
    };
    const send = async (person: Person, kind: number, tags: string[][]) =>
      (await person.publish(person.sign({ kind, content: "", tags }))) ??
      "accepted";
    const h = ["h", channel.id];
    const asAdmin = ["p", member.pubkey, "", "admin"];
    const tried = [
      await send(member, 39002, [
        ["d", channel.id],
        ["p", member.pubkey, "", "owner"],
      ]),
      await send(member, 9000, [h, asAdmin, ["role", "admin"]]),
      await send(member, 9000, [h, asAdmin, ["role", "member"]]),
      await send(member, 9007, [h, ["name", "mine"]]),
    ];
    console.log(
      "     own member list, promotion, mixed roles, creation:",
      tried,
    );
    check("a member saves over the permissions", !(await forge(member)));
    await holds("which counts for nothing, whatever they claim to be");
    await send(leaver, 9022, [h]);
    await pause(1100);
    check(
      "an admin leaves and joins again",
      (await send(leaver, 9021, [h])) === "accepted",
    );
    const back = await opened(leaver, channel.id);
    check(
      "as a member",
      back.snapshot().role === "member",
      back.snapshot().role,
    );
    back.close();
    await pause(1100);
    check("and saves over the permissions", !(await forge(leaver)));
    await holds("which counts for nothing either");
    for (const board of [adam, mia]) board.close();
  } finally {
    await channel.remove();
  }
}

async function lanes() {
  const channel = await testChannel("open");
  try {
    const [member, outsider] = await Promise.all([
      channel.person("member"),
      channel.person(),
    ]);
    const [owner, mia, visitor] = (await Promise.all(
      [channel.owner, member, outsider].map((person) =>
        opened(person, channel.id),
      ),
    )) as [Board, Board, Board];
    const task = await mia.addTask({ title: "Ship it", lane: "review" });
    await owner.editLanes({
      add: { id: "testing", name: "Testing", type: "doing" },
    });
    await owner.editLanes({ remove: "review", tasksTo: "testing" });
    await until(
      "a deleted lane's tasks are in the other lane for everyone",
      () =>
        [owner, mia, visitor].every((board) => {
          const { lanes, tasks } = board.snapshot();
          const [found] = tasks;
          return !!found && laneFor(lanes, found).id === "testing";
        }),
    );
    check(
      "without saving the task again",
      mia.snapshot().tasks[0]?.head.id === task.head.id,
    );
    check(
      "in a public channel someone who hasn't joined can read",
      visitor.snapshot().tasks.length === 1,
    );
    await refused("but not add", visitor.addTask({ title: "No" }));
    for (const board of [owner, mia, visitor]) board.close();
  } finally {
    await channel.remove();
  }
}

/** Agents with the plugin's tools, as they run in Buzz Desktop. */
async function agents() {
  const channel = await testChannel();
  try {
    const [bo, kit, mia, outsider] = await Promise.all([
      channel.person("bot"),
      channel.person("bot"),
      channel.person("member"),
      channel.person(),
    ]);
    const as =
      (person: Person) =>
      (name: string, args: Record<string, unknown> = {}) => {
        const tool = TOOLS.find((one) => one.name === `channel_tasks_${name}`);
        if (!tool) throw new Error(`No tool ${name}`);
        return tool.call(agentClient(person), { channel: channel.id }, args);
      };
    const board = await opened(mia, channel.id);
    const added = await Promise.all([
      as(bo)("add", { title: "Check the backup log" }),
      as(kit)("add", { title: "Write release notes" }),
    ]);
    check(
      "two agents adding at once get two numbers",
      added
        .map((said) => said.slice(0, 8))
        .sort()
        .join() === "Added #1,Added #2",
      added,
    );
    await refused(
      "an agent can't add one there already",
      as(kit)("add", { title: "check the backup log" }),
    );
    await Promise.all([
      as(bo)("edit", { task: "1", lane: "In progress" }),
      as(kit)("edit", { task: "1", priority: "high" }),
    ]);
    await until("two agents' edits at once are both there", () => {
      const task = board.snapshot().tasks.find(({ number }) => number === 1);
      return task?.lane === "doing" && task.priority === "high";
    });
    await as(kit)("edit", {
      task: "2",
      notes: "- [ ] Draft\n- [ ] Proofread",
    });
    await Promise.all([
      as(bo)("edit", { task: "2", tick: "draft" }),
      as(kit)("edit", { task: "2", tick: "proofread" }),
    ]);
    await until("two agents' ticks at once are both there", () => {
      const task = board.snapshot().tasks.find(({ number }) => number === 2);
      return task?.notes === "- [x] Draft\n- [x] Proofread";
    });
    const said = await as(bo)("edit", {
      task: "1",
      assigned_to: [mia.pubkey, "me"],
    });
    check("assigning tells the other person", /^Told /m.test(said), said);
    await until(
      "in the chat it started",
      () => !!board.snapshot().tasks.find(({ number }) => number === 1)?.thread,
    );
    const chat = board.snapshot().tasks.find(({ number }) => number === 1);
    const messages = await mia.read([
      { kinds: [9], "#h": [channel.id], limit: 10 },
    ]);
    check(
      "with one message there that mentions them",
      messages.length === 2 &&
        messages.some(
          ({ tags }) =>
            tags.some(([name, id]) => name === "e" && id === chat?.thread) &&
            tags.some(([name, who]) => name === "p" && who === mia.pubkey),
        ),
      messages,
    );
    await as(bo)("finish", { task: "1", evidence: "All there" });
    await until(
      "it is done for everyone",
      () =>
        board.snapshot().tasks.find(({ number }) => number === 1)?.status ===
        "done",
    );
    await refused("an agent can't delete", as(bo)("delete", { task: "1" }));
    await channel.setRole(bo.pubkey, "admin");
    await as(bo)("delete", { task: "1" });
    await until(
      "as an admin it can",
      () => board.snapshot().tasks.length === 1,
    );
    await refused("an outsider's agent sees nothing", as(outsider)("list"));
    board.close();
  } finally {
    await channel.remove();
  }
}

const slow = setTimeout(() => {
  console.log("FAIL stopped after 100 s");
  process.exit(1);
}, 100_000);
const all = { together, roles, permissions, attacks, lanes, agents };
const wanted = process.argv.slice(2);
for (const result of await Promise.allSettled(
  Object.entries(all).map(([name, run]) =>
    !wanted.length || wanted.includes(name) ? run() : undefined,
  ),
))
  if (result.status === "rejected") check("finished", false, result.reason);
clearTimeout(slow);
console.log(failed ? `${failed} failed` : "all ok");
process.exit(failed ? 1 : 0);
