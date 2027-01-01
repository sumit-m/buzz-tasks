/** What agents work with tasks by, and the tools it makes in Buzz Desktop. */
import { type AgentClient, atBoard, UPLOAD_MS } from "./agent.ts";
import {
  type Args,
  add,
  type Desk,
  EMPTIED,
  edit,
  finish,
  list,
  remove,
  show,
} from "./commands.ts";
import { placeIn } from "./links.ts";
import { DUES } from "./overview.ts";
import { KINDS, PRIORITIES, type Task } from "./task.ts";

/** Where the agent works. */
type Conversation = Readonly<{
  channel?: string | undefined;
  root?: string | undefined;
}>;
export type Tool = Readonly<{
  name: string;
  description: string;
  inputSchema: Readonly<Record<string, unknown>>;
  call(
    client: AgentClient & Readonly<{ key: string }>,
    context: Conversation,
    args: Record<string, unknown>,
  ): Promise<string>;
}>;
export type Agents = Readonly<{
  addTool(tool: Tool): void;
  addInstructions(instructions: Readonly<{ id: string; text: string }>): void;
}>;

/** Goes with every turn of every agent, so the rest is left to the tools. */
const INSTRUCTIONS =
  "Each channel has a task board, shared by its people and agents. Read and change its tasks with the channel_tasks_* tools.";

const text = (description?: string) => ({
  type: "string",
  ...(description && { description }),
});
const texts = (description: string) => ({
  type: "array",
  items: { type: "string" },
  description,
});
const yes = (description: string) => ({ type: "boolean", description });
const choice = (values: readonly string[], description?: string) => ({
  type: "string",
  enum: values,
  ...(description && { description }),
});

const channel = text("A channel's id. Default: the channel you're working in.");
const task = text("Its number, such as 12, or its link.");
const files = texts(
  "Local files to attach, by path: finished work, or something others need in order to help, such as a long log. Don't attach working files. Never attach secrets: anyone in the community with a file's address can open it. A file with the same name replaces the one on the task.",
);
const fields = {
  title: text(),
  notes: text("Markdown."),
  lane: text("Its name."),
  type: choice(KINDS),
  priority: choice(PRIORITIES),
  due: text("A day, as 2026-12-31."),
  start: text(
    "When work should start, and not before: 2026-12-31, which starts at 9:00, or with a time, 2026-12-31T14:00Z. Assigned agents are asked to set a timer.",
  ),
  repeat: text(
    'Makes the task repeat: "every wednesday", "every 2 weeks on mon, thu", "every month on 30" or "every month on the last day". Starting one adds the next by itself, so don\'t add those yourself. "never" stops it.',
  ),
  repeat_until: text(
    'The last day one may start on, as 2026-12-31, or "never". Leave out to go on without end.',
  ),
  labels: texts("Names of the channel's labels. Replaces those it has."),
  module: text("Its name."),
  assigned_to: texts(
    'Names of channel members, or "me". Replaces who it\'s assigned to now.',
  ),
  without_notifying: yes(
    "Assign without telling people. Otherwise they're told in the task's chat.",
  ),
  done_when: text("One line on what finished looks like."),
  waiting_reason: text(
    "The task can't go on without this: a question, or what has to come. One line.",
  ),
  waiting_for: text(
    "Whom it waits for: a channel member's name. They're asked in the task's chat. Leave out for something outside the channel.",
  ),
  blocked_by: texts("Tasks to finish first, by number. Added to those it has."),
  links: texts("Web addresses, such as a pull request. Added to those it has."),
  files,
};

/** For adding only: when to split a task, and how. */
const SPLITTING = `The number of the main task this is a part of.

Split a task when it's too big to do in one go and its parts can be finished separately: by different people or agents, at the same time, or because someone wants to follow each part on the board.

Don't split small tasks, or steps you do yourself one after the other. Put those in a checklist in the notes.

How to split: if you're in charge of the main task, assign it to yourself first, because its assignee gets a message when all subtasks are finished. Then add one subtask for each part. Whoever does it may not know the rest, so give it a clear title, what they need to know in the notes, and done_when. Assign it to whoever should do it. If a part needs the result of another, set blocked_by. Subtasks can't have subtasks.`;

/** One thing agents can do, for any way they can be offered it. */
export type Operation = Readonly<{
  name: string;
  description: string;
  properties: Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  required: readonly string[];
  /** `read` is what this agent has read in full, for the next call. */
  run(
    client: AgentClient,
    context: Conversation,
    args: Args,
    read: Map<string, Task>,
  ): Promise<string>;
}>;

function operation(
  name: string,
  description: string,
  properties: Operation["properties"],
  required: readonly string[],
  command: (desk: Desk, args: Args) => Promise<string>,
): Operation {
  return {
    name,
    description,
    properties: { channel, ...properties },
    required,
    async run(client, context, args, read) {
      const given = typeof args.channel === "string" && args.channel.trim();
      const linked =
        typeof args.task === "string" && placeIn(args.task.trim())?.channel;
      const at = given || linked || context.channel;
      if (!at) throw new Error("Which channel? Give channel, its id.");
      const most = args.files ? UPLOAD_MS : undefined;
      return atBoard(client, at, read, (desk) => command(desk, args), most);
    },
  };
}

export const OPERATIONS: readonly Operation[] = [
  operation(
    "list",
    "List a channel's open tasks (number, lane, title, priority, dates, assignees). Filter to narrow.",
    {
      search: text("Words in the title or notes, or a number."),
      lane: text("Its name."),
      assigned_to: text('A member\'s name, "me" or "nobody".'),
      type: fields.type,
      priority: fields.priority,
      label: text("Its name."),
      module: text("Its name."),
      due: choice(DUES, '"week": today and the next seven days.'),
      finished: yes("Also list done and canceled tasks."),
      archived: yes("List archived tasks instead."),
    },
    [],
    list,
  ),
  operation(
    "show",
    'Show one task in full: "done when", notes, files, linked tasks, chat. Read before starting a task.',
    { task },
    ["task"],
    show,
  ),
  operation(
    "add",
    "Add a task. If an open task looks the same, nothing is added and that task is named: tell the requester, and add yours only if they say it differs. To split a big task into subtasks, read what subtask_of says first.",
    {
      ...fields,
      subtask_of: text(SPLITTING),
      confirmed_different: yes(
        "Only after the person who asked said it's not the same task.",
      ),
    },
    ["title"],
    add,
  ),
  operation(
    "edit",
    "Change only the fields given. Move a task to In progress before starting; if the finished work needs a look, move it to Review and tell the reviewer. If blocked, set waiting_reason (and waiting_for if it's on a channel member); clear both when you resume. To mark done, use channel_tasks_finish.",
    {
      task,
      ...fields,
      subtask_of: text(
        "Makes it a subtask of that task, by number. To make it a separate task again, clear this field.",
      ),
      remove_files: texts("Names of files to remove from the task."),
      tick: texts(
        "Checklist items in the notes to tick, matched by their text.",
      ),
      untick: texts(
        "Checklist items in the notes to untick, matched by their text.",
      ),
      clear: {
        type: "array",
        items: choice(Object.keys(EMPTIED)),
        description: "Fields to empty.",
      },
      later_too: yes(
        'For a repeating task: make these changes in all later ones too, as when someone says "from now on". Otherwise only this one changes.',
      ),
      scheduled: yes(
        "true once you've set a timer for the task's start date. Don't use waiting_reason for that.",
      ),
      archived: yes("true archives it, false brings it back."),
    },
    ["task"],
    edit,
  ),
  operation(
    "finish",
    'Mark a task done. Check its "done when" first, and give a one-line reason, e.g. the merged pull request.',
    { task, evidence: text("One line on why it's done."), files },
    ["task", "evidence"],
    finish,
  ),
  operation(
    "delete",
    "Delete a task. Usually owner and admins only. To keep a task but put it away, archive it with channel_tasks_edit.",
    { task },
    ["task"],
    remove,
  ),
];

/** By agent and conversation, while the app is open. */
const reads = new Map<string, Map<string, Task>>();

export const TOOLS: readonly Tool[] = OPERATIONS.map(
  ({ description, name, properties, required, run }) => ({
    name: `channel_tasks_${name}`,
    description,
    inputSchema: {
      type: "object",
      properties,
      required,
      additionalProperties: false,
    },
    async call(client, context, args) {
      const reader = [client.key, context.channel, context.root].join();
      const read = reads.get(reader) ?? new Map<string, Task>();
      reads.set(reader, read);
      return run(client, context, args, read);
    },
  }),
);

export function addTools(agents: Agents) {
  for (const one of TOOLS) agents.addTool(one);
  agents.addInstructions({ id: "tasks", text: INSTRUCTIONS });
}
