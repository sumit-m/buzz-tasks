/** How a task comes back: the picker, and what shows below the field. */
import * as React from "react";
import { dateLabel, dayOf, WEEKDAYS, weekdayOf } from "../dates.ts";
import { toggled } from "../filters.ts";
import {
  againText,
  comesAgain,
  comingDates,
  newestOf,
  ordinal,
  type Repeat,
  type Repeating,
  repeating,
  repeatingFrom,
} from "../repeat.ts";
import { isUnstarted, seconds } from "../start.ts";
import type { Task } from "../task.ts";
import { Calendar } from "./choices.tsx";
import { Icon } from "./icons.tsx";
import { Hint, useChanges, usePage } from "./page.tsx";
import { MenuItem, MenuLine } from "./popover.tsx";

const EVERY = { week: [1, 2, 3, 4], month: [1, 2, 3, 6, 12] } as const;
const everyText = (every: number, unit: "week" | "month") =>
  every === 1 ? `Every ${unit}` : `Every ${every} ${unit}s`;
/** Two rows of them. */
const DATES = 8;

export function RepeatChoices({
  onChange,
  start,
  value,
}: {
  onChange(rule: Repeating | undefined): void;
  /** The day it starts, for the first choice. */
  start: string;
  value: Repeat | undefined;
}) {
  const { today } = usePage();
  const [choosing, setChoosing] = React.useState<"every" | "ends">();
  const back = (name: string) => (
    <>
      <MenuItem icon="back" keepOpen onSelect={() => setChoosing(undefined)}>
        {name}
      </MenuItem>
      <MenuLine />
    </>
  );
  if (value && choosing === "every")
    return (
      <>
        {back("How often")}
        {EVERY[value.unit].map((every) => (
          <MenuItem
            checked={every === value.every}
            keepOpen
            key={every}
            onSelect={() => {
              setChoosing(undefined);
              onChange({ ...value, every });
            }}
          >
            {everyText(every, value.unit)}
          </MenuItem>
        ))}
      </>
    );
  if (value && choosing === "ends") {
    const end = (until: string | undefined) => {
      setChoosing(undefined);
      onChange({ ...value, until });
    };
    return (
      <>
        {back("Ends")}
        <MenuItem
          checked={!value.until}
          keepOpen
          onSelect={() => end(undefined)}
        >
          Never
        </MenuItem>
        <div className="cht-due">
          <Calendar
            from={value.for}
            onChoose={end}
            today={today}
            value={value.until}
          />
        </div>
      </>
    );
  }
  const { skip, until } = value ?? {};
  const rest = { every: 1, ...(until && { until }), ...(skip && { skip }) };
  const day = Number(start.slice(8));
  const units = [
    ["Never", undefined, undefined],
    ["Weekly", "week", { ...rest, unit: "week", days: [weekdayOf(start)] }],
    ["Monthly", "month", { ...rest, unit: "month", day }],
  ] as const;
  return (
    <div className="cht-due cht-repeat">
      <div className="cht-units">
        {units.map(([name, unit, rule]) => (
          <button
            aria-pressed={value?.unit === unit}
            className="cht-control"
            key={name}
            onClick={() => value?.unit === unit || onChange(rule)}
            type="button"
          >
            {name}
          </button>
        ))}
      </div>
      {value ? (
        <>
          <div className="cht-repeat-line">
            <Icon name="repeat" />
            How often
            <button
              className="cht-control"
              onClick={() => setChoosing("every")}
              type="button"
            >
              {everyText(value.every, value.unit)}
              <Icon name="caret" size={14} />
            </button>
          </div>
          {value.unit === "week" ? (
            <div className="cht-days">
              {WEEKDAYS.map((name, at) => (
                <button
                  aria-pressed={value.days.includes(at)}
                  key={name}
                  onClick={() => {
                    const days = [...toggled(value.days, at)].sort();
                    if (days.length) onChange({ ...value, days });
                  }}
                  type="button"
                >
                  {name}
                </button>
              ))}
            </div>
          ) : (
            <MonthDay onChange={onChange} start={day} value={value} />
          )}
          <div className="cht-repeat-line cht-repeat-ends">
            <Icon name="calendar" />
            Ends
            <button
              className="cht-control"
              onClick={() => setChoosing("ends")}
              type="button"
            >
              {value.until ? dateLabel(value.until, today) : "Never"}
              <Icon name="caret" size={14} />
            </button>
          </div>
          <Dates onChange={onChange} value={value} />
        </>
      ) : null}
    </div>
  );
}

function MonthDay({
  onChange,
  start,
  value,
}: {
  onChange(rule: Repeating): void;
  start: number;
  value: Repeat & { unit: "month" };
}) {
  const day = value.day === "last" ? start : value.day;
  return (
    <div className="cht-month-day">
      {([day, "last"] as const).map((one) => (
        <label key={one}>
          <input
            checked={value.day === one}
            onChange={() => onChange({ ...value, day: one })}
            type="radio"
          />
          {one === "last"
            ? "On the last day of the month"
            : `On the ${ordinal(one)}`}
        </label>
      ))}
      {value.day !== "last" && value.day > 28 ? (
        <p className="cht-hint">Shorter months use their last day.</p>
      ) : null}
    </div>
  );
}

function Dates({
  onChange,
  value,
}: {
  onChange(rule: Repeating): void;
  value: Repeat;
}) {
  const dates = comingDates(value, DATES);
  if (!dates.length) return null;
  return (
    <>
      <div className="cht-repeat-line">Coming dates. Click one to skip it.</div>
      <div className="cht-dates">
        {dates.map((date) => (
          <button
            aria-pressed={value.skip.includes(date)}
            className="cht-chip"
            key={date}
            onClick={() =>
              onChange({ ...value, skip: toggled(value.skip, date) })
            }
            type="button"
          >
            {/* Without the year, which their order says. */}
            {dateLabel(date, date)}
          </button>
        ))}
      </div>
    </>
  );
}

/** The one of a series to change how it goes on: the last there is, or this
 * one when that was deleted. */
function useNewest(task: Task): Task {
  const { state } = usePage();
  return newestOf(task, state.tasks) ?? task;
}
/** How it goes on from here, which the last one of its series says. */
export function useRepeat(task: Task): Repeat | undefined {
  const newest = useNewest(task);
  return newest.next ? undefined : newest.repeat;
}

/** Saved, and its agents told, once the menu closes. */
export function RepeatChoicesOf({ task }: { task: Task }) {
  const { state } = usePage();
  const { setRepeat } = useChanges();
  const newest = useNewest(task);
  const [rule, setRule] = React.useState<Repeating | undefined>(
    useRepeat(task),
  );
  const [changed, setChanged] = React.useState(false);
  const latest = React.useRef(() => {});
  latest.current = () => {
    if (changed) void setRepeat(newest, rule);
  };
  React.useEffect(() => () => latest.current(), []);
  const now = seconds();
  return (
    <RepeatChoices
      onChange={(next) => {
        setRule(next);
        setChanged(true);
      }}
      start={dayOf(new Date((newest.start ?? now) * 1000))}
      value={
        rule &&
        (isUnstarted(newest, state.lanes)
          ? repeating(rule, newest, now).repeat
          : repeatingFrom(rule, newest, now))
      }
    />
  );
}

/** When it comes back, and whether changes to it are for later ones too. */
export function RepeatLines({
  forAll,
  onForAll,
  task,
}: {
  forAll: boolean;
  onForAll(forAll: boolean): void;
  task: Task;
}) {
  const { board, openTask, state, today, ui } = usePage();
  const { lanes, tasks } = state;
  const newest = useNewest(task);
  const next = tasks.find(({ previous }) => previous === task.id);
  const later =
    newest === task
      ? comesAgain(task)
      : isUnstarted(newest, lanes) && !task.archived;
  const line = next ? (
    <>
      Next:{" "}
      <button
        className="cht-again"
        onClick={() => openTask(next.id)}
        type="button"
      >
        #{next.number}
      </button>
      {next.start && isUnstarted(next, lanes)
        ? `, starts ${dateLabel(dayOf(new Date(next.start * 1000)), today)}`
        : null}
    </>
  ) : task.repeat && !task.next ? (
    againText(task.repeat, today)
  ) : null;
  if (!line && !later) return null;
  return (
    <div className="cht-repeat-lines">
      {line ? <span>{line}</span> : null}
      {later && board.can("editTasks") && !task.newer ? (
        <Hint text="Leave it off to change only this task. The lane, links and files always stay with this one, and later ones keep their days.">
          <span className="cht-for-all">
            <ui.Checkbox
              checked={forAll}
              label="Apply changes to all later tasks"
              onCheckedChange={onForAll}
            />
          </span>
        </Hint>
      ) : null}
    </div>
  );
}
