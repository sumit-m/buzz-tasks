/** A task's fields as rows, in its details and in New task. */
import * as React from "react";
import { dayLabel, momentLabel } from "../dates.ts";
import { ruleName } from "../repeat.ts";
import { laneFor } from "../settings.ts";
import type { TaskFields } from "../task.ts";
import {
  Icon,
  KIND_NAME,
  KindMark,
  LaneMark,
  PRIORITY_NAME,
  PriorityBars,
  PriorityMark,
} from "./icons.tsx";
import { useMembers, usePage } from "./page.tsx";
import { Face, LabelDot } from "./parts.tsx";
import { Menu } from "./popover.tsx";

export const FIELDS = [
  "Lane",
  "Assigned to",
  "Priority",
  "Type",
  "Labels",
  "Module",
  "Start date",
  "Due date",
  "Repeats",
] as const;
export type FieldName = (typeof FIELDS)[number];

const ICON: Record<FieldName | "Channel", React.ReactNode> = {
  Channel: <Icon name="hash" />,
  Lane: <Icon name="lane" />,
  "Assigned to": <Icon name="user" />,
  Type: <Icon name="type" />,
  Priority: <PriorityBars priority="high" />,
  Labels: <Icon name="tag" />,
  "Start date": <Icon name="clock" />,
  "Due date": <Icon name="calendar" />,
  Repeats: <Icon name="repeat" />,
  Module: <Icon name="module" />,
};
/** Several values, with a + to change them, rather than one to press. */
const MANY: readonly string[] = ["Assigned to", "Labels"];
const nothing = (name: string) => (name === "Repeats" ? "Never" : "None");

export const FieldLabel = ({ name }: { name: keyof typeof ICON }) => (
  <span className="cht-field-name">
    {ICON[name]}
    {name}
  </span>
);

export function FieldRow({
  below,
  children,
  choices,
  name,
}: {
  /** A line of its own, above the next field. */
  below?: React.ReactNode;
  /** Its value; null for none. */
  children: React.ReactNode;
  /** What it can be set to; without, it only shows. */
  choices?: React.ReactNode;
  name: FieldName;
}) {
  const many = MANY.includes(name);
  const empty = nothing(name);
  return (
    <>
      <div className="cht-field" data-below={below ? "" : undefined}>
        <FieldLabel name={name} />
        <span className="cht-value">
          {many || !choices
            ? (children ??
              (choices ? null : <span className="cht-none">{empty}</span>))
            : null}
          {choices ? (
            <Menu
              align="end"
              className={many ? "cht-plus" : "cht-control"}
              label={name}
              trigger={
                many ? <Icon name="plus" size={12} /> : (children ?? empty)
              }
            >
              {choices}
            </Menu>
          ) : null}
        </span>
      </div>
      {below}
    </>
  );
}

/** What each field of a task says; null for one that isn't set. */
export function useValues(): (
  name: FieldName,
  task: TaskFields,
) => React.ReactNode {
  const { state, today } = usePage();
  const { person } = useMembers();
  return (name, task) => {
    switch (name) {
      case "Lane": {
        const lane = laneFor(state.lanes, { lane: task.lane, status: "open" });
        return (
          <>
            <LaneMark type={lane.type} />
            <span className="cht-cut">{lane.name}</span>
          </>
        );
      }
      case "Assigned to":
        return task.assignees.length
          ? task.assignees.map((pubkey) => (
              <span className="cht-chip" key={pubkey}>
                <Face person={person(pubkey)} />
                <span className="cht-cut">{person(pubkey).name}</span>
              </span>
            ))
          : null;
      case "Type":
        return (
          <>
            <KindMark kind={task.kind} />
            {KIND_NAME[task.kind]}
          </>
        );
      case "Priority":
        return (
          <>
            <PriorityMark priority={task.priority} />
            {PRIORITY_NAME[task.priority]}
          </>
        );
      case "Labels": {
        const labels = state.labels.filter(({ id }) =>
          task.labels.includes(id),
        );
        return labels.length
          ? labels.map((label) => (
              <span className="cht-chip" key={label.id}>
                <LabelDot color={label.color} />
                <span className="cht-cut">{label.name}</span>
              </span>
            ))
          : null;
      }
      case "Module": {
        const module = state.modules.find(({ id }) => id === task.module);
        return module ? <span className="cht-cut">{module.name}</span> : null;
      }
      case "Start date":
        return task.start ? (
          <>
            <Icon name="clock" />
            {momentLabel(task.start, today)}
          </>
        ) : null;
      case "Due date":
        return task.due ? (
          <>
            <Icon name="calendar" />
            {dayLabel(task.due, today)}
          </>
        ) : null;
      case "Repeats":
        return task.repeat ? (
          <>
            <Icon name="repeat" />
            <span className="cht-cut">{ruleName(task.repeat)}</span>
          </>
        ) : null;
    }
  };
}
