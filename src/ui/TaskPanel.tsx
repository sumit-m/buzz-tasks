/** One task: its fields, notes and history. */
import * as React from "react";
import { dayLabel } from "../dates.ts";
import { changesOf, RELATED, refName } from "../history.ts";
import { addressOf, relationsOf, unlinked } from "../relations.ts";
import { laneFor } from "../settings.ts";
import type { Task, TaskFields } from "../task.ts";
import {
  Icon,
  KIND_NAME,
  KindMark,
  LaneMark,
  PRIORITY_NAME,
  PriorityBars,
  PriorityMark,
} from "./icons.tsx";
import {
  messageOf,
  onEscape,
  useChanges,
  useMembers,
  useNames,
  usePage,
  usePeople,
} from "./page.tsx";
import { Face, LabelDot } from "./parts.tsx";
import { Menu } from "./popover.tsx";
import { type Ask, FieldChoices, TaskActions } from "./TaskMenu.tsx";

type FieldName = React.ComponentProps<typeof FieldChoices>["field"];

const FIELD_ICON: Record<FieldName, React.ReactNode> = {
  Lane: <Icon name="lane" />,
  "Assigned to": <Icon name="user" />,
  Type: <Icon name="type" />,
  Priority: <PriorityBars priority="high" />,
  Labels: <Icon name="tag" />,
  "Due date": <Icon name="calendar" />,
  Module: <Icon name="module" />,
};
const None = () => <span className="cht-none">None</span>;

function Field({
  children,
  many = false,
  name,
  task,
}: {
  children: React.ReactNode;
  /** Several values, with a + to change them, rather than one to press. */
  many?: boolean;
  name: FieldName;
  task: Task;
}) {
  const may = useMayEdit(task);
  const choices = <FieldChoices field={name} task={task} />;
  return (
    <div className="cht-field">
      <span className="cht-field-name">
        {FIELD_ICON[name]}
        {name}
      </span>
      <span className="cht-value">
        {many || !may ? (children ?? (may ? null : <None />)) : null}
        {may ? (
          <Menu
            align="end"
            className={many ? "cht-plus" : "cht-control"}
            label={name}
            trigger={
              many ? <Icon name="plus" size={12} /> : (children ?? "None")
            }
          >
            {choices}
          </Menu>
        ) : null}
      </span>
    </div>
  );
}

function useMayEdit(task: Task): boolean {
  const { board } = usePage();
  return board.can("editTasks") && !task.newer;
}

function Section({
  action,
  children,
  name,
}: {
  action?: React.ReactNode;
  children?: React.ReactNode;
  name: string;
}) {
  return (
    <section aria-label={name} className="cht-section">
      <header>
        <h3>{name}</h3>
        {action}
      </header>
      {children}
    </section>
  );
}

const TYPING_PAUSE_MS = 2_000;

/** Text saved when typing pauses and when the person leaves it; what others
 * save meanwhile shows unless it is being typed in. */
function Text({
  label,
  lines,
  name,
  placeholder,
  task,
}: {
  label: string;
  lines: "one" | "many";
  name: "title" | "notes" | "doneWhen" | "evidence";
  placeholder: string;
  task: Task;
}) {
  const { edit } = useChanges();
  const [typed, setTyped] = React.useState<string>();
  // What is typed over: someone else's change to it since is a clash.
  const over = React.useRef(task);
  const latest = React.useRef({ edit, typed });
  latest.current = { edit, typed };
  const area = React.useRef<HTMLTextAreaElement>(null);
  const value = typed ?? task[name];
  // biome-ignore lint/correctness/useExhaustiveDependencies: it grows with its text
  React.useLayoutEffect(() => {
    const element = area.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);
  const save = React.useCallback(async () => {
    const { edit, typed } = latest.current;
    const text = lines === "one" ? typed?.trim() : typed;
    const before = over.current;
    if (text === undefined || text === before[name]) return;
    if (name === "title" && !text) return;
    // Typing goes on while this is saved, over what is being saved.
    over.current = { ...before, [name]: text };
    const saved = await edit(before, { [name]: text });
    if (!saved && over.current[name] === text) over.current = before;
  }, [lines, name]);
  React.useEffect(() => {
    if (typed === undefined) return;
    const timer = setTimeout(() => void save(), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [typed, save]);
  React.useEffect(() => () => void save(), [save]);
  return (
    <textarea
      aria-label={label}
      className={`cht-text cht-text-${name}`}
      onBlur={() => {
        void save();
        setTyped(undefined);
      }}
      onChange={(event) => setTyped(event.target.value)}
      onFocus={() => {
        over.current = task;
      }}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        const field = event.currentTarget;
        // The panel has the focus next, for another Escape to close it.
        const leave = () => field.closest("aside")?.focus();
        if (event.key === "Enter" && (lines === "one" || event.ctrlKey)) {
          event.preventDefault();
          leave();
        }
        onEscape(leave)(event);
      }}
      placeholder={placeholder}
      ref={area}
      rows={1}
      value={value}
    />
  );
}

/** Shown as the app shows a message; a press on it edits the text. */
function Notes({ task }: { task: Task }) {
  const { Markdown, session } = usePage();
  const [editing, setEditing] = React.useState(false);
  const may = useMayEdit(task);
  if (!may)
    return task.notes ? (
      <Section name="Notes">
        <div className="cht-notes">
          <Markdown content={task.notes} scale="message" session={session} />
        </div>
      </Section>
    ) : null;
  return (
    <Section name="Notes">
      {editing || !task.notes ? (
        // biome-ignore lint/a11y/noStaticElementInteractions: it only watches focus leave
        <div
          onBlur={() => setEditing(false)}
          ref={(box) => {
            if (editing) box?.querySelector("textarea")?.focus();
          }}
        >
          <Text
            label="Notes"
            lines="many"
            name="notes"
            placeholder="Add notes…"
            task={task}
          />
        </div>
      ) : (
        // biome-ignore lint/a11y/useSemanticElements: the notes hold links, which a button can't
        <div
          aria-label="Edit notes"
          className="cht-notes"
          onClick={(event) => {
            if (!(event.target as Element).closest("a, button"))
              setEditing(true);
          }}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget || event.key !== "Enter")
              return;
            event.preventDefault();
            setEditing(true);
          }}
          role="button"
          tabIndex={0}
        >
          <Markdown content={task.notes} scale="message" session={session} />
        </div>
      )}
    </Section>
  );
}

/** One line of text under its own heading. */
function Line({
  hint,
  label,
  name,
  task,
}: {
  hint: string;
  label: string;
  name: "doneWhen" | "evidence";
  task: Task;
}) {
  const may = useMayEdit(task);
  if (!may && !task[name]) return null;
  return (
    <Section name={label}>
      {may ? (
        <Text
          label={label}
          lines="one"
          name={name}
          placeholder={hint}
          task={task}
        />
      ) : (
        <p className="cht-text">{task[name]}</p>
      )}
    </Section>
  );
}

function Links({ onAdd, task }: { onAdd(): void; task: Task }) {
  const { Markdown, openTask, session, state } = usePage();
  const { edit } = useChanges();
  const names = useNames();
  const may = useMayEdit(task);
  const relations = relationsOf(task, state.tasks);
  if (!may && !relations.length && !task.refs.length) return null;
  const row = (
    key: string,
    kind: string,
    text: string,
    content: React.ReactNode,
    remove: () => void,
  ) => (
    <div className="cht-link-row" key={key}>
      <div>
        <span className="cht-link-kind">{kind}</span>
        {content}
      </div>
      {may ? (
        <button
          aria-label={`Remove link: ${kind} ${text}`}
          className="cht-small-tool"
          onClick={remove}
          title="Remove link"
          type="button"
        >
          <Icon name="x" size={14} />
        </button>
      ) : null}
    </div>
  );
  return (
    <Section
      action={
        may ? (
          <button
            aria-label="Add link"
            className="cht-small-tool"
            onClick={onAdd}
            title="Add link"
            type="button"
          >
            <Icon name="plus" size={14} />
          </button>
        ) : null
      }
      name="Links"
    >
      {relations.map((relation) => {
        const { kind, task: id } = relation;
        const name = names.task(id);
        return row(
          `${kind} ${id}`,
          RELATED[kind],
          name,
          state.tasks.some((other) => other.id === id) ? (
            <button
              className="cht-link-task"
              onClick={() => openTask(id)}
              type="button"
            >
              {name}
            </button>
          ) : (
            <span className="cht-none">
              {state.partial ? "A task not shown" : "A deleted task"}
            </span>
          ),
          () => {
            for (const { links, task: from } of unlinked(
              task,
              relation,
              state.tasks,
            ))
              void edit(from, { links });
          },
        );
      })}
      {task.refs.map((ref) => {
        const address = addressOf(ref);
        return row(
          ref.key,
          "Link",
          refName(ref),
          address ? (
            // The app knows how to open an address, and names its own.
            <Markdown
              content={`<${address}>`}
              scale="message"
              session={session}
            />
          ) : (
            <span>{refName(ref)}</span>
          ),
          () =>
            void edit(task, {
              refs: task.refs.filter(({ key }) => key !== ref.key),
            }),
        );
      })}
    </Section>
  );
}

const timestamp = (at: number) =>
  new Date(at * 1000).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

function Details({ onAddLink, task }: { onAddLink(): void; task: Task }) {
  const { session, state, today, ui } = usePage();
  const { archive } = useChanges();
  const { person } = useMembers();
  const creator = usePeople(session, task.createdBy ? [task.createdBy] : []);
  const may = useMayEdit(task);
  const lane = laneFor(state.lanes, task);
  const labels = state.labels.filter(({ id }) => task.labels.includes(id));
  const module = state.modules.find(({ id }) => id === task.module);
  return (
    <div className="cht-details">
      <span className="cht-id">
        {task.number ? `#${task.number}` : "No number"}
      </span>
      {may ? (
        <Text
          key={task.id}
          label="Title"
          lines="one"
          name="title"
          placeholder="Title"
          task={task}
        />
      ) : (
        <h2 className="cht-text-title">{task.title}</h2>
      )}
      {task.archived ? (
        <p className="cht-archived-note">
          <Icon name="archive" />
          Archived
          <span className="cht-space" />
          {may ? (
            <ui.Button
              onClick={() => void archive(task, false)}
              size="sm"
              variant="subtle"
            >
              Restore
            </ui.Button>
          ) : null}
        </p>
      ) : null}
      {task.newer ? (
        <p className="cht-hint">
          A newer version of Channel Tasks saved this task. Update to change it.
        </p>
      ) : null}
      <Field name="Lane" task={task}>
        <LaneMark type={lane.type} />
        <span className="cht-cut">
          {task.status === "canceled" && lane.type !== "canceled"
            ? `${lane.name} (canceled)`
            : lane.name}
        </span>
      </Field>
      <Field many name="Assigned to" task={task}>
        {task.assignees.length
          ? task.assignees.map((pubkey) => (
              <span className="cht-chip" key={pubkey}>
                <Face person={person(pubkey)} />
                <span className="cht-cut">{person(pubkey).name}</span>
              </span>
            ))
          : null}
      </Field>
      <Field name="Type" task={task}>
        <KindMark kind={task.kind} />
        {KIND_NAME[task.kind]}
      </Field>
      <Field name="Priority" task={task}>
        <PriorityMark priority={task.priority} />
        {PRIORITY_NAME[task.priority]}
      </Field>
      <Field many name="Labels" task={task}>
        {labels.length
          ? labels.map((label) => (
              <span className="cht-chip" key={label.id}>
                <LabelDot color={label.color} />
                <span className="cht-cut">{label.name}</span>
              </span>
            ))
          : null}
      </Field>
      <Field name="Due date" task={task}>
        {task.due ? (
          <>
            <Icon name="calendar" />
            {dayLabel(task.due, today)}
          </>
        ) : null}
      </Field>
      <Field name="Module" task={task}>
        {module ? (
          <span className="cht-cut" title={module.description || undefined}>
            {module.name}
          </span>
        ) : null}
      </Field>
      <Links onAdd={onAddLink} task={task} />
      <Line
        hint="What finished looks like…"
        label="Done when"
        name="doneWhen"
        task={task}
      />
      {lane.type === "done" || lane.type === "canceled" || task.evidence ? (
        <Line
          hint="Why it is finished…"
          label="Evidence"
          name="evidence"
          task={task}
        />
      ) : null}
      <Notes key={`${task.id} notes`} task={task} />
      <p className="cht-created">
        Created {timestamp(task.createdAt)}
        {task.createdBy ? ` by ${creator(task.createdBy).name}` : null}
      </p>
    </div>
  );
}

function History({ task }: { task: Task }) {
  const { board, session } = usePage();
  const { edit, tell } = useChanges();
  const names = useNames();
  const may = useMayEdit(task);
  const [read, setRead] =
    React.useState<Awaited<ReturnType<typeof board.history>>>();
  const [error, setError] = React.useState<string>();
  const { id } = task;
  const version = task.head.id;
  // biome-ignore lint/correctness/useExhaustiveDependencies: read again with each version
  React.useEffect(() => {
    let current = true;
    board.history(id).then(
      (versions) => current && setRead(versions),
      (reason: unknown) => current && setError(messageOf(reason)),
    );
    return () => {
      current = false;
    };
  }, [board, id, version]);
  const person = usePeople(session, [...new Set(read?.map(({ by }) => by))]);
  if (!read)
    return <p className="cht-hint cht-details">{error ?? "Loading…"}</p>;
  const entries = read
    .map((entry, at) => ({
      ...entry,
      changes: changesOf(read[at - 1]?.task, entry.task, names),
    }))
    .filter(({ changes }) => changes.length)
    .reverse();
  const putBack = async (then: Task, field: keyof TaskFields) => {
    const saved = await edit(task, { [field]: then[field] });
    if (saved && field === "assignees")
      tell(
        task,
        then.assignees.filter((one) => !task.assignees.includes(one)),
      );
  };
  /** Fields changed again since the entry being drawn. */
  const since = new Set<keyof TaskFields>();
  return (
    <ol className="cht-history">
      {entries.map(({ at, by, changes, task: then }, index) => {
        const past = new Set(since);
        for (const { field } of changes) if (field) since.add(field);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: versions only get added
          <li key={entries.length - index}>
            <Face person={person(by)} />
            <div>
              <b>{person(by).name}</b>{" "}
              <time dateTime={new Date(at * 1000).toISOString()}>
                {timestamp(at)}
              </time>
              {changes.map(({ field, now, text, was }) => {
                const first = !!field && past.delete(field);
                return (
                  <div className="cht-change" key={text}>
                    <p>{text}</p>
                    {first && then && may ? (
                      <button
                        aria-label={`Restore this value: ${text}`}
                        className="cht-small-tool"
                        onClick={() => void putBack(then, field)}
                        title="Restore this value"
                        type="button"
                      >
                        <Icon name="restore" size={14} />
                      </button>
                    ) : null}
                    {was ? <del>{was}</del> : null}
                    {now ? <ins>{now}</ins> : null}
                  </div>
                );
              })}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const TABS = [
  { icon: "details", name: "Details" },
  { icon: "history", name: "History" },
] as const;

export function TaskPanel({
  handle,
  onAsk,
  task,
}: {
  /** Its edge to drag, when it is next to the board and not in its place. */
  handle: React.ReactNode;
  onAsk: Ask;
  task: Task;
}) {
  const { openTask } = usePage();
  const [tab, setTab] =
    React.useState<(typeof TABS)[number]["name"]>("Details");
  const close = () => openTask(undefined);
  return (
    <aside
      aria-label={`Task #${task.number}`}
      className="cht-panel"
      tabIndex={-1}
      data-beside={handle ? "" : undefined}
    >
      {handle}
      <div className="cht-panel-head">
        <span className="cht-tabs">
          {handle ? null : (
            <button className="cht-back" onClick={close} type="button">
              <Icon name="arrow" />
              Tasks
            </button>
          )}
          {TABS.map(({ icon, name }) => (
            <button
              aria-pressed={tab === name}
              key={name}
              onClick={() => setTab(name)}
              type="button"
            >
              <Icon name={icon} />
              {name}
            </button>
          ))}
        </span>
        <span className="cht-space" />
        <Menu
          align="end"
          className="cht-tool"
          label="Task actions"
          trigger={<Icon name="dots" />}
        >
          <TaskActions onAsk={onAsk} task={task} />
        </Menu>
        {handle ? (
          <button
            aria-label="Close task"
            className="cht-tool"
            onClick={close}
            title="Close"
            type="button"
          >
            <Icon name="x" />
          </button>
        ) : null}
      </div>
      <div className="cht-panel-body">
        {tab === "Details" ? (
          <Details onAddLink={() => onAsk("link", task)} task={task} />
        ) : (
          <History task={task} />
        )}
      </div>
    </aside>
  );
}
