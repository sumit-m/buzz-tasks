/** The tasks at a glance: in numbers, by when they are due, by who has them. */
import * as React from "react";
import type { Filters } from "../filters.ts";
import { overviewOf, percentOf } from "../overview.ts";
import { isUnfinished, type LaneType, laneFor } from "../settings.ts";
import type { Task } from "../task.ts";
import { presses, Title } from "./Board.tsx";
import {
  Icon,
  type IconName,
  KindTile,
  LANE_TYPE_NAME,
  LaneMark,
  PriorityMark,
} from "./icons.tsx";
import { useMembers, usePage } from "./page.tsx";
import {
  DueChip,
  Face,
  Faces,
  LabelDot,
  useWaitsForMe,
  WaitsLine,
} from "./parts.tsx";

/** Rows of a card's list. */
const LISTED = 8;
const PROGRESS: readonly LaneType[] = ["done", "doing", "todo", "backlog"];

/** What a press leads to: the tasks a filter leaves, or a lane of all. */
export type Show = (
  to: Readonly<{ filters?: Partial<Filters>; lane?: LaneType }>,
) => void;

function Group({
  children,
  icon,
  title,
}: {
  children: React.ReactNode;
  icon: IconName;
  title: string;
}) {
  return (
    <section aria-label={title} className="cht-group">
      <h2>
        <Icon name={icon} size={18} />
        {title}
      </h2>
      {children}
    </section>
  );
}

const Nothing = ({ children }: { children: React.ReactNode }) => (
  <p className="cht-none">{children}</p>
);

export function Overview({
  onRename,
  onShow,
  renaming,
  related,
  selected,
}: {
  onRename(id: string | undefined): void;
  onShow: Show;
  renaming: string | undefined;
  related: ReadonlySet<string>;
  selected: string | undefined;
}) {
  const { state, today, viewer } = usePage();
  const { person } = useMembers();
  const { labels, lanes, modules, tasks } = state;
  const { count, dueSoon, finished, loads, open, overdue, progress, waiting } =
    React.useMemo(() => overviewOf(tasks, lanes, today), [tasks, lanes, today]);
  const waitsForMe = useWaitsForMe();
  const all = { done: count("done"), total: open + count("done") };
  const rows = (listed: readonly Task[]) =>
    listed
      .slice(0, LISTED)
      .map((task) => (
        <Row
          key={task.id}
          onRename={onRename}
          renaming={task.id === renaming}
          related={related.has(task.id)}
          selected={task.id === selected}
          task={task}
        />
      ));
  const people = [...loads.keys()]
    .filter(Boolean)
    .map(person)
    .sort(
      (a, b) =>
        Number(b.pubkey === viewer) - Number(a.pubkey === viewer) ||
        a.name.localeCompare(b.name),
    );
  const part = (
    id: string,
    name: string,
    mark: React.ReactNode,
    has: (task: Task) => boolean,
    filters: Partial<Filters>,
  ) => {
    const { done, total } = progress(has);
    return (
      <button
        className="cht-part"
        key={id}
        onClick={() => onShow({ filters })}
        type="button"
      >
        <span>
          {mark}
          <span className="cht-cut">{name}</span>
          <small>
            {done}/{total}
          </small>
        </span>
        <i>
          <b style={{ width: `${percentOf({ done, total })}%` }} />
        </i>
      </button>
    );
  };
  /** The viewer's first, then those that someone else can move on. */
  const urgency = (task: Task) =>
    waitsForMe(task) ? 0 : task.waiting?.person ? 1 : 2;
  return (
    <div className="cht-overview">
      {waiting.length ? (
        <Group icon="hourglass" title="Waiting">
          <div className="cht-rows cht-all-waiting">
            {[...waiting]
              .sort((a, b) => urgency(a) - urgency(b))
              .map((task) => (
                <Row
                  key={task.id}
                  onRename={onRename}
                  renaming={task.id === renaming}
                  related={related.has(task.id)}
                  selected={task.id === selected}
                  task={task}
                  waiting
                />
              ))}
          </div>
        </Group>
      ) : null}
      <div className="cht-numbers">
        <Tile
          mark={<LaneMark type="todo" />}
          name="Open"
          number={open}
          onPress={() => onShow({})}
        />
        <Tile
          mark={<LaneMark type="doing" />}
          name="In progress"
          number={count("doing")}
          onPress={() => onShow({ lane: "doing" })}
          tone="doing"
        />
        <Tile
          mark={<Icon name="alert" />}
          name="Overdue"
          number={overdue}
          onPress={() => onShow({ filters: { dues: ["overdue"] } })}
          tone="overdue"
        />
        <Tile
          mark={<LaneMark type="done" />}
          name="Done"
          number={count("done")}
          onPress={() => onShow({ lane: "done" })}
          tone="done"
        />
      </div>
      <Group icon="chart" title="Progress">
        <div aria-hidden="true" className="cht-progress">
          {PROGRESS.filter(count).map((type) => (
            <span
              data-lane-type={type}
              key={type}
              style={{ flexGrow: count(type) }}
            />
          ))}
        </div>
        <div className="cht-legend">
          {PROGRESS.map((type) => (
            <span data-lane-type={type} key={type}>
              {LANE_TYPE_NAME[type]} {count(type)}
            </span>
          ))}
          <strong>{percentOf(all)}% done</strong>
        </div>
      </Group>
      <div className="cht-pair">
        <Group icon="calendar" title="Due soon">
          {dueSoon.length ? (
            <div className="cht-rows">
              {rows(dueSoon)}
              {dueSoon.length > LISTED ? (
                <button
                  className="cht-plain"
                  onClick={() =>
                    onShow({ filters: { dues: ["overdue", "week"] } })
                  }
                  type="button"
                >
                  {dueSoon.length - LISTED} more
                </button>
              ) : null}
            </div>
          ) : (
            <Nothing>Nothing due in the next 7 days.</Nothing>
          )}
        </Group>
        <Group icon="completed" title="Recently completed">
          {finished.length ? (
            <div className="cht-rows">{rows(finished)}</div>
          ) : (
            <Nothing>Nothing finished yet.</Nothing>
          )}
        </Group>
      </div>
      <Group icon="users" title="Assigned tasks">
        {open ? (
          <div className="cht-loads">
            {[...people.map(({ pubkey }) => pubkey), ""].map((pubkey) => {
              const load = loads.get(pubkey);
              return load ? (
                <button
                  className="cht-load"
                  key={pubkey}
                  onClick={() => onShow({ filters: { assignees: [pubkey] } })}
                  type="button"
                >
                  {pubkey ? (
                    <Face person={person(pubkey)} />
                  ) : (
                    <span className="cht-nobody">
                      <Icon name="user" size={14} />
                    </span>
                  )}
                  <span className="cht-cut">
                    {pubkey ? person(pubkey).name : "Unassigned"}
                  </span>
                  <small>
                    {load.overdue ? <em>{load.overdue} overdue</em> : null}
                    {load.doing ? <span>{load.doing} in progress</span> : null}
                  </small>
                  <strong>{load.open} open</strong>
                </button>
              ) : null;
            })}
          </div>
        ) : (
          <Nothing>No open tasks.</Nothing>
        )}
      </Group>
      <div className="cht-pair">
        <Group icon="tag" title="Labels">
          {labels.length ? (
            <div className="cht-rows">
              {labels.map(({ color, id, name }) =>
                part(
                  id,
                  name,
                  <LabelDot color={color} />,
                  (task) => task.labels.includes(id),
                  { labels: [id] },
                ),
              )}
            </div>
          ) : (
            <Nothing>No labels yet.</Nothing>
          )}
        </Group>
        <Group icon="module" title="Modules">
          {modules.some(({ archived }) => !archived) ? (
            <div className="cht-rows">
              {modules
                .filter(({ archived }) => !archived)
                .map(({ id, name }) =>
                  part(id, name, null, (task) => task.module === id, {
                    modules: [id],
                  }),
                )}
            </div>
          ) : (
            <Nothing>No modules yet.</Nothing>
          )}
        </Group>
      </div>
    </div>
  );
}

function Tile({
  mark,
  name,
  number,
  onPress,
  tone,
}: {
  mark: React.ReactNode;
  name: string;
  number: number;
  onPress(): void;
  tone?: string;
}) {
  return (
    <button className="cht-number" onClick={onPress} type="button">
      <span data-tone={tone}>
        {mark}
        {name}
      </span>
      <strong>{number}</strong>
    </button>
  );
}

/** What fits beside another list: no labels, no module. */
function Row({
  onRename,
  renaming,
  related,
  selected,
  task,
  waiting = false,
}: {
  onRename(id: string | undefined): void;
  renaming: boolean;
  related: boolean;
  selected: boolean;
  task: Task;
  /** Says what it waits for. */
  waiting?: boolean;
}) {
  const { openTask, state } = usePage();
  const waitsForMe = useWaitsForMe();
  const open = isUnfinished(laneFor(state.lanes, task));
  return (
    <div
      // No renaming by a double press: the first moves what is below it.
      {...presses(() => openTask(selected ? undefined : task.id), undefined)}
      className="cht-task-row"
      data-related={related || undefined}
      data-selected={selected || undefined}
      data-task={task.id}
      data-waiting={(waiting && waitsForMe(task)) || undefined}
    >
      <KindTile kind={task.kind} />
      <span className="cht-row-id">
        {task.number ? `#${task.number}` : null}
      </span>
      <Title
        {...(renaming ? { onRenamed: () => onRename(undefined) } : {})}
        task={task}
      />
      {waiting ? <WaitsLine task={task} /> : null}
      {open && task.priority !== "none" ? (
        <PriorityMark priority={task.priority} size={14} />
      ) : null}
      {open ? <DueChip task={task} /> : null}
      <Faces pubkeys={task.assignees} />
    </div>
  );
}
