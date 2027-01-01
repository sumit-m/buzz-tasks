/** One task: its fields, notes and history. */
import * as React from "react";
import {
  type Item,
  itemsIn,
  onEnter,
  withNewItem,
  withoutEmptyItem,
} from "../checklist.ts";
import { isFound } from "../filters.ts";
import { changesOf, RELATED, refName } from "../history.ts";
import {
  addressOf,
  RELATIONS,
  refOf,
  relationsOf,
  unlinked,
} from "../relations.ts";
import { type ReviewState, reviewIn } from "../reviews.ts";
import { isUnfinished, laneFor } from "../settings.ts";
import { type Deferred, isDeferred, seconds, startLine } from "../start.ts";
import { progressOf } from "../subtasks.ts";
import type { Task, TaskFields } from "../task.ts";
import { Chat } from "./Chat.tsx";
import { AssignChoices, PeopleChoices } from "./choices.tsx";
import { FileDrop, Files } from "./Files.tsx";
import { FieldRow, useValues } from "./fields.tsx";
import { Icon, type IconName, KindMark, LaneMark } from "./icons.tsx";
import { LinkCard } from "./LinkCard.tsx";
import {
  ForAllContext,
  Hint,
  isEnter,
  messageOf,
  onEscape,
  useChanges,
  useMayEdit,
  useMembers,
  useNames,
  usePage,
  usePeople,
} from "./page.tsx";
import { Face, Faces, Section, useWaitsForMe, Waits } from "./parts.tsx";
import { Menu, useCloseMenu } from "./popover.tsx";
import { RepeatLines, useRepeat } from "./repeats.tsx";
import { useReviews } from "./reviews.ts";
import { type Ask, FieldChoices, type Form, TaskActions } from "./TaskMenu.tsx";
import { useUploads } from "./uploads.ts";

/** A field of `task` with what it can be set to. */
function Field({
  below,
  children,
  name,
  task,
}: Omit<React.ComponentProps<typeof FieldRow>, "choices"> & { task: Task }) {
  const may = useMayEdit(task);
  return (
    <FieldRow
      below={below}
      choices={may ? <FieldChoices field={name} task={task} /> : undefined}
      name={name}
    >
      {children}
    </FieldRow>
  );
}

/** Now, kept current for lines that change within minutes. */
function useSeconds(): number {
  const [now, setNow] = React.useState(seconds);
  React.useEffect(() => {
    const timer = setInterval(() => setNow(seconds()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return Math.max(now, seconds());
}

/** Whether the task's agents have a timer, and a way to start at once. */
function StartLineOf({ task }: { task: Deferred }) {
  const { viewer } = usePage();
  const { person } = useMembers();
  const { remind, startNow } = useChanges();
  const may = useMayEdit(task);
  const now = useSeconds();
  const { again, look, starting, text } = startLine(
    task,
    {
      isAgent: (pubkey) => person(pubkey).agent,
      name: (pubkey) => (pubkey === viewer ? undefined : person(pubkey).name),
    },
    now,
  );
  return (
    <div className="cht-start">
      <span className="cht-start-text" data-start={look}>
        {text}
        {again && may ? (
          <>
            {" "}
            <button
              className="cht-again"
              onClick={() => void remind(task)}
              type="button"
            >
              Ask again
            </button>
          </>
        ) : null}
      </span>
      {may && !starting ? (
        <button
          className="cht-control"
          onClick={() => void startNow(task)}
          type="button"
        >
          <Icon name="play" size={14} />
          Start now
        </button>
      ) : null}
    </div>
  );
}

const TYPING_PAUSE_MS = 2_000;

/** Text saved when typing pauses and when the person leaves it; what others
 * save meanwhile shows unless it is being typed in. */
function Text({
  begin,
  label,
  lines,
  name,
  placeholder,
  task,
}: {
  /** What it opens with in place of the task's own, to type on at its end. */
  begin?: string | undefined;
  label: string;
  lines: "one" | "many";
  name: "title" | "notes" | "doneWhen" | "evidence";
  placeholder: string;
  task: Task;
}) {
  const { edit } = useChanges();
  const [opened] = React.useState(begin);
  const [typed, setTyped] = React.useState(opened);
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
  React.useLayoutEffect(() => {
    const end = opened?.length;
    if (end) area.current?.setSelectionRange(end, end);
  }, [opened]);
  const save = React.useCallback(async () => {
    const { edit, typed } = latest.current;
    if (typed === undefined) return;
    const text =
      lines === "one" ? typed.trim() : withoutEmptyItem(typed).trimEnd();
    const before = over.current;
    if (text === before[name].trimEnd()) return;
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
        const field = event.currentTarget;
        // The panel has the focus next, for another Escape to close it.
        const leave = () => field.closest("aside")?.focus();
        if (isEnter(event) && (lines === "one" || event.ctrlKey)) {
          event.preventDefault();
          leave();
        } else if (isEnter(event) && !event.shiftKey) {
          const { selectionEnd, selectionStart, value } = field;
          const next =
            selectionStart === selectionEnd && onEnter(value, selectionStart);
          if (next) {
            event.preventDefault();
            field.setSelectionRange(next.from, next.to);
            // As if typed, so that it can be undone.
            document.execCommand(
              next.text ? "insertText" : "delete",
              false,
              next.text,
            );
          }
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

const NEAR_PX = 12;
/** Whether a press was on `box` or just beside it, small as it is. */
function isOn(
  box: HTMLElement,
  { clientX, clientY, target }: React.MouseEvent,
) {
  const { height, left, top, width } = box.getBoundingClientRect();
  return (
    box === target ||
    (Math.abs(clientX - left - width / 2) <= NEAR_PX &&
      Math.abs(clientY - top - height / 2) <= NEAR_PX)
  );
}

/** As the app shows a message, which draws a checklist's boxes switched off:
 * for those who may edit, a press on one ticks its item. */
function ShownNotes({ task }: { task: Task }) {
  const { board, conversation, families, session } = usePage();
  const { Markdown } = conversation.ui;
  const { tick } = useChanges();
  const may = useMayEdit(task);
  const maySplit = may && board.can("addTasks") && !families.parentOf(task.id);
  const { notes } = task;
  const items = React.useMemo(() => itemsIn(notes), [notes]);
  const shown = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const element = shown.current;
    if (!element || !may) return;
    const switchOn = () => {
      const all = [...element.querySelectorAll("input")];
      for (const [at, box] of all.entries()) {
        // Only when it's sure which item each is.
        box.disabled = all.length !== items.length;
        box.setAttribute("aria-label", items[at]?.text ?? "");
      }
    };
    switchOn();
    const drawn = new MutationObserver(switchOn);
    drawn.observe(element, { childList: true, subtree: true });
    return () => drawn.disconnect();
  }, [items, may]);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: for the boxes in it
    // biome-ignore lint/a11y/useKeyWithClickEvents: a key on a box clicks it
    <div
      onClick={(event) => {
        const boxes = [...event.currentTarget.querySelectorAll("input")];
        const item =
          items[boxes.findIndex((box) => !box.disabled && isOn(box, event))];
        if (!item) return;
        event.stopPropagation();
        void tick(task, item);
      }}
      ref={shown}
    >
      <Markdown content={notes} scale="message" session={session} />
      {maySplit ? (
        <SplitButtons items={items} notes={shown} task={task} />
      ) : null}
    </div>
  );
}

/** A button beside each unticked item, drawn over the app's own list, that
 * makes the item a subtask. */
function SplitButtons({
  items,
  notes,
  task,
}: {
  items: readonly Item[];
  notes: React.RefObject<HTMLDivElement | null>;
  task: Task;
}) {
  const { split } = useChanges();
  const [places, setPlaces] = React.useState<readonly number[]>([]);
  const [over, setOver] = React.useState<number>();
  const [busy, setBusy] = React.useState(false);
  // Not in a layout effect: what is around it has no element by then.
  React.useEffect(() => {
    const element = notes.current;
    if (!element) return;
    const boxes = () => [...element.querySelectorAll("input[type=checkbox]")];
    const measure = () => {
      const { top } = element.getBoundingClientRect();
      const found = boxes().map((box) => {
        const { height, top: its } = box.getBoundingClientRect();
        return Math.round(its + height / 2 - top);
      });
      setPlaces((old) => (String(old) === String(found) ? old : found));
    };
    // By height alone: the button itself isn't in the item's row. An item
    // within another comes after it.
    const point = ({ clientY }: PointerEvent) =>
      setOver(
        boxes()
          .map((box) => (box.closest("li") ?? box).getBoundingClientRect())
          .findLastIndex(
            ({ bottom, top }) => clientY >= top && clientY <= bottom,
          ),
      );
    const leave = () => setOver(undefined);
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(element);
    const drawn = new MutationObserver(measure);
    drawn.observe(element, { childList: true, subtree: true });
    element.addEventListener("pointermove", point);
    element.addEventListener("pointerleave", leave);
    return () => {
      resized.disconnect();
      drawn.disconnect();
      element.removeEventListener("pointermove", point);
      element.removeEventListener("pointerleave", leave);
    };
  }, [notes]);
  // Only when it's sure which item each is.
  if (places.length !== items.length) return null;
  return items.map((item, at) =>
    item.done ? null : (
      <span
        className="cht-split"
        data-over={over === at || undefined}
        key={item.at}
        style={{ top: places[at] }}
      >
        <Hint text="Turn into a subtask">
          <button
            aria-label={`Turn into a subtask: ${item.text}`}
            className="cht-small-tool"
            disabled={busy}
            onClick={(event) => {
              event.stopPropagation();
              setBusy(true);
              void split(task, item).then(() => setBusy(false));
            }}
            type="button"
          >
            <Icon name="stack" size={14} />
          </button>
        </Hint>
      </span>
    ),
  );
}

/** A press on the notes edits their text. */
function Notes({ task }: { task: Task }) {
  const [editing, setEditing] = React.useState<false | "text" | "item">(false);
  const may = useMayEdit(task);
  if (!may)
    return task.notes ? (
      <Section name="Notes">
        <div className="cht-notes">
          <ShownNotes task={task} />
        </div>
      </Section>
    ) : null;
  return (
    <Section
      action={
        <Hint text="Add checklist item">
          <button
            aria-label="Add checklist item"
            className="cht-small-tool"
            onClick={() => setEditing("item")}
            type="button"
          >
            <Icon name="checkbox" size={14} />
          </button>
        </Hint>
      }
      name="Notes"
    >
      {editing || !task.notes ? (
        // biome-ignore lint/a11y/noStaticElementInteractions: it only watches the focus
        <div
          onBlur={() => setEditing(false)}
          onFocus={() => setEditing((as) => as || "text")}
          ref={(box) => {
            if (editing) box?.querySelector("textarea")?.focus();
          }}
        >
          <Text
            begin={editing === "item" ? withNewItem(task.notes) : undefined}
            key={editing === "item" ? "item" : "text"}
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
            if (!(event.target as Element).closest("a, button, input"))
              setEditing("text");
          }}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget || event.key !== "Enter")
              return;
            event.preventDefault();
            setEditing("text");
          }}
          role="button"
          tabIndex={0}
        >
          <ShownNotes task={task} />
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

function PersonChoice({
  onChoose,
  person,
}: {
  onChoose(person: string | undefined): void;
  person: string | undefined;
}) {
  const close = useCloseMenu();
  return (
    <PeopleChoices
      myself="Me"
      onChange={(chosen) => {
        onChoose(chosen.find((one) => one !== person));
        close();
      }}
      value={person ? [person] : []}
    />
  );
}

/** Whom, or what, the task waits for. */
function WaitForm({ onClose, task }: { onClose(): void; task: Task }) {
  const { state, ui, viewer } = usePage();
  const { person } = useMembers();
  const { wait } = useChanges();
  const [who, setWho] = React.useState(task.waiting?.person);
  const [reason, setReason] = React.useState(task.waiting?.reason ?? "");
  const [saving, setSaving] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null);
  React.useEffect(() => {
    form.current?.querySelector("input")?.focus();
  }, []);
  const save = async () => {
    setSaving(true);
    const saved = await wait(task, {
      person: who,
      reason: reason.trim(),
      by: viewer,
    });
    setSaving(false);
    if (saved) onClose();
  };
  return (
    <form
      className="cht-panel-form"
      onKeyDown={onEscape(onClose)}
      onSubmit={(event) => {
        event.preventDefault();
        if (reason.trim() && !saving) void save();
      }}
      ref={form}
    >
      <span className="cht-link-types">
        <Menu
          className="cht-pill"
          label="Who it waits for"
          trigger={
            who ? (
              <>
                <Face person={person(who)} />
                <span className="cht-cut">
                  {who === viewer ? "Me" : person(who).name}
                </span>
              </>
            ) : (
              <>
                <Icon name="user" size={14} />
                Choose a person (optional)
              </>
            )
          }
        >
          <PersonChoice onChoose={setWho} person={who} />
        </Menu>
      </span>
      <div className="cht-link-field">
        <ui.Input
          aria-label="What is needed"
          maxLength={200}
          onValueChange={setReason}
          placeholder="What is this task waiting for?"
          value={reason}
        />
        <ui.Button
          disabled={!reason.trim()}
          loading={saving}
          size="sm"
          type="submit"
        >
          {task.waiting ? "Save" : "Set"}
        </ui.Button>
      </div>
      <p className="cht-hint">
        {!who
          ? "Pick the channel member it's waiting on. Leave empty if it's waiting on something outside the channel."
          : who === viewer
            ? "The task shows in red for you."
            : `${person(who).name} will be asked in the ${state.solo ? "" : "task's "}chat.`}
      </p>
    </form>
  );
}

/** Before the task's fields, as it comes before the work. */
function WaitingNote({ task }: { task: Task }) {
  const { state, ui, viewer } = usePage();
  const { person } = useMembers();
  const { reply } = useChanges();
  const [text, setText] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const mine = useWaitsForMe()(task);
  const asker = task.waiting?.by ?? "";
  const answers =
    mine &&
    asker !== viewer &&
    state.roster.has(asker) &&
    !task.newer &&
    !state.archived;
  const send = async () => {
    setSending(true);
    if (await reply(task, text.trim())) setText("");
    setSending(false);
  };
  return (
    <Waits task={task}>
      {(title, reason) => (
        <section
          aria-label="Waiting"
          className="cht-waiting-note"
          data-waiting={mine || undefined}
        >
          <h3>{title}</h3>
          <p>{reason}</p>
          {answers ? (
            <form
              className="cht-link-field"
              onSubmit={(event) => {
                event.preventDefault();
                if (text.trim() && !sending) void send();
              }}
            >
              <ui.Input
                aria-label="Reply"
                onValueChange={setText}
                placeholder={`Reply to ${person(asker).name}`}
                value={text}
              />
              <ui.Button
                disabled={!text.trim()}
                loading={sending}
                size="sm"
                type="submit"
                variant="prominent"
              >
                Reply
              </ui.Button>
            </form>
          ) : null}
        </section>
      )}
    </Waits>
  );
}

/** What the task waits for among its fields: set, changed and cleared here. */
function WaitingField({ onEdit, task }: { onEdit(): void; task: Task }) {
  const { viewer } = usePage();
  const { person } = useMembers();
  const { wait } = useChanges();
  const { waiting } = task;
  const who = waiting?.person;
  return (
    <div className="cht-field">
      <span className="cht-field-name">
        <Icon name="hourglass" />
        Waiting for
      </span>
      <span className="cht-value cht-one-line">
        <button
          aria-label="Waiting for"
          className="cht-control"
          onClick={onEdit}
          type="button"
        >
          {who ? (
            <>
              <Face person={person(who)} />
              <span className="cht-cut">
                {who === viewer ? "Me" : person(who).name}
              </span>
            </>
          ) : (
            <span className="cht-cut">{waiting?.reason ?? "None"}</span>
          )}
        </button>
        {waiting ? (
          <Hint text="Clear">
            <button
              aria-label="Clear waiting for"
              className="cht-small-tool"
              onClick={() => void wait(task, undefined)}
              type="button"
            >
              <Icon name="x" size={14} />
            </button>
          </Hint>
        ) : null}
      </span>
    </div>
  );
}

/** What the task is split into. A subtask isn't split again. */
function Subtasks({
  adding,
  onAdding,
  task,
}: {
  adding: boolean;
  onAdding(on: boolean): void;
  task: Task;
}) {
  const { board, families, openTask, state, ui } = usePage();
  const { addPart, edit } = useChanges();
  const may = useMayEdit(task);
  const [title, setTitle] = React.useState("");
  const field = React.useRef<HTMLFormElement>(null);
  const mayAdd = may && board.can("addTasks");
  React.useEffect(() => {
    if (adding) field.current?.querySelector("input")?.focus();
  }, [adding]);
  const parts = families.partsOf(task.id).filter(({ archived }) => !archived);
  if (families.parentOf(task.id) || (!parts.length && !mayAdd)) return null;
  const { all, done } = progressOf(parts, state.lanes);
  const add = async () => {
    const wanted = title.trim();
    if (!wanted) return;
    setTitle("");
    if (!(await addPart(task, { title: wanted })))
      setTitle((typed) => typed || wanted);
  };
  return (
    <Section
      action={
        mayAdd ? (
          <button
            aria-expanded={adding}
            aria-label={adding ? "Cancel subtask" : "Add subtask"}
            className="cht-small-tool"
            onClick={() => onAdding(!adding)}
            type="button"
          >
            <Icon name={adding ? "x" : "plus"} size={14} />
          </button>
        ) : null
      }
      about={all && !state.partial ? `${done} of ${all} done` : undefined}
      name="Subtasks"
    >
      {parts.map((part) => (
        <PartRow
          key={part.id}
          onOpen={() => openTask(part.id)}
          onRemove={
            may && !part.newer
              ? () => void edit(part, { parent: undefined })
              : undefined
          }
          part={part}
        />
      ))}
      {mayAdd && adding ? (
        <form
          className="cht-add-subtask"
          onKeyDown={onEscape(() => {
            setTitle("");
            onAdding(false);
          })}
          onSubmit={(event) => {
            event.preventDefault();
            void add();
          }}
          ref={field}
        >
          <ui.Input
            aria-label="New subtask"
            onValueChange={setTitle}
            placeholder="Add subtask…"
            value={title}
          />
        </form>
      ) : null}
    </Section>
  );
}

function PartRow({
  onOpen,
  onRemove,
  part,
}: {
  onOpen(): void;
  onRemove: (() => void) | undefined;
  part: Task;
}) {
  const { state } = usePage();
  const lane = laneFor(state.lanes, part);
  const people = part.assignees.length ? (
    <Faces pubkeys={part.assignees} />
  ) : null;
  return (
    <div className="cht-subtask" data-done={!isUnfinished(lane) || undefined}>
      <Hint text={lane.name}>
        <span className="cht-subtask-lane">
          <LaneMark type={lane.type} />
        </span>
      </Hint>
      <span className="cht-row-id">#{part.number}</span>
      <button className="cht-link-task" onClick={onOpen} type="button">
        {part.title}
      </button>
      {onRemove ? (
        <>
          <Menu
            align="end"
            className="cht-subtask-who"
            label={`Assign #${part.number}`}
            trigger={people ?? <Icon name="userPlus" size={12} />}
          >
            <AssignChoices task={part} />
          </Menu>
          <Hint text="Make it a separate task">
            <button
              aria-label={`Make #${part.number} a separate task`}
              className="cht-small-tool"
              onClick={onRemove}
              type="button"
            >
              <Icon name="x" size={14} />
            </button>
          </Hint>
        </>
      ) : (
        people
      )}
    </div>
  );
}

const LINK_TYPES = ["address", ...RELATIONS] as const;
const RESULTS = 8;

/** To an address, or to another task of the channel. */
function AddLink({ onClose, task }: { onClose(): void; task: Task }) {
  const { state, ui } = usePage();
  const { edit } = useChanges();
  const names = useNames();
  const [type, setType] =
    React.useState<(typeof LINK_TYPES)[number]>("address");
  const [text, setText] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const form = React.useRef<HTMLFormElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: again for each type
  React.useEffect(() => {
    form.current?.querySelector("input")?.focus();
  }, [type]);
  const linked = relationsOf(task, state.tasks);
  const found =
    type === "address"
      ? []
      : state.tasks
          .filter(
            (other) =>
              other.id !== task.id &&
              !other.archived &&
              !linked.some(
                (link) => link.kind === type && link.task === other.id,
              ) &&
              isFound(other, text),
          )
          .slice(0, RESULTS);
  const ref = type === "address" ? refOf(text) : undefined;
  const save = async (changes: Partial<TaskFields>) => {
    setSaving(true);
    const saved = await edit(task, changes);
    setSaving(false);
    if (saved) onClose();
  };
  const toTask = (other: string) => {
    if (type !== "address")
      void save({ links: [...task.links, { kind: type, task: other }] });
  };
  return (
    <form
      className="cht-panel-form cht-add-link"
      onKeyDown={onEscape(onClose)}
      onSubmit={(event) => {
        event.preventDefault();
        const [first] = found;
        if (saving) return;
        if (first && text.trim()) toTask(first.id);
        if (!ref) return;
        if (task.refs.some(({ key }) => key === ref.key)) onClose();
        else void save({ refs: [...task.refs, ref] });
      }}
      ref={form}
    >
      <span className="cht-link-types">
        {LINK_TYPES.map((each) => (
          <button
            aria-pressed={each === type}
            className="cht-pill"
            key={each}
            onClick={() => setType(each)}
            type="button"
          >
            {each === "address" ? "Link" : RELATED[each]}
          </button>
        ))}
      </span>
      <div className="cht-link-field">
        <ui.Input
          aria-label={type === "address" ? "Address" : "Search tasks"}
          onValueChange={setText}
          placeholder={
            type === "address" ? "https://… or buzz://…" : "Search tasks"
          }
          value={text}
        />
        {type === "address" ? (
          <ui.Button disabled={!ref} loading={saving} size="sm" type="submit">
            <Icon name="plus" size={14} />
            Add
          </ui.Button>
        ) : null}
      </div>
      {type === "address" ? (
        <p className="cht-hint">
          A web address, or a Buzz link to a message, commit, review or file.
        </p>
      ) : (
        <div>
          {found.map((other) => (
            <button
              className="cht-found-task"
              disabled={saving}
              key={other.id}
              onClick={() => toTask(other.id)}
              type="button"
            >
              <KindMark kind={other.kind} />
              <span className="cht-cut">{names.task(other.id)}</span>
            </button>
          ))}
          {found.length ? null : <p className="cht-hint">No matching tasks.</p>}
        </div>
      )}
    </form>
  );
}

const REVIEW: Record<
  ReviewState,
  Readonly<{ icon: IconName; name: string }>
> = {
  open: { icon: "reviewOpen", name: "Open" },
  draft: { icon: "reviewDraft", name: "Draft" },
  merged: { icon: "reviewMerged", name: "Merged" },
  closed: { icon: "reviewClosed", name: "Closed" },
};

/** `address` in Markdown, under `title`. */
const linkText = (address: string, title: string | undefined) =>
  title
    ? `[${title.replace(/[!-/:-@[-`{-~]/g, "\\$&")}](<${address}>)`
    : `<${address}>`;

const LinkKind = ({
  kind,
  review,
}: {
  kind: string;
  review?: ReviewState | undefined;
}) => (
  <span className="cht-link-kind">
    {kind}
    {review ? (
      <>
        <span aria-hidden="true">·</span>
        <span className="cht-review" data-review={review}>
          <Icon name={REVIEW[review].icon} size={12} />
          {REVIEW[review].name}
        </span>
      </>
    ) : null}
  </span>
);

function Links({
  adding,
  onAdding,
  task,
}: {
  adding: boolean;
  onAdding(on: boolean): void;
  task: Task;
}) {
  const { conversation, openTask, session, state } = usePage();
  const { Markdown } = conversation.ui;
  const { edit } = useChanges();
  const names = useNames();
  const may = useMayEdit(task);
  const relations = relationsOf(task, state.tasks);
  const reviews = useReviews(task.refs);
  if (!may && !relations.length && !task.refs.length) return null;
  const row = (
    key: string,
    kind: string,
    text: string,
    content: React.ReactNode,
    remove: () => void,
  ) => (
    <div className="cht-link-row" key={key}>
      <div>{content}</div>
      {may ? (
        <button
          aria-label={`Remove link: ${kind} ${text}`}
          className="cht-small-tool"
          onClick={remove}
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
            aria-expanded={adding}
            aria-label={adding ? "Cancel link" : "Add link"}
            className="cht-small-tool"
            onClick={() => onAdding(!adding)}
            type="button"
          >
            <Icon name={adding ? "x" : "plus"} size={14} />
          </button>
        ) : null
      }
      name="Links"
    >
      {may && adding ? (
        <AddLink onClose={() => onAdding(false)} task={task} />
      ) : null}
      {relations.map((relation) => {
        const { kind, task: id } = relation;
        const name = names.task(id);
        return row(
          `${kind} ${id}`,
          RELATED[kind],
          name,
          <>
            <LinkKind kind={RELATED[kind]} />
            {state.tasks.some((other) => other.id === id) ? (
              <button
                className="cht-link-task"
                onClick={() => openTask(id)}
                type="button"
              >
                {name}
              </button>
            ) : (
              <span className="cht-none">
                {state.partial ? "A finished task" : "A deleted task"}
              </span>
            )}
          </>,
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
        const id = reviewIn(ref)?.id;
        const review = id ? reviews.get(id) : undefined;
        const kind = id ? "Review" : "Link";
        const plain = (
          <>
            <LinkKind kind={kind} review={review?.state} />
            {id && !reviews.has(id) ? (
              <span className="cht-none">Loading review…</span>
            ) : address ? (
              // The app knows how to open an address.
              <div className="cht-address">
                <Markdown
                  content={linkText(address, review?.title)}
                  scale="message"
                  session={session}
                />
              </div>
            ) : (
              <span>{refName(ref)}</span>
            )}
          </>
        );
        return row(
          ref.key,
          kind,
          review?.title || refName(ref),
          address ? <LinkCard instead={plain} url={address} /> : plain,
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

/** Draws a task's number, for a panel that has more to say there. */
type ShowNumber = (number: string) => React.ReactElement;

type DetailsProps = Readonly<{
  filling: Form | undefined;
  onFill(form: Form | undefined): void;
  showNumber: ShowNumber | undefined;
  task: Task;
}>;
/** Changes are for later tasks of a series too only while its box is ticked,
 * which another task doesn't keep. */
function Details(props: DetailsProps) {
  const { id } = props.task;
  const [ticked, setTicked] = React.useState<string>();
  const forAll = ticked === id;
  return (
    <ForAllContext.Provider value={forAll}>
      <DetailsOf
        {...props}
        forAll={forAll}
        onForAll={(on) => setTicked(on ? id : undefined)}
      />
    </ForAllContext.Provider>
  );
}
function DetailsOf({
  filling,
  forAll,
  onFill,
  onForAll,
  showNumber = (number) => <span className="cht-id">{number}</span>,
  task,
}: DetailsProps & Readonly<{ forAll: boolean; onForAll(on: boolean): void }>) {
  const { families, session, state, ui } = usePage();
  const { archive } = useChanges();
  const isSplit = families.partsOf(task.id).length > 0;
  const creator = usePeople(session, task.createdBy ? [task.createdBy] : []);
  const may = useMayEdit(task);
  const uploads = useUploads(task);
  const lane = laneFor(state.lanes, task);
  const valueFor = useValues();
  const repeat = useRepeat(task);
  const number = task.number ? `#${task.number}` : "No number";
  const waitForm =
    may && filling === "waiting" ? (
      <Section
        action={
          <button
            aria-label="Cancel waiting for"
            className="cht-small-tool"
            onClick={() => onFill(undefined)}
            type="button"
          >
            <Icon name="x" size={14} />
          </button>
        }
        name="Waiting for"
      >
        <WaitForm onClose={() => onFill(undefined)} task={task} />
      </Section>
    ) : null;
  return (
    <FileDrop className="cht-details" uploads={uploads}>
      {showNumber(number)}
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
      <WaitingNote key={`${task.id} waiting`} task={task} />
      <Field name="Lane" task={task}>
        <LaneMark type={lane.type} />
        <span className="cht-cut">
          {task.status === "canceled" && lane.type !== "canceled"
            ? `${lane.name} (canceled)`
            : lane.name}
        </span>
      </Field>
      {isSplit ? null : (
        <Field name="Subtask of" task={task}>
          {valueFor("Subtask of", task)}
        </Field>
      )}
      {(["Assigned to", "Type", "Priority", "Labels"] as const).map((name) => (
        <Field key={name} name={name} task={task}>
          {valueFor(name, task)}
        </Field>
      ))}
      <Field
        below={
          isDeferred(task, state.lanes) ? <StartLineOf task={task} /> : null
        }
        name="Start date"
        task={task}
      >
        {valueFor("Start date", task)}
      </Field>
      <Field name="Due date" task={task}>
        {valueFor("Due date", task)}
      </Field>
      <Field
        below={<RepeatLines forAll={forAll} onForAll={onForAll} task={task} />}
        name="Repeats"
        task={task}
      >
        {valueFor("Repeats", { ...task, repeat })}
      </Field>
      <Field name="Module" task={task}>
        {valueFor("Module", task)}
      </Field>
      {may && isUnfinished(lane)
        ? (waitForm ?? (
            <WaitingField onEdit={() => onFill("waiting")} task={task} />
          ))
        : null}
      <Subtasks
        adding={filling === "subtask"}
        onAdding={(on) => onFill(on ? "subtask" : undefined)}
        task={task}
      />
      <Links
        adding={filling === "link"}
        onAdding={(on) => onFill(on ? "link" : undefined)}
        task={task}
      />
      <Files task={task} uploads={uploads} />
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
    </FileDrop>
  );
}

function History({ task }: { task: Task }) {
  const { board, session } = usePage();
  const { edit, setStart, tell } = useChanges();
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
    if (field === "start") return void setStart(task, then.start);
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
  { icon: "chat", name: "Chat" },
  { icon: "history", name: "History" },
] as const;
type Tab = (typeof TABS)[number]["name"];

/** The one open stays open for every task, of any channel. */
let current: Tab = "Details";
const watching = new Set<() => void>();
export function showTab(tab: Tab) {
  current = tab;
  for (const changed of watching) changed();
}
const watchTab = (changed: () => void) => {
  watching.add(changed);
  return () => void watching.delete(changed);
};

export function TaskPanel({
  filling,
  handle,
  onAsk,
  onFill,
  showNumber,
  task,
}: {
  /** Its form that is open. */
  filling: Form | undefined;
  /** Its edge to drag, when it is next to the board and not in its place. */
  handle: React.ReactNode;
  onAsk: Ask;
  onFill(form: Form | undefined): void;
  showNumber?: ShowNumber | undefined;
  task: Task;
}) {
  const { openTask, state } = usePage();
  const chosen = React.useSyncExternalStore(watchTab, () => current);
  const tab = state.solo && chosen === "Chat" ? "Details" : chosen;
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
          {TABS.filter(({ name }) => name !== "Chat" || !state.solo).map(
            ({ icon, name }) => (
              <button
                aria-pressed={tab === name}
                key={name}
                onClick={() => showTab(name)}
                type="button"
              >
                <Icon name={icon} />
                {name}
              </button>
            ),
          )}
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
            type="button"
          >
            <Icon name="x" />
          </button>
        ) : null}
      </div>
      <div className="cht-panel-body">
        {tab === "Details" ? (
          <Details
            filling={filling}
            onFill={onFill}
            showNumber={showNumber}
            task={task}
          />
        ) : tab === "Chat" ? (
          <Chat task={task} />
        ) : (
          <History task={task} />
        )}
      </div>
    </aside>
  );
}
