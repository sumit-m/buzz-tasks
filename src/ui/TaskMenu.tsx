/** What can be done with a task: its panel's menu and a right click. */
import * as React from "react";
import { dayOf } from "../dates.ts";
import { linkTo } from "../links.ts";
import { isUnfinished, laneFor } from "../settings.ts";
import { isDeferred } from "../start.ts";
import type { Task } from "../task.ts";
import {
  AssignChoices,
  DueChoices,
  KindChoices,
  LabelChoices,
  LaneChoices,
  ModuleChoices,
  ParentChoices,
  PriorityChoices,
  StartChoicesOf,
} from "./choices.tsx";
import { FIELDS, type FieldName } from "./fields.tsx";
import { useChanges, usePage } from "./page.tsx";
import { MenuItem, MenuLine } from "./popover.tsx";
import { RepeatChoicesOf } from "./repeats.tsx";

export function FieldChoices({
  field,
  task,
}: {
  field: FieldName;
  task: Task;
}) {
  const { state } = usePage();
  const { edit } = useChanges();
  switch (field) {
    case "Lane":
      return (
        <LaneChoices
          onChange={(lane) => void edit(task, { lane })}
          value={laneFor(state.lanes, task).id}
        />
      );
    case "Assigned to":
      return <AssignChoices task={task} />;
    case "Priority":
      return (
        <PriorityChoices
          onChoose={(priority) => void edit(task, { priority })}
          value={[task.priority]}
        />
      );
    case "Type":
      return (
        <KindChoices
          onChoose={(kind) => void edit(task, { kind })}
          value={[task.kind]}
        />
      );
    case "Labels":
      return (
        <LabelChoices
          onChange={(labels) => void edit(task, { labels })}
          value={task.labels}
        />
      );
    case "Module":
      return (
        <ModuleChoices
          onChange={([module]) => void edit(task, { module })}
          value={task.module ? [task.module] : []}
        />
      );
    case "Subtask of":
      return (
        <ParentChoices
          onChange={(parent) => void edit(task, { parent })}
          task={task}
          value={task.parent}
        />
      );
    case "Start date":
      return <StartChoicesOf task={task} />;
    case "Due date":
      return (
        <DueChoices
          from={
            isDeferred(task, state.lanes)
              ? dayOf(new Date(task.start * 1000))
              : undefined
          }
          onChange={(due) => void edit(task, { due })}
          value={task.due}
        />
      );
    case "Repeats":
      return <RepeatChoicesOf task={task} />;
  }
}

/** One of the panel's own, for what takes more than a choice. */
export type Form = "link" | "subtask" | "waiting";
/** Opens the dialog, or the field, for something to do with a task. */
export type Ask = (what: "delete" | "rename" | Form, task: Task) => void;

/** What the panel has no control for; the rest is beside it. */
export function TaskActions({ onAsk, task }: { onAsk: Ask; task: Task }) {
  const { board, channel } = usePage();
  const { archive, copy } = useChanges();
  const mayArchive = board.can("editTasks") && !task.newer;
  const mayDelete = board.can("deleteTasks");
  return (
    <>
      <MenuItem
        icon="link"
        onSelect={() =>
          void copy(linkTo({ channel, task: task.id }), "Link copied.")
        }
      >
        Copy link
      </MenuItem>
      {task.number ? (
        <MenuItem
          icon="copy"
          onSelect={() =>
            void copy(`#${task.number}`, `#${task.number} copied.`)
          }
        >
          Copy ID
        </MenuItem>
      ) : null}
      {mayArchive || mayDelete ? <MenuLine /> : null}
      {mayArchive ? (
        <MenuItem
          icon={task.archived ? "restore" : "archive"}
          onSelect={() => void archive(task, !task.archived)}
        >
          {task.archived ? "Restore" : "Archive"}
        </MenuItem>
      ) : null}
      {mayDelete ? (
        <MenuItem
          icon="trash"
          onSelect={() => onAsk("delete", task)}
          tone="danger"
        >
          Delete task
        </MenuItem>
      ) : null}
    </>
  );
}

/** A right click's: also what the panel would have, as it may be closed. */
export function TaskMenu({ onAsk, task }: { onAsk: Ask; task: Task }) {
  const { board, families, openTask, state } = usePage();
  const { startNow } = useChanges();
  const [field, setField] = React.useState<FieldName>();
  if (field)
    return (
      <>
        <MenuItem icon="back" keepOpen onSelect={() => setField(undefined)}>
          {field}
        </MenuItem>
        <MenuLine />
        <FieldChoices field={field} task={task} />
      </>
    );
  const mayEdit = board.can("editTasks") && !task.newer;
  const isSplit = families.partsOf(task.id).length > 0;
  return (
    <>
      <MenuItem icon="task" onSelect={() => openTask(task.id)}>
        Open
      </MenuItem>
      {mayEdit ? (
        <>
          {isDeferred(task, state.lanes) ? (
            <MenuItem icon="play" onSelect={() => void startNow(task)}>
              Start now
            </MenuItem>
          ) : null}
          <MenuItem icon="pencil" onSelect={() => onAsk("rename", task)}>
            Rename
          </MenuItem>
          {board.can("addTasks") && !families.parentOf(task.id) ? (
            <MenuItem icon="stack" onSelect={() => onAsk("subtask", task)}>
              Add subtask
            </MenuItem>
          ) : null}
          <MenuItem icon="plus" onSelect={() => onAsk("link", task)}>
            Add link
          </MenuItem>
          {isUnfinished(laneFor(state.lanes, task)) ? (
            <MenuItem icon="hourglass" onSelect={() => onAsk("waiting", task)}>
              Waiting for
            </MenuItem>
          ) : null}
          <MenuLine />
          {FIELDS.filter((name) => !isSplit || name !== "Subtask of").map(
            (name) => (
              <MenuItem key={name} more onSelect={() => setField(name)}>
                {name}
              </MenuItem>
            ),
          )}
        </>
      ) : null}
      <MenuLine />
      <TaskActions onAsk={onAsk} task={task} />
    </>
  );
}
