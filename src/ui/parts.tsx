/** Small pieces several pages show. */
import * as React from "react";
import { itemsIn } from "../checklist.ts";
import { dayLabel, dayOf } from "../dates.ts";
import { ruleText } from "../repeat.ts";
import { mergedOf } from "../reviews.ts";
import type { Label, Lanes } from "../settings.ts";
import { isUnfinished, laneFor } from "../settings.ts";
import {
  type Deferred,
  isDeferred,
  type Look,
  lookOf,
  startHint,
  startText,
} from "../start.ts";
import { type Progress, progressOf } from "../subtasks.ts";
import type { Task } from "../task.ts";
import { Icon, type IconName } from "./icons.tsx";
import { Hint, type Person, useMembers, usePage } from "./page.tsx";
import { useReviews } from "./reviews.ts";
import type { CardField } from "./view.ts";

/** A part of a task's panel, under its own heading. */
export function Section({
  about,
  action,
  children,
  name,
}: {
  /** A few words beside its name. */
  about?: string | undefined;
  action?: React.ReactNode;
  children?: React.ReactNode;
  name: string;
}) {
  return (
    <section aria-label={name} className="cht-section">
      <header>
        <h3>
          {name}
          {about ? <span className="cht-about">{about}</span> : null}
        </h3>
        {action}
      </header>
      {children}
    </section>
  );
}

const TINTS = ["blue", "green", "yellow", "purple", "orange", "teal", "indigo"];
const tintOf = (pubkey: string) =>
  TINTS[Number.parseInt(pubkey.slice(0, 6), 16) % TINTS.length];

export function Face({
  hint = false,
  person,
}: {
  /** For where the name isn't beside it. */
  hint?: boolean;
  person: Person;
}) {
  const { agent, name, picture, pubkey } = person;
  const [broken, setBroken] = React.useState<string>();
  const face = (
    <span
      aria-hidden="true"
      className="cht-face"
      data-agent={agent || undefined}
      data-color={tintOf(pubkey)}
    >
      {picture && picture !== broken ? (
        <img alt="" onError={() => setBroken(picture)} src={picture} />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </span>
  );
  return hint ? <Hint text={name}>{face}</Hint> : face;
}

export function Faces({ pubkeys }: { pubkeys: readonly string[] }) {
  const { person } = useMembers();
  if (!pubkeys.length) return null;
  const names = pubkeys.map((pubkey) => person(pubkey).name).join(", ");
  return (
    <span aria-label={`Assigned to ${names}`} className="cht-faces" role="img">
      {pubkeys.slice(0, 3).map((pubkey) => (
        <Face hint key={pubkey} person={person(pubkey)} />
      ))}
      {pubkeys.length > 3 ? (
        <span className="cht-face">+{pubkeys.length - 3}</span>
      ) : null}
    </span>
  );
}

export const LabelDot = ({ color }: { color: Label["color"] }) => (
  <i className="cht-dot" data-color={color} />
);

export function DueChip({ task }: { task: Task }) {
  const { state, today } = usePage();
  if (!task.due) return null;
  const late = task.due <= today && isUnfinished(laneFor(state.lanes, task));
  return (
    <span className="cht-chip" data-late={late || undefined}>
      <Icon name="calendar" size={12} />
      {dayLabel(task.due, today)}
    </span>
  );
}

const START_ICON: Record<Look, IconName> = {
  missed: "clockAlert",
  plain: "clock",
  set: "clockCheck",
  unset: "clockAsk",
};
type Starting = Readonly<{
  lanes: Lanes;
  person(pubkey: string): Person;
  task: Task;
  today: string;
}>;
const hintOf = (task: Deferred, { person, today }: Starting) =>
  startHint(
    task,
    (pubkey) => person(pubkey).agent,
    (pubkey) => person(pubkey).name,
    today,
  );
const lookFor = (task: Deferred, { person, today }: Starting) =>
  lookOf(task, (pubkey) => person(pubkey).agent, today);

/** When an unstarted task starts, in color whether its agents have a timer. */
export function StartChip(props: Starting) {
  const { lanes, task, today } = props;
  if (!isDeferred(task, lanes)) return null;
  const look = lookFor(task, props);
  return (
    <Hint text={hintOf(task, props)}>
      <span
        className="cht-chip"
        data-late={look === "missed" || undefined}
        data-start={look}
      >
        <Icon name={START_ICON[look]} size={12} />
        {startText(task, today)}
      </span>
    </Hint>
  );
}
/** The same as a clock in a card's corner, which leaves its chip the day. */
export function StartClock({ task }: { task: Task }) {
  const { state, today } = usePage();
  const { person } = useMembers();
  if (!isDeferred(task, state.lanes)) return null;
  const starting = { lanes: state.lanes, person, task, today };
  const look = lookFor(task, starting);
  const hint = hintOf(task, starting);
  return (
    <Hint text={hint}>
      <span
        aria-label={hint}
        className="cht-start-clock"
        data-start={look}
        role="img"
      >
        <Icon name={START_ICON[look]} size={14} />
      </span>
    </Hint>
  );
}
function StartDay({ task }: { task: Task }) {
  const { state, today } = usePage();
  if (!isDeferred(task, state.lanes)) return null;
  const missed = dayOf(new Date(task.start * 1000)) < today;
  return (
    <span className="cht-chip" data-late={missed || undefined}>
      {startText(task, today)}
    </span>
  );
}

/** That `parent` is split, and this is a part of it: a card has no room for
 * its name. */
export function SubtaskSign({ task }: { task: Task }) {
  const parent = usePage().families.parentOf(task.id);
  if (!parent) return null;
  const hint = subtaskOf(parent);
  return (
    <Hint text={hint}>
      <span aria-label={hint} className="cht-start-clock" role="img">
        <Icon name="stack" size={14} />
      </span>
    </Hint>
  );
}
const subtaskOf = ({ number, title }: Task) => `Subtask of #${number} ${title}`;
/** The same in a row, with its name beside the task's own. */
export const ParentName = ({ parent }: { parent: Task | undefined }) =>
  parent ? (
    <Hint text={subtaskOf(parent)}>
      <span className="cht-parent">
        <Icon name="stack" size={15} />
        <span>{parent.title}</span>
      </span>
    </Hint>
  ) : null;

/** How many subtasks are done; only those that aren't where `partial` leaves
 * the others out. */
export const ProgressChip = ({
  partial = false,
  progress: { all, done },
}: {
  partial?: boolean;
  progress: Progress;
}) => (
  <Hint
    text={
      partial
        ? `Subtasks: ${all} unfinished`
        : `Subtasks: ${done} of ${all} done`
    }
  >
    <span className="cht-chip">
      <Icon name="stack" size={12} />
      {partial ? all : `${done}/${all}`}
    </span>
  </Hint>
);
export function useProgress({ id }: Task): Progress {
  const { families, state } = usePage();
  return progressOf(families.partsOf(id), state.lanes);
}

/** That it comes back. */
export const RepeatMark = ({ task: { repeat } }: { task: Task }) =>
  repeat ? (
    <Hint text={`Repeats ${ruleText(repeat)}`}>
      <span className="cht-repeats">
        <Icon name="repeat" size={13} />
      </span>
    </Hint>
  ) : null;

/** Whether `task` can't go on without the viewer. */
export function useWaitsForMe(): (task: Task) => boolean {
  const { state, viewer } = usePage();
  return (task) =>
    task.waiting?.person === viewer && isWaiting(task, state.lanes);
}
const isWaiting = (task: Task, lanes: Lanes) =>
  !!task.waiting && !task.archived && isUnfinished(laneFor(lanes, task));

/** What `task` waits for, as the viewer reads it. */
export function Waits({
  children,
  task,
}: {
  children(title: string, reason: string): React.ReactElement;
  task: Task;
}) {
  const { state, viewer } = usePage();
  const { person } = useMembers();
  const { waiting } = task;
  if (!waiting || !isWaiting(task, state.lanes)) return null;
  const asker =
    waiting.by && waiting.by !== viewer ? ` · ${person(waiting.by).name}` : "";
  return children(
    waiting.person === viewer
      ? `Waiting for you${asker}`
      : waiting.person
        ? `Waiting for ${person(waiting.person).name}`
        : "Waiting",
    waiting.reason,
  );
}

/** The same on one line, or an icon where there is no room for it. */
export const WaitsLine = ({ task }: { task: Task }) => (
  <Waits task={task}>
    {(title, reason) => (
      <Hint text={`${title}: ${reason}`}>
        <span className="cht-waits-line">
          <Icon name="hourglass" size={14} />
          <span className="cht-cut">
            {title}: {reason}
          </span>
        </span>
      </Hint>
    )}
  </Waits>
);

/** How much of the checklist in its notes is done. */
function useChecklist({ notes }: Task) {
  return React.useMemo(() => {
    const items = itemsIn(notes);
    return { done: items.filter(({ done }) => done).length, all: items.length };
  }, [notes]);
}

function MergedChip({ all, merged }: { all: number; merged: number }) {
  const done = merged === all;
  const some = `${merged} of ${all} linked reviews ${merged === 1 ? "is" : "are"} merged`;
  const every =
    all === 1 ? "The linked review is merged" : "All linked reviews are merged";
  return (
    <Hint text={done ? every : some}>
      <span className="cht-chip" data-merged={done || undefined}>
        <Icon name="reviewMerged" size={12} />
        {done ? "Merged" : `${merged} of ${all} merged`}
      </span>
    </Hint>
  );
}

/** Only for a task that isn't finished, to tell that it may be. */
function useMerged(task: Task, shown: boolean) {
  const { state } = usePage();
  const unfinished = !task.archived && isUnfinished(laneFor(state.lanes, task));
  const refs = shown && unfinished ? task.refs : [];
  return mergedOf(refs, useReviews(refs));
}

export function Chips({
  clock = false,
  hidden = [],
  task,
}: {
  /** Its start shows as a clock beside these. */
  clock?: boolean;
  hidden?: readonly CardField[];
  task: Task;
}) {
  const { blocked, state, today } = usePage();
  const { person } = useMembers();
  const shows = (field: CardField) => !hidden.includes(field);
  const labels = state.labels.filter(
    ({ id }) => shows("labels") && task.labels.includes(id),
  );
  const module = state.modules.find(
    ({ id }) => shows("module") && id === task.module,
  );
  const [first] = labels;
  const due = shows("due") && !!task.due;
  const starts = shows("start") && isDeferred(task, state.lanes);
  const waits = blocked.has(task.id);
  const { all, done } = useChecklist(task);
  const progress = useProgress(task);
  const parts = shows("checklist") && progress.all > 0;
  // One count is enough, and the subtasks say more.
  const checklist = shows("checklist") && all > 0 && !parts;
  const reviews = useMerged(task, shows("reviews"));
  const files = shows("files") ? task.files.length : 0;
  if (
    !due &&
    !starts &&
    !reviews &&
    !parts &&
    !checklist &&
    !labels.length &&
    !module &&
    !files &&
    !waits
  )
    return null;
  return (
    <span className="cht-chips">
      {waits ? (
        <Hint text="Blocked by an unfinished task">
          <span className="cht-chip" data-blocked>
            <Icon name="hand" size={12} />
            <span>Blocked</span>
          </span>
        </Hint>
      ) : null}
      {starts && clock ? <StartDay task={task} /> : null}
      {starts && !clock ? (
        <StartChip
          lanes={state.lanes}
          person={person}
          task={task}
          today={today}
        />
      ) : null}
      {reviews ? <MergedChip {...reviews} /> : null}
      {due ? <DueChip task={task} /> : null}
      {parts ? (
        <ProgressChip partial={state.partial} progress={progress} />
      ) : null}
      {checklist ? (
        <Hint text={`Checklist: ${done} of ${all} done`}>
          <span className="cht-chip">
            <Icon name="checklist" size={12} />
            {done}/{all}
          </span>
        </Hint>
      ) : null}
      {first && labels.length > 2 ? (
        <Hint text={labels.map(({ name }) => name).join(", ")}>
          <span className="cht-chip">
            <LabelDot color={first.color} />
            {labels.length} labels
          </span>
        </Hint>
      ) : (
        labels.map((label) => (
          <span className="cht-chip" key={label.id}>
            <LabelDot color={label.color} />
            {label.name}
          </span>
        ))
      )}
      {module ? (
        <Hint text={module.description}>
          <span className="cht-chip">
            <Icon name="module" size={12} />
            {module.name}
          </span>
        </Hint>
      ) : null}
      {files ? (
        <Hint text={files === 1 ? "1 file" : `${files} files`}>
          <span className="cht-chip">
            <Icon name="paperclip" size={12} />
            {files}
          </span>
        </Hint>
      ) : null}
    </span>
  );
}
