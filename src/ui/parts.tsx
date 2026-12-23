/** Small pieces several pages show. */
import * as React from "react";
import { dayLabel } from "../dates.ts";
import type { Label } from "../settings.ts";
import { laneFor } from "../settings.ts";
import type { Task } from "../task.ts";
import { Icon } from "./icons.tsx";
import { type Person, useMembers, usePage } from "./page.tsx";
import type { CardField } from "./view.ts";

const TINTS = ["blue", "green", "yellow", "purple", "orange", "teal", "indigo"];
const tintOf = (pubkey: string) =>
  TINTS[Number.parseInt(pubkey.slice(0, 6), 16) % TINTS.length];

export function Face({ person }: { person: Person }) {
  const { agent, name, picture, pubkey } = person;
  const [broken, setBroken] = React.useState<string>();
  return (
    <span
      aria-hidden="true"
      className="cht-face"
      data-agent={agent || undefined}
      data-color={tintOf(pubkey)}
      title={name}
    >
      {picture && picture !== broken ? (
        <img alt="" onError={() => setBroken(picture)} src={picture} />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </span>
  );
}

export function Faces({ pubkeys }: { pubkeys: readonly string[] }) {
  const { person } = useMembers();
  if (!pubkeys.length) return null;
  const names = pubkeys.map((pubkey) => person(pubkey).name).join(", ");
  return (
    <span aria-label={`Assigned to ${names}`} className="cht-faces" role="img">
      {pubkeys.slice(0, 3).map((pubkey) => (
        <Face key={pubkey} person={person(pubkey)} />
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
  const { type } = laneFor(state.lanes, task);
  const late = task.due <= today && type !== "done" && type !== "canceled";
  return (
    <span className="cht-chip" data-late={late || undefined}>
      <Icon name="calendar" size={12} />
      {dayLabel(task.due, today)}
    </span>
  );
}

export function Chips({
  hidden = [],
  task,
}: {
  hidden?: readonly CardField[];
  task: Task;
}) {
  const { blocked, state } = usePage();
  const shows = (field: CardField) => !hidden.includes(field);
  const labels = state.labels.filter(
    ({ id }) => shows("labels") && task.labels.includes(id),
  );
  const module = state.modules.find(
    ({ id }) => shows("module") && id === task.module,
  );
  const [first] = labels;
  const due = shows("due") && !!task.due;
  const waits = blocked.has(task.id);
  if (!due && !labels.length && !module && !waits) return null;
  return (
    <span className="cht-chips">
      {waits ? (
        <span className="cht-chip" title="Blocked by an unfinished task">
          <Icon name="hand" size={12} />
          Blocked
        </span>
      ) : null}
      {due ? <DueChip task={task} /> : null}
      {first && labels.length > 2 ? (
        <span
          className="cht-chip"
          title={labels.map(({ name }) => name).join(", ")}
        >
          <LabelDot color={first.color} />
          {labels.length} labels
        </span>
      ) : (
        labels.map((label) => (
          <span className="cht-chip" key={label.id}>
            <LabelDot color={label.color} />
            {label.name}
          </span>
        ))
      )}
      {module ? (
        <span
          className="cht-chip"
          title={module.description || `Module: ${module.name}`}
        >
          <Icon name="module" size={12} />
          {module.name}
        </span>
      ) : null}
    </span>
  );
}
