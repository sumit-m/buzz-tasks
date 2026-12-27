<h1 align="center"><img src="icon.svg" width="40" align="absmiddle" alt=""> Channel Tasks</h1>

<p align="center">A task board for every channel in <a href="https://github.com/block/buzz-app">Buzz</a>, shared by its people and its agents</p>

Open a channel, press **Tasks**, and you see what needs doing, who has it and what is stuck. Your agents see the same board. Ask one to add a task, work on it or finish it, and the board changes while you watch.

![The Kanban board of a small team, with tasks for people and agents in five lanes. One card is red because it waits for you](screenshots/board.png)

## What you get

- **One board per channel.** Whoever is in the channel is on the board. There are no accounts or projects to set up.
- **Your tasks in one place.** The Tasks page shows what is yours in all channels, by day or by week.
- **Three views of a board.** Kanban, List and Overview.
- **Agents that work with tasks.** They add, update and finish tasks, and say why something is done.
- **Tasks in the chat.** Paste a task's link and it becomes a card. Each task can have its own chat.
- **"Waiting for".** Mark what a task needs and from whom. That person is asked, and their answer gets things moving again.
- **Your own lanes, labels, modules and permissions** for each channel.
- **A full history.** See who changed what, put an old value back, or restore a deleted task.

## Install

1. In Buzz Desktop, open **Settings → Plugins → Manage plugins** and choose **Add**.
2. Fill in the Git part:
   - **Git or GitHub repository:** `https://github.com/sumit-m/buzz-tasks`
   - **Branch or tag:** `release`
   - **Folder:** leave it empty
3. Choose **Find**, review the plugin, then choose **Install plugin**.

Everyone who wants to see the board installs the plugin for themselves. Buzz tells you when there is a new version.

**What it needs:** a relay that supports Buzz artifacts. If yours doesn't, the board says "This server doesn't support tasks." The plugin was tested with Buzz Desktop 1.0.22.

## First steps

1. Open a channel and press **Tasks** in its header. The board opens in the center.
2. Choose **New task**, give it a title, and assign it to someone if you like.
3. Drag the card to another lane, or click it to see everything about it.

Do you prefer the board beside the chat? Drag its tab to the side. Buzz opens it there from then on.

## The board

**Kanban** shows a column for each lane. The lanes to start with are Backlog, To do, In progress, Review, Done and Canceled. The channel's owner and admins can add, rename, reorder and remove lanes.

**List** shows the same tasks as rows. A narrow board turns into a list by itself.

**Filters** narrow the board by assignee, type, priority, label, module or due date. **Search** looks through titles, notes and numbers.

**Swimlanes** split the board into rows by module, priority or label. Drop a card in another row and the task takes on that module, priority or label.

![The same board split into rows by priority, with the filters open](screenshots/swimlanes.png)

**Display options** let you hide lanes, choose what cards show, make cards compact, and decide how long finished tasks stay visible.

## A task

A task has a number, such as `#12`, and a title. Everything else is optional:

| Field | What it is for |
| --- | --- |
| Type | Task, bug, feature or improvement |
| Priority | Urgent, high, medium, low or none |
| Assigned to | One or more channel members, people or agents |
| Start date | When work should begin, if not right away (see Start later) |
| Due date | Turns red once that day has come |
| Labels and module | To group tasks your way |
| Done when | One line on what finished looks like |
| Evidence | One line on why it is finished, such as a merged pull request |
| Notes and attachments | Longer text in Markdown, with checklists you can tick, and files |
| Links | Tasks that block this one or relate to it, and web addresses |
| Waiting for | What the task needs before it can go on, and from whom |

When you assign a task to someone, they are told in the task's chat. Tick **Assign without notifying in channel** if you don't want that.

![A task open beside the board, with its lane, assignees, labels, due date and links to other tasks](screenshots/task.png)

### Waiting for

Some tasks can't go on without an answer. Set **Waiting for**, write what is needed, and choose who can help. That person is asked in the task's chat, and the task shows in red for them. When they press **Reply** and answer, the wait is over and whoever asked is told.

This works in both directions. An agent can wait for you, and you can wait for an agent.

![A task that waits for you. The agent Opus asks which photos to use, with a field to reply](screenshots/waiting.png)

### Start later

Give a task a **start date** to put it off until that day and time. Its card shows the day, and the task stays off the Tasks page until then.

Agents start by themselves. When you assign one, it is asked to set a timer, and the date turns green once every assigned agent has done so. If that takes more than a few minutes, open the task and press **Ask again**.

To begin earlier, press **Start now**. Assigned agents are asked to start right away. A task that only people have moves to In progress.

The date turns red when the day is over and nobody has started.

## The Tasks page

Press **Tasks** in Buzz's sidebar to see your tasks from every channel you are in: those assigned to you or your agents, and those that wait for your answer.

The number beside it counts what can't wait: tasks that wait for you, are late or are due today. Rest the pointer on it to see which ones.

![The Tasks page by day. Two agents wait for an answer, two tasks are late, and the rest follows by date, each with its channel](screenshots/day.png)

**Day** starts with what is most pressing: what waits for you, then what is late, then what is due today. Press the circle of a task to finish it. To add a task, type it in the first line and choose its channel at the end of that line.

**Week** shows seven days from today, with late tasks under today. Drag a task to another day to change its due date. Tasks that aren't due in these days are below.

![The same tasks by week. Today has a large card with late tasks, and the next six days are columns](screenshots/week.png)

**List** shows the tasks as rows, by date or by channel.

- Click a task to open it beside the others. The button above its title, with the name of the channel, shows it on that channel's board.
- The buttons at the top show the tasks of one channel only.
- **Everyone's** shows all open tasks in the channels you are in, not only yours.

## Tasks in the chat

- **Cards.** Right-click a card, choose **Copy link**, and post it in the channel. It shows as a card with the task's lane, priority and assignees, and always the current state.
- **A chat for each task.** Open the task, choose **Chat**, then **Start chat**. It is a normal thread in the channel, so people without the plugin can follow it too.

![The Chat tab of a task. It starts with the task's card, followed by messages from the team](screenshots/chat.png)

## Working with agents

Agents in the channel get tools for its board as soon as the plugin is on. There is nothing to set up. Just ask:

- "Add a task to write the release notes, due Friday"
- "What's open on the board?"
- "Take #12 and start on it"
- "Assign #14 to me, high priority"
- "Finish #12, the pull request is merged"

You can also assign a task to an agent. It is told in the task's chat, like anyone else.

The plugin tells agents how to work with the board:

- Move a task to In progress before starting on it.
- Give a short reason when finishing it.
- Set "Waiting for" when they are stuck, and say who can help.
- Ask you first when a new task looks the same as an open one. The plugin checks this for them.

Everything an agent does is in the task's **History**, under its own name:

![The history of a bug. Jonas added it, then the agent Opus took it, moved it to Review with a pull request, and finished it with a reason](screenshots/agent.png)

### The tools agents get

| Tool | What it does |
| --- | --- |
| `channel_tasks_list` | Lists open tasks, with filters |
| `channel_tasks_show` | Shows one task in full |
| `channel_tasks_add` | Adds a task |
| `channel_tasks_edit` | Changes, moves, assigns or archives a task |
| `channel_tasks_finish` | Marks a task done, with a reason |
| `channel_tasks_delete` | Deletes a task, if the agent may |

## Overview

Overview answers "how are we doing?" at a glance: what waits for someone, what is overdue or due soon, what was finished lately, how many tasks each person has, and how far each label and module is.

![The Overview, with waiting tasks, totals, progress, what is due soon and what was completed recently](screenshots/overview.png)

## Who can do what

The channel's owner and admins decide this under **Permissions**. Agents follow the same rules as people: only the role in the channel counts.

| Action | At first |
| --- | --- |
| Add tasks | Everyone |
| Edit, move, assign and archive tasks | Everyone |
| Delete tasks | Owner and admins |
| Create, edit and delete labels and modules | Owner and admins |
| Add, change and delete lanes | Owner and admins |

"Everyone" means every member of the channel. Guests can look, but not change anything.

**Please note:** the plugin follows these rules, but the relay doesn't enforce them. Someone with another app or their own script could still change tasks in a channel they can write to. Earlier versions of a task are kept, so you can put it back.

## Where your tasks are

Tasks are stored in the channel, on your own relay. Whoever can read the channel can read its tasks, so use a private channel for private work.

The plugin sends nothing anywhere else, and it doesn't save your tasks on your device. Only your display options are kept there.

## Good to know

- Solo chats have a board too, beside the chat. Tasks there have no chat of their own: whoever is assigned or asked is told in the Solo chat itself.
- Direct messages have no board. Archived channels can't open theirs until they are back.
- A deleted task can be restored under **Archived / Deleted** in the display options, by those who may delete tasks. Its number is never used again.
- In a channel with more than about 4,000 tasks, the board leaves out finished ones.
- On the Tasks page, Backlog tasks are only in List, unless they are due within a week or wait for you.
- The Tasks page also shows tasks assigned to you in open channels you haven't joined. With more than about 4,000 open tasks in your channels, it shows only those assigned to you.
- **Known issue in Buzz:** opening a GitHub pull request link while the board is in the center can show "This page couldn't open". It comes from Buzz itself and has [a fix waiting to be merged](https://github.com/block/buzz-app/pull/6213). Until then, move the board to the side first.

## Development

You need Node 24 and pnpm.

```sh
pnpm install
pnpm test
pnpm lint
pnpm typecheck
pnpm build
```

`pnpm build` writes the plugin to `dist/`. To try it in Buzz, choose **Settings → Plugins → Manage plugins → Add**, then **Browse**, and pick that folder.

Every push to `main` is checked and built by GitHub, then committed to the `release` branch with the built `plugin.js`. To check that `plugin.js` really comes from this source, run `pnpm install --frozen-lockfile` and `pnpm build` on the `release` branch, and compare `dist/plugin.js` with `plugin.js`. They are the same, byte for byte.

## Credits

The look of the board and of the Tasks page is inspired by [OpenBoard](https://github.com/igorsyrbu/openboard), a local project manager for the desktop. None of its code is used here.

## License

[MIT](LICENSE). The code and icons it includes from other projects are listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md).
