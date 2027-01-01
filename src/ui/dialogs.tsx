/** New task, Permissions and the question before deleting a task. */
import * as React from "react";
import type { DeletedTask } from "../board.ts";
import { dayLabel, dayOf } from "../dates.ts";
import { againText, movedTo, repeating } from "../repeat.ts";
import { ACTIONS, type Action, type Audience } from "../roles.ts";
import { laneFor } from "../settings.ts";
import { seconds } from "../start.ts";
import { NEW_TASK, type Task, type TaskFields } from "../task.ts";
import {
  DueChoices,
  KindChoices,
  LabelChoices,
  LaneChoices,
  ModuleChoices,
  ParentChoices,
  PeopleChoices,
  PriorityChoices,
  quietLabel,
  StartChoices,
} from "./choices.tsx";
import { FieldLabel, type FieldName, FieldRow, useValues } from "./fields.tsx";
import { Icon, type IconName, KindMark } from "./icons.tsx";
import {
  isEnter,
  messageOf,
  UNDO_MS,
  useChanges,
  useMembers,
  usePage,
} from "./page.tsx";
import { RepeatChoices } from "./repeats.tsx";

export const Title = ({
  children,
  icon,
}: {
  children: string;
  icon: IconName;
}) => (
  <span className="cht cht-dialog-title">
    <Icon name={icon} size={18} />
    {children}
  </span>
);

/** A series with one day a week or month moves with its first task; without a
 * start it is none. */
const startingAt = (
  { due, repeat }: TaskFields,
  start: number | undefined,
): Partial<TaskFields> =>
  repeat && start
    ? repeating(movedTo(repeat, start), { due, start }, seconds())
    : { start, repeat: undefined };

export function NewTask({
  from,
  into,
  onClose,
}: {
  /** What the filters in use suggest. */
  from: Partial<TaskFields>;
  /** Which channel it goes to, where that can be chosen. */
  into?: React.ReactNode;
  onClose(): void;
}) {
  const { board, channel, openTask, state, today, ui, viewer } = usePage();
  const { attempt, tell } = useChanges();
  const [task, setTask] = React.useState<TaskFields>({ ...NEW_TASK, ...from });
  /** Whether the start is the person's own, not what a repeat gave it. */
  const [chosen, setChosen] = React.useState(false);
  const [quietly, setQuietly] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  /** Stays open, with the same choices, for the next task. */
  const [more, setMore] = React.useState(false);
  const title = React.useRef<HTMLInputElement>(null);
  const set = (change: Partial<TaskFields>) =>
    setTask((now) => ({ ...now, ...change }));
  // Lanes, labels, modules and people are the channel's own.
  const chosenFor = React.useRef(channel);
  if (chosenFor.current !== channel) {
    chosenFor.current = channel;
    set({
      lane: undefined,
      labels: [],
      module: undefined,
      parent: undefined,
      assignees: task.assignees.filter((pubkey) => state.roster.has(pubkey)),
    });
  }
  const lane = laneFor(state.lanes, { lane: task.lane, status: "open" });
  const valueFor = useValues();
  const row = (
    name: FieldName,
    choices: React.ReactNode,
    below?: React.ReactNode,
  ) => (
    <FieldRow below={below} choices={choices} name={name}>
      {valueFor(name, task)}
    </FieldRow>
  );
  const others = task.assignees.some((pubkey) => pubkey !== viewer);
  const add = async () => {
    setSaving(true);
    const added = await attempt(async () => {
      const made = await board.addTask({
        ...task,
        // With the due date chosen since.
        ...(task.repeat && repeating(task.repeat, task, seconds())),
        lane: lane.id,
        ...(task.start && { asked: seconds() }),
      });
      if (!quietly || task.start) tell(made, made.assignees);
      if (more) ui.toast({ message: `#${made.number} added.` });
      else openTask(made.id);
    });
    setSaving(false);
    if (added && !more) onClose();
    if (!added || !more) return;
    set({ title: "", notes: "" });
    title.current?.focus();
  };
  return (
    <ui.Dialog
      actions={
        <>
          <span className="cht cht-create-more">
            <ui.Switch
              checked={more}
              label="Create more"
              onCheckedChange={setMore}
            />
          </span>
          <ui.Button onClick={onClose} variant="subtle">
            Cancel
          </ui.Button>
          <ui.Button
            disabled={!task.title.trim()}
            loading={saving}
            onClick={() => void add()}
            variant="prominent"
          >
            Add task
          </ui.Button>
        </>
      }
      dismissOnOutsideClick={false}
      onOpenChange={(open) => open || onClose()}
      open
      title={<Title icon="task">New task</Title>}
    >
      <div className="cht cht-form">
        <input
          aria-label="Title"
          autoFocus
          className="cht-new-title"
          onChange={(event) => set({ title: event.target.value })}
          onKeyDown={(event) => {
            if (isEnter(event) && task.title.trim() && !saving) void add();
          }}
          placeholder="Title"
          ref={title}
          value={task.title}
        />
        <textarea
          aria-label="Notes"
          className="cht-new-notes"
          onChange={(event) => set({ notes: event.target.value })}
          placeholder="Notes"
          value={task.notes}
        />
        <div className="cht-new-fields">
          <div>
            {into ? (
              <div className="cht-field">
                <FieldLabel name="Channel" />
                <span className="cht-value">{into}</span>
              </div>
            ) : null}
            {row(
              "Lane",
              <LaneChoices
                onChange={(id) => set({ lane: id })}
                value={lane.id}
              />,
            )}
            {row(
              "Assigned to",
              <PeopleChoices
                onChange={(assignees) => set({ assignees })}
                value={task.assignees}
              />,
            )}
            {row(
              "Start date",
              <StartChoices
                due={task.due}
                onChange={(start) => {
                  setChosen(!!start);
                  set(startingAt(task, start));
                }}
                value={task.start}
              />,
            )}
            {row(
              "Due date",
              <DueChoices
                from={
                  task.start ? dayOf(new Date(task.start * 1000)) : undefined
                }
                onChange={(due) => set({ due })}
                value={task.due}
              />,
            )}
            {row(
              "Repeats",
              <RepeatChoices
                onChange={(rule) =>
                  set(
                    rule
                      ? repeating(rule, task, seconds(), { chosen })
                      : { repeat: undefined },
                  )
                }
                start={dayOf(new Date((task.start ?? seconds()) * 1000))}
                value={task.repeat}
              />,
              task.repeat ? (
                <p className="cht-again-on">{againText(task.repeat, today)}</p>
              ) : null,
            )}
          </div>
          <div>
            {row(
              "Type",
              <KindChoices
                onChoose={(kind) => set({ kind })}
                value={[task.kind]}
              />,
            )}
            {row(
              "Priority",
              <PriorityChoices
                onChoose={(priority) => set({ priority })}
                value={[task.priority]}
              />,
            )}
            {row(
              "Labels",
              <LabelChoices
                onChange={(labels) => set({ labels })}
                value={task.labels}
              />,
            )}
            {row(
              "Module",
              <ModuleChoices
                onChange={([id]) => set({ module: id })}
                value={task.module ? [task.module] : []}
              />,
            )}
            {row(
              "Subtask of",
              <ParentChoices
                onChange={(parent) => set({ parent })}
                value={task.parent}
              />,
            )}
            {others && !task.start ? (
              <div className="cht-field">
                <ui.Checkbox
                  checked={quietly}
                  label={quietLabel(state)}
                  onCheckedChange={setQuietly}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </ui.Dialog>
  );
}

const ACTION_NAME: Record<Action, string> = {
  addTasks: "Add tasks",
  editTasks: "Edit, move, assign and archive tasks",
  deleteTasks: "Delete tasks",
  editLabels: "Create and edit labels and modules",
  deleteLabels: "Delete labels and modules",
  changeLanes: "Add, change and delete lanes",
};

export function PermissionsDialog({ onClose }: { onClose(): void }) {
  const { board, state, ui } = usePage();
  const { attempt } = useChanges();
  const [chosen, setChosen] = React.useState<Partial<Record<Action, Audience>>>(
    {},
  );
  const [saving, setSaving] = React.useState(false);
  const save = async () => {
    setSaving(true);
    const saved = await attempt(() => board.setPermissions(chosen));
    setSaving(false);
    if (saved) onClose();
  };
  return (
    <ui.Dialog
      actions={
        <>
          <ui.Button onClick={onClose} variant="subtle">
            Cancel
          </ui.Button>
          <ui.Button
            loading={saving}
            onClick={() => void save()}
            variant="prominent"
          >
            Save
          </ui.Button>
        </>
      }
      description="Set task permissions for this channel. Guests can only view."
      dismissOnOutsideClick={false}
      onOpenChange={(open) => open || onClose()}
      open
      title={<Title icon="lock">Permissions</Title>}
    >
      <div className="cht">
        {ACTIONS.map((action) => (
          <div className="cht-permission" key={action}>
            <span>{ACTION_NAME[action]}</span>
            <ui.Select
              label={ACTION_NAME[action]}
              onValueChange={(audience) =>
                setChosen({ ...chosen, [action]: audience as Audience })
              }
              options={[
                { value: "everyone", label: "Everyone" },
                { value: "admins", label: "Owner and admins" },
              ]}
              value={chosen[action] ?? state.permissions[action]}
              variant="compact"
            />
          </div>
        ))}
        <p className="cht-hint">
          Rules apply to channel tasks only, other connected apps may bypass
          them.
        </p>
      </div>
    </ui.Dialog>
  );
}

const AWAY = [
  { value: "archived", label: "Archived" },
  { value: "deleted", label: "Deleted" },
] as const;

/** What is off the board, to bring back. */
export function ArchivedTasks({ onClose }: { onClose(): void }) {
  const { board, ui } = usePage();
  const [tab, setTab] = React.useState<string>("archived");
  const both = board.can("deleteTasks");
  return (
    <ui.Dialog
      onOpenChange={(open) => open || onClose()}
      open
      title={
        <Title icon="archive">
          {both ? "Archived / Deleted tasks" : "Archived tasks"}
        </Title>
      }
    >
      <div className="cht cht-away">
        {both ? (
          <ui.Tabs
            items={AWAY}
            label="Archived or deleted"
            onValueChange={setTab}
            value={tab}
            variant="capsule"
          />
        ) : null}
        <div className="cht-archived">
          {both && tab === "deleted" ? (
            <Deleted />
          ) : (
            <Archived onClose={onClose} />
          )}
        </div>
      </div>
    </ui.Dialog>
  );
}

function Archived({ onClose }: { onClose(): void }) {
  const { board, openTask, state, ui } = usePage();
  const { archive } = useChanges();
  const tasks = state.tasks
    .filter(({ archived }) => archived)
    .sort((a, b) => b.updatedAt - a.updatedAt);
  return (
    <>
      {tasks.map((task) => (
        <div className="cht-archived-task" key={task.id}>
          <button
            className="cht-found-task"
            onClick={() => {
              onClose();
              openTask(task.id);
            }}
            type="button"
          >
            <KindMark kind={task.kind} />
            <span className="cht-cut">
              #{task.number} {task.title}
            </span>
          </button>
          {board.can("editTasks") && !task.newer ? (
            <ui.Button
              onClick={() => void archive(task, false)}
              size="sm"
              variant="subtle"
            >
              Restore
            </ui.Button>
          ) : null}
        </div>
      ))}
      {tasks.length ? null : <p className="cht-hint">No archived tasks.</p>}
      {state.partial ? (
        <p className="cht-hint">
          This channel has too many tasks to show finished ones here.
        </p>
      ) : null}
    </>
  );
}

function Deleted() {
  const { board, today, ui } = usePage();
  const { attempt } = useChanges();
  const { person } = useMembers();
  const [tasks, setTasks] = React.useState<readonly DeletedTask[]>();
  const [error, setError] = React.useState<string>();
  const [restoring, setRestoring] = React.useState<string>();
  React.useEffect(() => {
    let left = false;
    board.deletedTasks().then(
      (found) => left || setTasks(found),
      (reason) => left || setError(messageOf(reason)),
    );
    return () => {
      left = true;
    };
  }, [board]);
  const restore = async ({ id, number }: Task) => {
    setRestoring(id);
    const done = await attempt(() => board.restoreTask(id));
    setRestoring(undefined);
    if (!done) return;
    setTasks((all) => all?.filter(({ task }) => task.id !== id));
    ui.toast({ message: `#${number} restored.` });
  };
  if (!tasks) return <p className="cht-hint">{error ?? "Loading…"}</p>;
  if (!tasks.length) return <p className="cht-hint">No deleted tasks.</p>;
  return tasks.map(({ at, by, task }) => (
    <div className="cht-archived-task" key={task.id}>
      <div className="cht-deleted-task">
        <KindMark kind={task.kind} />
        <span className="cht-cut">
          #{task.number} {task.title}
        </span>
        <small>
          {person(by).name} · {dayLabel(dayOf(new Date(at * 1000)), today)}
        </small>
      </div>
      <ui.Button
        disabled={!!restoring}
        loading={restoring === task.id}
        onClick={() => void restore(task)}
        size="sm"
        variant="subtle"
      >
        Restore
      </ui.Button>
    </div>
  ));
}

export function DeleteTask({ onClose, task }: { onClose(): void; task: Task }) {
  const { board, closeTask, ui } = usePage();
  const { attempt } = useChanges();
  const [pending, setPending] = React.useState(false);
  const remove = async () => {
    setPending(true);
    const done = await attempt(() => board.deleteTask(task.id));
    setPending(false);
    if (!done) return;
    closeTask(task.id);
    onClose();
    ui.toast({
      message: `#${task.number} deleted.`,
      duration: UNDO_MS,
      action: {
        label: "Undo",
        onClick: () => void attempt(() => board.restoreTask(task.id)),
      },
    });
  };
  return (
    <ui.AlertDialog
      actions={
        <>
          <ui.Button disabled={pending} onClick={onClose} variant="subtle">
            Cancel
          </ui.Button>
          <ui.Button
            loading={pending}
            onClick={() => void remove()}
            variant="destructive"
          >
            Delete
          </ui.Button>
        </>
      }
      description={`#${task.number} ${task.title}`}
      onOpenChange={(open) => open || onClose()}
      open
      pending={pending}
      title="Delete this task?"
    />
  );
}
