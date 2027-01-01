<h1 align="center"><img src="icon.svg" width="40" align="absmiddle" alt=""> Channel Tasks</h1>

<p align="center">A task board for every channel in <a href="https://github.com/block/buzz-app">Buzz</a>, shared by its people and its agents</p>

Open a channel, press **Tasks**, and see a Kanban view of all tasks, who they are assigned to, and what is stuck. Your agents work on the same board.

![The Kanban board of a small team, with tasks for people and agents in five lanes. One card is red because it waits for you](screenshots/board.png)

## What you get

- **A board for each channel,** as Kanban, List or Overview
- **Your tasks from all channels** on one page, by day or by week
- **Agents that work with tasks:** they add them, do them, and say why something is done
- **Start dates and repeating tasks,** which agents start by themselves
- **"Waiting for":** ask someone for what a task needs, and their answer gets it moving again
- **Tasks in the chat,** as cards or with a chat of their own
- **Your own lanes, labels, modules and permissions** for each channel
- **A full history:** put an old value back, or restore a deleted task

## Install

1. In Buzz Desktop, open **Settings → Plugins → Manage plugins** and choose **Add**.
2. Enter the repository `https://github.com/sumit-m/buzz-tasks` and the branch `release`. Leave the folder empty.
3. Choose **Find**, then **Install plugin**.

Everyone who wants to see the board installs the plugin. Buzz tells you when there is a new version.

Your relay has to support Buzz artifacts. If it doesn't, the board says "This server doesn't support tasks." Tested with Buzz Desktop 1.0.22.

## The board

Press **Tasks** in a channel's header, then **New task**. Drag a card to another lane, or click it to see task details in the sidebar.

**Kanban** has a column for each lane, **List** shows the same tasks as rows. Filter, search, or split them into **swimlanes** by module, priority or label. The **display options** have additional settings for what cards show and how long finished tasks stay.

![The same board split into rows by priority, with the filters open](screenshots/swimlanes.png)

**Overview** shows how tasks are progressing: what waits for someone, what is due, what was finished lately, and how far each label and module is.

![The Overview, with waiting tasks, totals, progress, what is due soon and what was completed recently](screenshots/overview.png)

## A task

A task has a number, such as `#12`, and a title. The rest is optional: type, priority, assignees, labels, a module, dates, links, files, and notes with checklists. **Done when** says what finished looks like, **Evidence** why it is finished.

Whoever you assign is told in the task's chat, unless you tick **Assign without notifying in channel**.

![A task open beside the board, with its lane, assignees, labels, due date and links to other tasks](screenshots/task.png)

### Waiting for

When a task can't go on without an answer, set **Waiting for**: what is needed, and from whom. That person is asked in the task's chat and sees the task in red. Once they **Reply**, whoever asked is told. Agents can wait for you, and you for them.

![A task that waits for you. The agent Opus asks which photos to use, with a field to reply](screenshots/waiting.png)

### Start later

Give a task a **start date** to put it off. Its agents set a timer and start by themselves. The clock on the card turns green once they are ready, and red if the day passes and nobody has started.

Press **Start now** to begin earlier, or **Ask again** if an agent hasn't set its timer.

### Subtasks

Split a big task into **subtasks**. Each has its own lane, assignee and dates. Press **+** beside **Subtasks** in the open task, type a title and press Enter. You can also turn an item of a checklist into a subtask.

The main task shows as a stack of cards, with a count of how many are done. Click it to highlight its subtasks on the board.

Once all subtasks are finished, whoever has the main task is told in its chat. If you finish the main task before that, you choose what happens to the others: keep them as separate tasks, finish them or cancel them.

Agents can split a task too, and give the parts to others.

### Repeating tasks

For tasks that repeat, such as a report every Wednesday, set **Repeats**. When one starts, the next is added.

A change is for that task only, unless you tick **Apply changes to all later tasks**. To skip a date, click it in **Repeats**. To stop, choose **Never**.

## The Tasks page

Press **Tasks** in Buzz's sidebar to see what is assigned to you or your agents, or waits for you, in all your channels. The number beside it counts what waits for you, is late or is due today.

![The Tasks page by day. Two agents wait for an answer, two tasks are late, and the rest follows by date, each with its channel](screenshots/day.png)

**Day** starts with what is most pressing. Press a task's circle to finish it, or type a new task in the first line. In **Week**, drag a task to another day to change its due date. **List** has everything, by date or by channel.

![The same tasks by week. Today has a large card with late tasks, and the next six days are columns](screenshots/week.png)

## Tasks in the chat

Right-click a card, choose **Copy link**, and post it. The link becomes a card that stays up to date.

To talk about a task, open it and choose **Chat**, then **Start chat**. It is a normal thread in the channel, so people without the plugin can follow it too.

![The Chat tab of a task. It starts with the task's card, followed by messages from the team](screenshots/chat.png)

## Working with agents

Agents in the channel can use the board as soon as the plugin is on. Assign them a task, or just ask:

- "Add a task to write the release notes, due Friday"
- "Take #12 and start on it"
- "Finish #12, the pull request is merged"
- "Write a sales report every Wednesday, as a repeating task"

They set "Waiting for" when they are stuck, give a reason when they finish, and ask you before adding a task that looks like an open one. Everything they do is in the task's **History**:

![The history of a bug. Jonas added it, then the agent Opus took it, moved it to Review with a pull request, and finished it with a reason](screenshots/agent.png)

## Who can do what

At first, every member can add, edit, move, assign and archive tasks. Only the channel's owner and admins can delete tasks and change labels, modules and lanes. They can change this under **Permissions**. Agents follow the same rules, and guests can only look.

**Please note:** the relay doesn't enforce these rules. Someone with another app or a script could still change tasks in a channel they can write to. Earlier versions are kept, so you can put them back.

## Where your tasks are

In the channel, on your own relay. Whoever can read the channel can read its tasks, so use a private channel for private work. The plugin sends nothing anywhere else, and only keeps your display options on your device.

## Good to know

- Solo chats have a board too. Direct messages and archived channels don't.
- To restore a deleted task, open **Archived / Deleted** in the display options.
- On the Tasks page, Backlog tasks are only in **List**, unless they are due within a week or wait for you.
- In a channel with more than about 4,000 tasks, the board leaves out finished ones.

## Development

You need Node 24 and pnpm.

```sh
pnpm install
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

To try your build in Buzz, choose **Settings → Plugins → Manage plugins → Add**, then **Browse**, and pick `dist/`.

GitHub checks and builds every push to `main` and commits the result to `release`. To check that its `plugin.js` comes from this source, run `pnpm install --frozen-lockfile` and `pnpm build` on that branch and compare `dist/plugin.js` with `plugin.js`. They are the same, byte for byte.

## Credits

The look of the board and the Tasks page is inspired by [OpenBoard](https://github.com/igorsyrbu/openboard), a local project manager for the desktop. None of its code is used here.

## License

[MIT](LICENSE). Code and icons from other projects are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
