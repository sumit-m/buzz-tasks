/** What a task's fields can be set to, as the inside of a menu: the same in
 * the panel, a right click, New task and the filters. */
import * as React from "react";
import type { BoardState } from "../board.ts";
import {
  addDays,
  addMonths,
  clockOf,
  dayOf,
  longDay,
  momentAt,
  monthDays,
  monthLabel,
  START_CLOCK,
  WEEKDAYS,
} from "../dates.ts";
import { isFound, toggled } from "../filters.ts";
import { DUES, type Due } from "../overview.ts";
import {
  COLORS,
  type Label,
  laneFor,
  type Module,
  sameName,
} from "../settings.ts";
import { isDeferred, seconds } from "../start.ts";
import { isOpen, notPartOf } from "../subtasks.ts";
import {
  KINDS,
  type Kind,
  PRIORITIES,
  type Priority,
  type Task,
} from "../task.ts";
import {
  Icon,
  KIND_NAME,
  KindMark,
  LaneMark,
  PRIORITY_NAME,
  PriorityMark,
} from "./icons.tsx";
import { isEnter, useChanges, useMembers, usePage } from "./page.tsx";
import { Face, LabelDot } from "./parts.tsx";
import { MenuItem, MenuLine, MenuTitle, useCloseMenu } from "./popover.tsx";

type Choice<T> = Readonly<{ value: T; onChange(value: T): void }>;
type Choices<T> = Readonly<{
  value: readonly T[];
  onChange(value: readonly T[]): void;
}>;

export function LaneChoices({ onChange, value }: Choice<string | undefined>) {
  const { lanes } = usePage().state.lanes;
  return lanes.map((lane) => (
    <MenuItem
      checked={lane.id === value}
      key={lane.id}
      onSelect={() => onChange(lane.id)}
    >
      <LaneMark type={lane.type} />
      {lane.name}
    </MenuItem>
  ));
}

export const KindChoices = ({
  keepOpen,
  onChoose,
  value,
}: {
  keepOpen?: boolean;
  onChoose(kind: Kind): void;
  value: readonly Kind[];
}) =>
  KINDS.map((kind) => (
    <MenuItem
      checked={value.includes(kind)}
      keepOpen={!!keepOpen}
      key={kind}
      onSelect={() => onChoose(kind)}
    >
      <KindMark kind={kind} />
      {KIND_NAME[kind]}
    </MenuItem>
  ));

export const PriorityChoices = ({
  keepOpen,
  onChoose,
  value,
}: {
  keepOpen?: boolean;
  onChoose(priority: Priority): void;
  value: readonly Priority[];
}) =>
  PRIORITIES.map((priority) => (
    <MenuItem
      checked={value.includes(priority)}
      keepOpen={!!keepOpen}
      key={priority}
      onSelect={() => onChoose(priority)}
    >
      <PriorityMark priority={priority} />
      {PRIORITY_NAME[priority]}
    </MenuItem>
  ));

const Search = ({
  className = "cht-input cht-search",
  onChange,
  onEnter,
  placeholder,
  value,
}: {
  className?: string;
  onChange(text: string): void;
  onEnter?(): void;
  placeholder: string;
  value: string;
}) => (
  <input
    aria-label={placeholder}
    className={className}
    onChange={(event) => onChange(event.target.value)}
    onKeyDown={(event) => {
      if (!isEnter(event)) return;
      event.preventDefault();
      onEnter?.();
    }}
    placeholder={placeholder}
    value={value}
  />
);
const includes = (name: string, search: string) =>
  name.toLowerCase().includes(search.trim().toLowerCase());

/** The channel's people and agents. As a filter, "" stands for nobody. */
export function PeopleChoices({
  filter,
  myself = filter ? "Me" : "Assign to me",
  onChange,
  value,
}: Choices<string> & { filter?: boolean; myself?: string }) {
  const { viewer } = usePage();
  const { members } = useMembers();
  const [search, setSearch] = React.useState("");
  const found = members.filter(({ name }) => includes(name, search));
  const others = found.filter(({ pubkey }) => pubkey !== viewer);
  const me = members.find(({ pubkey }) => pubkey === viewer);
  const item = (person: (typeof members)[number], text = person.name) => (
    <MenuItem
      checked={value.includes(person.pubkey)}
      keepOpen
      key={person.pubkey}
      onSelect={() => onChange(toggled(value, person.pubkey))}
    >
      <Face person={person} />
      <span className="cht-cut">{text}</span>
    </MenuItem>
  );
  const group = (title: string, people: typeof members) =>
    people.length ? (
      <React.Fragment key={title}>
        <MenuTitle>{title}</MenuTitle>
        {people.map((person) => item(person))}
      </React.Fragment>
    ) : null;
  return (
    <>
      <Search
        onChange={setSearch}
        placeholder="Search members"
        value={search}
      />
      {me && found.includes(me) ? item(me, myself) : null}
      {filter && !search ? (
        <MenuItem
          checked={value.includes("")}
          icon="user"
          keepOpen
          onSelect={() => onChange(toggled(value, ""))}
        >
          Unassigned
        </MenuItem>
      ) : null}
      {others.length ? <MenuLine /> : null}
      {group(
        "People",
        others.filter(({ agent }) => !agent),
      )}
      {group(
        "Agents",
        others.filter(({ agent }) => agent),
      )}
      {found.length ? null : <MenuTitle>No one by that name</MenuTitle>}
    </>
  );
}

/** Whoever was added is told in the channel once the menu closes, all in one
 * message, unless the box is ticked by then. */
export function AssignChoices({ task }: { task: Task }) {
  const { state, ui } = usePage();
  const { edit, tell } = useChanges();
  const [quietly, setQuietly] = React.useState(false);
  // Its agents have to hear of it to set their timers.
  const deferred = isDeferred(task, state.lanes);
  const before = React.useRef(task.assignees);
  const latest = React.useRef(() => {});
  latest.current = () => {
    if (!quietly || deferred)
      tell(
        task,
        task.assignees.filter((one) => !before.current.includes(one)),
      );
  };
  React.useEffect(() => () => latest.current(), []);
  return (
    <>
      <PeopleChoices
        onChange={(assignees) =>
          void edit(task, { assignees, ...(deferred && { asked: seconds() }) })
        }
        value={task.assignees}
      />
      {deferred ? null : (
        <>
          <MenuLine />
          <div className="cht-box">
            <ui.Checkbox
              checked={quietly}
              label={quietLabel(state)}
              onCheckedChange={setQuietly}
            />
          </div>
        </>
      )}
    </>
  );
}
export const quietLabel = ({ solo }: BoardState) =>
  `Assign without notifying in ${solo ? "chat" : "channel"}`;

const PARENTS = 8;
/** The unfinished tasks that `task`, or a new one, can be a subtask of. */
export function ParentChoices({
  onChange,
  task,
  value,
}: Choice<string | undefined> & { task?: Task }) {
  const { families, openTask, state } = usePage();
  const [search, setSearch] = React.useState("");
  const close = useCloseMenu();
  const parent = state.tasks.find(({ id }) => id === value);
  const found = state.tasks
    .filter(
      (other) =>
        other.id !== value &&
        isOpen(other, state.lanes) &&
        !notPartOf(task, other, families) &&
        isFound(other, search),
    )
    .slice(0, PARENTS);
  const choose = (id: string | undefined) => {
    onChange(id);
    close();
  };
  return (
    <>
      <Search
        onChange={setSearch}
        onEnter={() => {
          if (search.trim() && found[0]) choose(found[0].id);
        }}
        placeholder="Search tasks"
        value={search}
      />
      {task && parent ? (
        <MenuItem icon="task" onSelect={() => openTask(parent.id)}>
          Open #{parent.number}
        </MenuItem>
      ) : null}
      <MenuItem checked={!parent} onSelect={() => onChange(undefined)}>
        None
      </MenuItem>
      <MenuLine />
      {parent ? (
        <MenuItem checked onSelect={() => {}}>
          <KindMark kind={parent.kind} />
          <span className="cht-cut">
            #{parent.number} {parent.title}
          </span>
        </MenuItem>
      ) : null}
      {found.map((other) => (
        <MenuItem
          checked={false}
          key={other.id}
          onSelect={() => onChange(other.id)}
        >
          <KindMark kind={other.kind} />
          <span className="cht-cut">
            #{other.number} {other.title}
          </span>
        </MenuItem>
      ))}
      {found.length || parent ? null : <MenuTitle>No matching tasks</MenuTitle>}
    </>
  );
}

type Named = Label | Module;
type NamedKind = "label" | "module";

function EditNamed({
  item,
  kind,
  onDone,
}: {
  item: Named;
  kind: NamedKind;
  onDone(): void;
}) {
  const { board, state, ui } = usePage();
  const { attempt } = useChanges();
  const [name, setName] = React.useState(item.name);
  const module = "description" in item ? item : undefined;
  const [description, setDescription] = React.useState(
    module?.description ?? "",
  );
  const [deleting, setDeleting] = React.useState(false);
  const uses = state.tasks.filter((task) =>
    kind === "label" ? task.labels.includes(item.id) : task.module === item.id,
  ).length;
  const save = async () => {
    const same =
      name.trim() === item.name &&
      (!module || description.trim() === module.description);
    const saved =
      same ||
      (await attempt(() =>
        module
          ? board.editModule(item.id, { name, description: description.trim() })
          : board.editLabel(item.id, { name }),
      ));
    if (saved) onDone();
  };
  const remove = () =>
    attempt(() =>
      kind === "label"
        ? board.deleteLabel(item.id)
        : board.deleteModule(item.id),
    ).then((done) => done && onDone());
  if (deleting)
    return (
      <div className="cht-ask">
        <p>
          Delete {item.name}?{" "}
          {uses
            ? `${uses === 1 ? "1 task uses" : `${uses} tasks use`} this ${kind}. ${uses === 1 ? "The task stays" : "They stay"}, but without it.`
            : "No task uses it."}
        </p>
        <ui.Button
          onClick={() => setDeleting(false)}
          size="sm"
          variant="subtle"
        >
          Cancel
        </ui.Button>
        <ui.Button
          onClick={() => void remove()}
          size="sm"
          variant="destructive"
        >
          Delete
        </ui.Button>
      </div>
    );
  return (
    <>
      <MenuItem icon="back" keepOpen onSelect={onDone}>
        Edit {kind}
      </MenuItem>
      <Search
        className="cht-input"
        onChange={setName}
        onEnter={() => void save()}
        placeholder="Name"
        value={name}
      />
      {"color" in item ? (
        <div className="cht-colors">
          {COLORS.map((color) => (
            <button
              aria-label={color}
              aria-pressed={color === item.color}
              data-color={color}
              key={color}
              onClick={() =>
                void attempt(() => board.editLabel(item.id, { color }))
              }
              type="button"
            />
          ))}
        </div>
      ) : null}
      {module ? (
        <textarea
          aria-label="Description"
          className="cht-input cht-description"
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What this module delivers"
          rows={3}
          value={description}
        />
      ) : null}
      <MenuItem icon="check" keepOpen onSelect={() => void save()}>
        Save
      </MenuItem>
      {module ? (
        <MenuItem
          icon={module.archived ? "restore" : "archive"}
          keepOpen
          onSelect={() =>
            void attempt(() =>
              board.editModule(item.id, { archived: !module.archived }),
            ).then((done) => done && onDone())
          }
        >
          {module.archived ? "Restore" : "Archive"}
        </MenuItem>
      ) : null}
      {board.can("deleteLabels") ? (
        <MenuItem
          icon="trash"
          keepOpen
          onSelect={() => setDeleting(true)}
          tone="danger"
        >
          Delete {kind}
        </MenuItem>
      ) : null}
    </>
  );
}

/** Labels or modules to pick from, and, for those who may, to make and edit.
 * `picking` alone, as in a filter, makes none. */
function NamedChoices({
  archived = [],
  items,
  kind,
  many,
  onChange,
  picking,
  value,
}: Choices<string> & {
  /** No longer offered, but there to be edited and restored. */
  archived?: readonly Module[];
  items: readonly Named[];
  kind: NamedKind;
  many: boolean;
  picking: boolean;
}) {
  const { board } = usePage();
  const { attempt } = useChanges();
  const close = useCloseMenu();
  const [search, setSearch] = React.useState("");
  const [editing, setEditing] = React.useState<string>();
  const [away, setAway] = React.useState(false);
  const item = [...items, ...archived].find(({ id }) => id === editing);
  if (item)
    return (
      <EditNamed item={item} kind={kind} onDone={() => setEditing(undefined)} />
    );
  if (away && archived.length)
    return (
      <>
        <MenuItem icon="back" keepOpen onSelect={() => setAway(false)}>
          Archived modules
        </MenuItem>
        <MenuLine />
        {archived.map(({ id, name }) => (
          <MenuItem key={id} more onSelect={() => setEditing(id)}>
            <Icon name="module" />
            <span className="cht-cut">{name}</span>
          </MenuItem>
        ))}
      </>
    );
  const mayEdit = !picking && board.can("editLabels");
  const name = search.trim();
  const found = items.filter((one) => includes(one.name, search));
  const isNew = !!name && !items.some((one) => sameName(one.name, name));
  const choose = (id: string) => {
    if (many) return onChange(toggled(value, id));
    onChange(value.includes(id) ? [] : [id]);
    close();
  };
  const create = () =>
    attempt(async () => {
      const id = await (kind === "label"
        ? board.addLabel(name)
        : board.addModule(name));
      setSearch("");
      if (!value.includes(id)) choose(id);
    });
  const enter = () => {
    const [first] = found;
    if (isNew && mayEdit) void create();
    else if (first && name) choose(first.id);
  };
  return (
    <>
      <Search
        onChange={setSearch}
        onEnter={enter}
        placeholder={mayEdit ? `Search or create a ${kind}` : `Search ${kind}s`}
        value={search}
      />
      {!many && !name && (items.length || value.length) ? (
        <MenuItem
          checked={!value.length}
          onSelect={() => {
            if (value.length) onChange([]);
          }}
        >
          None
        </MenuItem>
      ) : null}
      {found.map((one) => (
        <MenuItem
          checked={value.includes(one.id)}
          keepOpen
          key={one.id}
          onSelect={() => choose(one.id)}
          trailing={
            mayEdit ? (
              <button
                aria-label={`Edit ${one.name}`}
                className="cht-edit"
                onClick={() => setEditing(one.id)}
                type="button"
              >
                <Icon name="pencil" size={14} />
              </button>
            ) : null
          }
        >
          {"color" in one ? (
            <LabelDot color={one.color} />
          ) : (
            <Icon name="module" />
          )}
          <span className="cht-named-text">
            <span className="cht-cut">{one.name}</span>
            {"description" in one && (one.archived || one.description) ? (
              <small className="cht-cut">
                {one.archived ? "Archived" : one.description}
              </small>
            ) : null}
          </span>
        </MenuItem>
      ))}
      {isNew && mayEdit ? (
        <MenuItem icon="plus" keepOpen onSelect={() => void create()}>
          Create “{name}”
        </MenuItem>
      ) : null}
      {!found.length && !(isNew && mayEdit) ? (
        <MenuTitle>
          {items.length
            ? `No ${kind} by that name`
            : archived.length
              ? `All ${kind}s are archived`
              : `No ${kind}s yet`}
        </MenuTitle>
      ) : null}
      {mayEdit && archived.length && !name ? (
        <>
          <MenuLine />
          <MenuItem icon="archive" more onSelect={() => setAway(true)}>
            Archived
          </MenuItem>
        </>
      ) : null}
    </>
  );
}

export const LabelChoices = (
  props: Choices<string> & { picking?: boolean },
) => (
  <NamedChoices
    items={usePage().state.labels}
    kind="label"
    many
    onChange={props.onChange}
    picking={!!props.picking}
    value={props.value}
  />
);

/** A task has one module; a filter can take several. Finished ones go last. */
export function ModuleChoices({
  picking = false,
  ...props
}: Choices<string> & { picking?: boolean }) {
  const { state } = usePage();
  const finished = (module: Module) => {
    const tasks = state.tasks.filter(
      (task) => task.module === module.id && !task.archived,
    );
    return (
      tasks.length > 0 &&
      tasks.every((task) =>
        ["done", "canceled"].includes(laneFor(state.lanes, task).type),
      )
    );
  };
  const items = state.modules
    .filter(({ archived, id }) => !archived || props.value.includes(id))
    .sort((a, b) => Number(finished(a)) - Number(finished(b)));
  return (
    <NamedChoices
      {...props}
      archived={state.modules.filter((module) => !items.includes(module))}
      items={items}
      kind="module"
      many={picking}
      picking={picking}
    />
  );
}

const SOON = [
  ["Today", 0],
  ["Tomorrow", 1],
  ["In a week", 7],
  ["In two weeks", 14],
] as const;

export const DUE_NAME: Record<Due, string> = {
  overdue: "Overdue",
  today: "Due today",
  week: "Next 7 days",
  none: "No due date",
};
/** When tasks are due, as a filter. */
export const DuePeriods = ({ onChange, value }: Choices<Due>) =>
  DUES.map((due) => (
    <MenuItem
      checked={value.includes(due)}
      keepOpen
      key={due}
      onSelect={() => onChange(toggled(value, due))}
    >
      {DUE_NAME[due]}
    </MenuItem>
  ));

export function DueChoices({
  from,
  onChange,
  value,
}: Choice<string | undefined> & {
  /** The day the task starts, which it can't be due before. */
  from?: string | undefined;
}) {
  const { today } = usePage();
  const close = useCloseMenu();
  const choose = (day: string | undefined) => {
    close();
    if (day !== value) onChange(day);
  };
  return (
    <div className="cht-due">
      <div className="cht-soon">
        {SOON.map(([name, days]) => (
          <button
            className="cht-control"
            disabled={!!from && addDays(today, days) < from}
            key={name}
            onClick={() => choose(addDays(today, days))}
            type="button"
          >
            {name}
          </button>
        ))}
      </div>
      <Calendar from={from} onChoose={choose} today={today} value={value} />
      {value ? (
        <button
          className="cht-plain"
          onClick={() => choose(undefined)}
          type="button"
        >
          No due date
        </button>
      ) : null}
    </div>
  );
}

/** A day and a time, both kept open to change; `due` is the last day. */
export function StartChoices({
  due,
  onChange,
  value,
}: Choice<number | undefined> & { due: string | undefined }) {
  const { today } = usePage();
  const day = value === undefined ? undefined : dayOf(new Date(value * 1000));
  const [clock, setClock] = React.useState(
    value === undefined ? START_CLOCK : clockOf(value),
  );
  return (
    <div className="cht-due">
      <div className="cht-soon">
        {SOON.slice(1).map(([name, days]) => (
          <button
            className="cht-control"
            disabled={!!due && addDays(today, days) > due}
            key={name}
            onClick={() => onChange(momentAt(addDays(today, days), clock))}
            type="button"
          >
            {name}
          </button>
        ))}
      </div>
      <Calendar
        from={today}
        key={day}
        onChoose={(chosen) => onChange(momentAt(chosen, clock))}
        to={due}
        today={today}
        value={day}
      />
      <label className="cht-clock">
        <Icon name="clock" />
        Time
        <input
          className="cht-input"
          onChange={({ target }) => {
            setClock(target.value);
            if (day && target.value) onChange(momentAt(day, target.value));
          }}
          type="time"
          value={clock}
        />
      </label>
      <p className="cht-hint">
        Assigned agents start by themselves at this time.
      </p>
      {day ? (
        <button
          className="cht-plain"
          onClick={() => onChange(undefined)}
          type="button"
        >
          No start date
        </button>
      ) : null}
    </div>
  );
}

/** Saved, and its agents told, once the menu closes. */
export function StartChoicesOf({ task }: { task: Task }) {
  const { setStart } = useChanges();
  const [start, setDraft] = React.useState(task.start);
  const latest = React.useRef(() => {});
  latest.current = () => {
    if (start !== task.start) void setStart(task, start);
  };
  React.useEffect(() => () => latest.current(), []);
  return <StartChoices due={task.due} onChange={setDraft} value={start} />;
}

const STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

/** A month of days; the arrow keys walk them, into the next month too. */
export function Calendar({
  from,
  onChoose,
  to,
  today,
  value,
}: {
  /** The first and last day that can be chosen. */
  from?: string | undefined;
  to?: string | undefined;
  onChoose(day: string): void;
  today: string;
  value: string | undefined;
}) {
  const [at, setAt] = React.useState(
    value ?? (from && from > today ? from : today),
  );
  const grid = React.useRef<HTMLDivElement>(null);
  const walked = React.useRef(false);
  React.useEffect(() => {
    if (!walked.current) return;
    walked.current = false;
    grid.current?.querySelector<HTMLElement>(`[data-day="${at}"]`)?.focus();
  }, [at]);
  return (
    <div className="cht-calendar">
      <header>
        <b>{monthLabel(at)}</b>
        <button
          aria-label="Previous month"
          className="cht-small-tool"
          onClick={() => setAt(addMonths(at, -1))}
          type="button"
        >
          <Icon name="back" />
        </button>
        <button
          aria-label="Next month"
          className="cht-small-tool"
          onClick={() => setAt(addMonths(at, 1))}
          type="button"
        >
          <Icon name="forward" />
        </button>
      </header>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: it takes the days' arrow keys */}
      <div
        className="cht-days"
        onKeyDown={(event) => {
          const step = STEPS[event.key];
          if (!step) return;
          event.preventDefault();
          event.stopPropagation();
          walked.current = true;
          setAt(addDays(at, step));
        }}
        ref={grid}
      >
        {WEEKDAYS.map((name) => (
          <span aria-hidden="true" className="cht-weekday" key={name}>
            {name}
          </span>
        ))}
        {monthDays(at).map((day) => (
          <button
            aria-current={day === today ? "date" : undefined}
            aria-label={longDay(day)}
            aria-pressed={day === value}
            data-day={day}
            disabled={(!!from && day < from) || (!!to && day > to)}
            data-outside={day.slice(0, 7) === at.slice(0, 7) ? undefined : ""}
            key={day}
            onClick={() => onChoose(day)}
            tabIndex={day === at ? 0 : -1}
            type="button"
          >
            {Number(day.slice(8))}
          </button>
        ))}
      </div>
    </div>
  );
}
