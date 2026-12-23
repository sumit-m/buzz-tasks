/** New task, Permissions and the question before deleting a task. */
import * as React from "react";
import type { DeletedTask } from "../board.ts";
import { dayLabel, dayOf } from "../dates.ts";
import { isFound } from "../filters.ts";
import { RELATED } from "../history.ts";
import { RELATIONS, refOf, relationsOf } from "../relations.ts";
import { ACTIONS, type Action, type Audience } from "../roles.ts";
import { laneFor } from "../settings.ts";
import { NEW_TASK, type Task, type TaskFields } from "../task.ts";
import {
  DueChoices,
  KindChoices,
  LabelChoices,
  LaneChoices,
  ModuleChoices,
  PeopleChoices,
  PriorityChoices,
  QUIETLY,
} from "./choices.tsx";
import {
  Icon,
  type IconName,
  KIND_NAME,
  KindMark,
  LaneMark,
  PRIORITY_NAME,
  PriorityMark,
} from "./icons.tsx";
import {
  messageOf,
  UNDO_MS,
  useChanges,
  useMembers,
  useNames,
  usePage,
} from "./page.tsx";
import { Face } from "./parts.tsx";
import { Menu } from "./popover.tsx";

const Title = ({ children, icon }: { children: string; icon: IconName }) => (
  <span className="cht cht-dialog-title">
    <Icon name={icon} size={18} />
    {children}
  </span>
);

/** All fields stay on one row: long names give way first, then other values,
 * and a field not set keeps its name. */
const pillFor = (value: string | undefined) =>
  value === undefined
    ? "cht-pill cht-unset"
    : value.length > 12
      ? "cht-pill cht-named"
      : "cht-pill";

export function NewTask({
  from,
  onClose,
}: {
  /** What the filters in use suggest. */
  from: Partial<TaskFields>;
  onClose(): void;
}) {
  const { board, openTask, state, today, ui, viewer } = usePage();
  const { attempt, tell } = useChanges();
  const { person } = useMembers();
  const [task, setTask] = React.useState<TaskFields>({ ...NEW_TASK, ...from });
  const [quietly, setQuietly] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  /** Stays open, with the same choices, for the next task. */
  const [more, setMore] = React.useState(false);
  const title = React.useRef<HTMLInputElement>(null);
  const set = (change: Partial<TaskFields>) =>
    setTask((now) => ({ ...now, ...change }));
  const lane = laneFor(state.lanes, { lane: task.lane, status: "open" });
  const label = state.labels.find(({ id }) => id === task.labels[0]);
  const module = state.modules.find(({ id }) => id === task.module);
  const [first] = task.assignees;
  const others = task.assignees.some((pubkey) => pubkey !== viewer);
  const add = async () => {
    setSaving(true);
    const added = await attempt(async () => {
      const made = await board.addTask({ ...task, lane: lane.id });
      if (!quietly) tell(made, made.assignees);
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
            if (event.key === "Enter" && task.title.trim() && !saving)
              void add();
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
        <div className="cht-pills">
          <Menu
            className={pillFor(lane.name)}
            label={`Lane: ${lane.name}`}
            trigger={
              <>
                <LaneMark size={14} type={lane.type} />
                <span className="cht-cut">{lane.name}</span>
              </>
            }
          >
            <LaneChoices onChange={(id) => set({ lane: id })} value={lane.id} />
          </Menu>
          <Menu
            className={first ? "cht-pill cht-named" : "cht-pill cht-unset"}
            label="Assigned to"
            trigger={
              first ? (
                <>
                  <Face person={person(first)} />
                  <span className="cht-cut">
                    {task.assignees.length > 1
                      ? `${task.assignees.length} members`
                      : person(first).name}
                  </span>
                </>
              ) : (
                <>
                  <Icon name="user" size={14} />
                  Assign
                </>
              )
            }
          >
            <PeopleChoices
              onChange={(assignees) => set({ assignees })}
              value={task.assignees}
            />
          </Menu>
          <Menu
            className="cht-pill"
            label={`Type: ${KIND_NAME[task.kind]}`}
            trigger={
              <>
                <KindMark kind={task.kind} size={14} />
                <span className="cht-cut">{KIND_NAME[task.kind]}</span>
              </>
            }
          >
            <KindChoices
              onChoose={(kind) => set({ kind })}
              value={[task.kind]}
            />
          </Menu>
          <Menu
            className="cht-pill"
            label={`Priority: ${PRIORITY_NAME[task.priority]}`}
            trigger={
              <>
                <PriorityMark priority={task.priority} size={14} />
                <span className="cht-cut">
                  {task.priority === "none"
                    ? "Priority"
                    : PRIORITY_NAME[task.priority]}
                </span>
              </>
            }
          >
            <PriorityChoices
              onChoose={(priority) => set({ priority })}
              value={[task.priority]}
            />
          </Menu>
          <Menu
            className={pillFor(label?.name)}
            label="Labels"
            trigger={
              <>
                <Icon name="tag" size={14} />
                <span className="cht-cut">
                  {task.labels.length > 1
                    ? `${task.labels.length} labels`
                    : (label?.name ?? "Labels")}
                </span>
              </>
            }
          >
            <LabelChoices
              onChange={(labels) => set({ labels })}
              value={task.labels}
            />
          </Menu>
          <Menu
            className={pillFor(module?.name)}
            label="Module"
            trigger={
              <>
                <Icon name="module" size={14} />
                <span className="cht-cut">{module?.name ?? "Module"}</span>
              </>
            }
          >
            <ModuleChoices
              onChange={([id]) => set({ module: id })}
              value={task.module ? [task.module] : []}
            />
          </Menu>
          <Menu
            className={pillFor(task.due)}
            label="Due date"
            trigger={
              <>
                <Icon name="calendar" size={14} />
                <span className="cht-cut">
                  {task.due ? dayLabel(task.due, today) : "Due date"}
                </span>
              </>
            }
          >
            <DueChoices onChange={(due) => set({ due })} value={task.due} />
          </Menu>
        </div>
        {others ? (
          <ui.Checkbox
            checked={quietly}
            label={QUIETLY}
            onCheckedChange={setQuietly}
          />
        ) : null}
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

const RESULTS = 8;
const LINK_KINDS = [
  { value: "address", label: "Link" },
  ...RELATIONS.map((kind) => ({ value: kind, label: RELATED[kind] })),
];

/** To an address, or to another task of the channel. */
export function LinkDialog({ onClose, task }: { onClose(): void; task: Task }) {
  const { state, ui } = usePage();
  const { edit } = useChanges();
  const names = useNames();
  const [kind, setKind] = React.useState("address");
  const [address, setAddress] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [other, setOther] = React.useState<string>();
  const [saving, setSaving] = React.useState(false);
  const relation = RELATIONS.find((name) => name === kind);
  const ref = refOf(address);
  const found = state.tasks
    .filter(
      (one) => one.id !== task.id && !one.archived && isFound(one, search),
    )
    .slice(0, RESULTS);
  const ready = relation ? !!other : !!ref;
  const add = async () => {
    // What was saved since the dialog opened stays.
    const now = state.tasks.find(({ id }) => id === task.id) ?? task;
    setSaving(true);
    const saved =
      relation && other
        ? relationsOf(now, state.tasks).some(
            (one) => one.kind === relation && one.task === other,
          ) ||
          (await edit(now, {
            links: [...now.links, { kind: relation, task: other }],
          }))
        : !ref ||
          now.refs.some(({ key }) => key === ref.key) ||
          (await edit(now, { refs: [...now.refs, ref] }));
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
            disabled={!ready}
            loading={saving}
            onClick={() => void add()}
            variant="prominent"
          >
            Add link
          </ui.Button>
        </>
      }
      dismissOnOutsideClick={false}
      onOpenChange={(open) => open || onClose()}
      open
      title={<Title icon="link">{`Add link to #${task.number}`}</Title>}
    >
      <div className="cht cht-form">
        <ui.Select
          label="Kind"
          onValueChange={setKind}
          options={LINK_KINDS}
          value={kind}
          variant="field"
        />
        {relation ? (
          <>
            <input
              aria-label="Search tasks"
              className="cht-input cht-search"
              onChange={(event) => {
                setSearch(event.target.value);
                setOther(undefined);
              }}
              placeholder="Search tasks"
              value={search}
            />
            <div className="cht-found">
              {found.map((one) => (
                <button
                  aria-pressed={one.id === other}
                  className="cht-found-task"
                  key={one.id}
                  onClick={() => setOther(one.id)}
                  type="button"
                >
                  <KindMark kind={one.kind} />
                  <span className="cht-cut">{names.task(one.id)}</span>
                </button>
              ))}
              {found.length ? null : (
                <p className="cht-hint">No task matches.</p>
              )}
            </div>
          </>
        ) : (
          <>
            <input
              aria-label="Address"
              className="cht-input"
              onChange={(event) => setAddress(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && ready && !saving) void add();
              }}
              placeholder="https://… or buzz://…"
              value={address}
            />
            <p className="cht-hint">
              A web address, or a Buzz link to a message, commit, review or
              file.
            </p>
          </>
        )}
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
          {both ? "Archived and deleted tasks" : "Archived tasks"}
        </Title>
      }
    >
      <div className="cht cht-archived">
        {both ? (
          <ui.Tabs
            items={AWAY}
            label="Archived or deleted"
            onValueChange={setTab}
            size="sm"
            value={tab}
            variant="segmented"
          />
        ) : null}
        {both && tab === "deleted" ? (
          <Deleted />
        ) : (
          <Archived onClose={onClose} />
        )}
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
      {tasks.length ? null : <p className="cht-hint">Nothing archived.</p>}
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
  if (!tasks.length) return <p className="cht-hint">Nothing deleted.</p>;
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
