/** The tasks themselves: lanes side by side, or one list by lane. */
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import * as React from "react";
import {
  matches,
  NO_FILTERS,
  orderAt,
  startsUnder,
  toggled,
} from "../filters.ts";
import { isUnfinished, type Lane, laneFor } from "../settings.ts";
import { type Swimlane, type Swimlanes, swimlanesOf } from "../swimlanes.ts";
import type { Priority, Task, TaskFields } from "../task.ts";
import { type Point, useUnderPointer } from "./drag.ts";
import {
  Icon,
  KindTile,
  LaneMark,
  PRIORITY_NAME,
  PriorityMark,
} from "./icons.tsx";
import {
  type LaneDialog,
  LaneHead,
  LaneName,
  LaneStrip,
  LaneStripHead,
} from "./Lanes.tsx";
import { useLaneOrder } from "./laneOrder.ts";
import { Hint, isEnter, onEscape, useChanges, usePage } from "./page.tsx";
import {
  Chips,
  Faces,
  LabelDot,
  ParentName,
  RepeatMark,
  StartClock,
  SubtaskSign,
  useProgress,
  useWaitsForMe,
  Waits,
  WaitsLine,
} from "./parts.tsx";
import {
  type CardField,
  DONE_NAME,
  foldOf,
  useDisplay,
  useView,
} from "./view.ts";

export type Column = Readonly<{
  lane: Lane;
  shown: readonly Task[];
  /** Those filters hide too, in the lane's order. */
  all: readonly Task[];
  /** How many were finished too long ago to show. */
  older: number;
}>;
type Props = Readonly<{
  columns: readonly Column[];
  /** Some tasks may be left out by a filter or a search. */
  narrowed: boolean;
  selected: string | undefined;
  /** The parent or subtasks of that one. */
  related: ReadonlySet<string>;
  renaming: string | undefined;
  onDialog(dialog: LaneDialog): void;
  onRename(id: string | undefined): void;
}>;

/** A press opens the task, or closes it again; a double press renames it. */
export const presses = (
  toggle: () => void,
  rename: (() => void) | undefined,
) => ({
  onClick: toggle,
  onDoubleClick: rename,
  onKeyDown: (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    toggle();
  },
  role: "button",
  tabIndex: 0,
});

export function Title({
  children,
  onRenamed,
  task,
}: {
  /** What comes after it. */
  children?: React.ReactNode;
  onRenamed?: () => void;
  task: Task;
}) {
  const { state } = usePage();
  const { edit } = useChanges();
  const { type } = laneFor(state.lanes, task);
  if (!onRenamed)
    return (
      <span
        className="cht-title"
        data-done={type === "done" || type === "canceled" || undefined}
      >
        {task.title}
        {children}
      </span>
    );
  const save = (text: string) => {
    const title = text.trim();
    if (title && title !== task.title) void edit(task, { title });
    onRenamed();
  };
  return (
    <textarea
      aria-label="Task title"
      // biome-ignore lint/a11y/noAutofocus: the title being renamed
      autoFocus
      className="cht-input cht-rename"
      defaultValue={task.title}
      onBlur={(event) => save(event.currentTarget.value)}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onFocus={(event) => event.currentTarget.select()}
      onKeyDown={(event) => {
        const field = event.currentTarget;
        onEscape(() => {
          field.value = task.title;
          onRenamed();
        })(event);
        if (!isEnter(event)) return;
        event.preventDefault();
        save(field.value);
      }}
      rows={2}
    />
  );
}

export const TaskId = ({
  hidden = [],
  task,
}: {
  hidden?: readonly CardField[];
  task: Task;
}) => (
  <span className="cht-id">
    <KindTile kind={task.kind} />
    {task.number && !hidden.includes("number") ? `#${task.number}` : null}
    {hidden.includes("priority") ? null : (
      <PriorityMark priority={task.priority} size={12} />
    )}
    <RepeatMark task={task} />
  </span>
);

function CardBody({ onRenamed, task }: { onRenamed?: () => void; task: Task }) {
  const [{ hiddenFields }] = useDisplay();
  const shows = (field: CardField) => !hiddenFields.includes(field);
  return (
    <>
      <span className="cht-top">
        <TaskId hidden={hiddenFields} task={task} />
        <span className="cht-corner">
          {shows("assignees") ? <Faces pubkeys={task.assignees} /> : null}
          {shows("start") ? <StartClock task={task} /> : null}
          <SubtaskSign task={task} />
        </span>
      </span>
      <Title {...(onRenamed ? { onRenamed } : {})} task={task} />
      <Waits task={task}>
        {(title, reason) => (
          <span className="cht-waits">
            <strong>{title}</strong>
            <span>{reason}</span>
          </span>
        )}
      </Waits>
      <Chips clock hidden={hiddenFields} task={task} />
    </>
  );
}

/** How many a finished lane leaves out, and why. */
function Older({ count }: { count: number }) {
  const [{ doneWindow }] = useDisplay();
  return count ? (
    <p className="cht-older">
      {count} older hidden · {DONE_NAME[doneWindow].toLowerCase()} shown
    </p>
  ) : null;
}

function Card({
  cell,
  hidden,
  movable,
  onRename,
  related,
  renaming,
  selected,
  task,
}: {
  cell: string;
  /** Its place closes while a gap shows where it would land. */
  hidden: boolean;
  movable: boolean;
  onRename(id: string | undefined): void;
  related: boolean;
  renaming: boolean;
  selected: boolean;
  task: Task;
}) {
  const { openTask } = usePage();
  const waitsForMe = useWaitsForMe();
  const { all: parts } = useProgress(task);
  // With swimlanes by label, a task has a card for each of its labels.
  const { isDragging, listeners, setNodeRef } = useDraggable({
    id: `${cell} ${task.id}`,
    data: { cell, task },
    disabled: !movable || renaming,
  });
  return (
    <div
      {...listeners}
      {...presses(
        () => openTask(selected ? undefined : task.id),
        movable ? () => onRename(task.id) : undefined,
      )}
      className="cht-card"
      data-dragged={isDragging || undefined}
      data-hidden={(isDragging && hidden) || undefined}
      data-related={related || undefined}
      data-selected={selected || undefined}
      data-stacked={parts > 0 || undefined}
      data-task={task.id}
      data-waiting={waitsForMe(task) || undefined}
      ref={setNodeRef}
    >
      <CardBody
        {...(renaming ? { onRenamed: () => onRename(undefined) } : {})}
        task={task}
      />
    </div>
  );
}

function AddTask({
  lane,
  onClose,
  starts,
}: {
  lane: Lane;
  onClose(): void;
  starts?: Partial<TaskFields> | undefined;
}) {
  const { board, channel, today, ui, viewer } = usePage();
  const { attempt, tell } = useChanges();
  const [{ filters, search }, setView] = useView(channel);
  const [title, setTitle] = React.useState("");
  const add = async () => {
    if (!title.trim()) return onClose();
    setTitle("");
    const finished = !isUnfinished(lane);
    const { due, labels = [], ...shown } = startsUnder(filters, viewer, today);
    const added = await attempt(async () => {
      const task = await board.addTask({
        ...shown,
        due: finished ? undefined : due,
        ...starts,
        labels: [...new Set([...labels, ...(starts?.labels ?? [])])],
        title,
        lane: lane.id,
      });
      tell(task, task.assignees);
      const found = (words: string) =>
        matches(task, filters, words, { finished, today });
      if (!found(search ?? ""))
        ui.toast({
          message: `#${task.number} was added, but ${found("") ? "it doesn't match your search" : "your filters hide it"}.`,
          action: {
            label: "Show all",
            onClick: () => setView({ filters: NO_FILTERS, search: undefined }),
          },
        });
    });
    if (!added) setTitle((typed) => typed || title);
  };
  return (
    <input
      aria-label={`New task in ${lane.name}`}
      // biome-ignore lint/a11y/noAutofocus: it opens on the person's click
      autoFocus
      className="cht-input"
      onBlur={() => {
        if (title.trim()) void add();
        onClose();
      }}
      onChange={(event) => setTitle(event.target.value)}
      onKeyDown={(event) => {
        if (isEnter(event)) void add();
        onEscape(() => {
          setTitle("");
          onClose();
        })(event);
      }}
      placeholder="Title, then Enter"
      value={title}
    />
  );
}

/** Where cards go: a lane, or its part of a swimlane. */
type Cell = Readonly<{
  id: string;
  column: Column;
  swimlane?: Swimlane;
  shown: readonly Task[];
}>;
const cellsOf = (columns: readonly Column[], swimlane?: Swimlane): Cell[] =>
  columns.map((column) => ({
    id: `${column.lane.id}/${swimlane?.key ?? ""}`,
    column,
    ...(swimlane ? { swimlane } : {}),
    shown: swimlane ? column.shown.filter(swimlane.has) : column.shown,
  }));

type Drag = Readonly<{
  task: Task;
  from: string;
  width: number;
  height: number;
}>;
type Drop = Readonly<{ cell: string; slot: number }>;

/** Where the dragged card would land: the cell under the pointer, or the
 * nearest one between two, and the slot among its other cards. */
function dropOf(root: HTMLElement, { x, y }: Point): Drop | null {
  const edge = root.getBoundingClientRect();
  if (x < edge.left || x > edge.right || y < edge.top || y > edge.bottom)
    return null;
  const [nearest] = [...root.querySelectorAll<HTMLElement>("[data-cell]")]
    .map((cell) => {
      const box = cell.getBoundingClientRect();
      return {
        cell,
        away:
          Math.max(box.left - x, 0, x - box.right) +
          Math.max(box.top - y, 0, y - box.bottom),
      };
    })
    .sort((a, b) => a.away - b.away);
  const id = nearest?.cell.dataset.cell;
  if (!nearest || !id) return null;
  const cards = [
    ...nearest.cell.querySelectorAll<HTMLElement>(
      "[data-task]:not([data-dragged])",
    ),
  ];
  const slot = cards.findIndex((card) => {
    const box = card.getBoundingClientRect();
    return y < box.top + box.height / 2;
  });
  return { cell: id, slot: slot < 0 ? cards.length : slot };
}
const sameDrop = (one: Drop | null, other: Drop | null) =>
  one?.cell === other?.cell && one?.slot === other?.slot;

/** The dragged lane, under the pointer. */
function DraggedLane({
  column: { lane, shown },
  density,
  folded,
  height,
  width,
}: {
  column: Column;
  density: string;
  folded: boolean;
  height: number;
  width: number;
}) {
  if (folded)
    return (
      <button
        className="cht-strip cht-lifted"
        style={{ height, width }}
        type="button"
      >
        <StripName count={shown.length} lane={lane} />
      </button>
    );
  return (
    <div
      className="cht-lane cht-lifted"
      data-density={density}
      style={{ height, width }}
    >
      <div className="cht-lane-head">
        <h3>
          <span className="cht-lane-name">
            <LaneName count={shown.length} lane={lane} />
          </span>
        </h3>
      </div>
      <div className="cht-cards">
        {shown.map((task) => (
          <div className="cht-card" key={task.id}>
            <CardBody task={task} />
          </div>
        ))}
      </div>
    </div>
  );
}
const StripName = ({ count, lane }: { count: number; lane: Lane }) => (
  <>
    <LaneMark size={18} type={lane.type} />
    <span className="cht-count">{count}</span>
    <b>{lane.name}</b>
  </>
);

export function Kanban({
  columns,
  narrowed,
  onDialog,
  onRename,
  related,
  renaming,
  selected,
}: Props) {
  const { board, channel, state } = usePage();
  const { edit } = useChanges();
  const [{ density, foldedLanes, swimlanes: by }, setDisplay] = useDisplay();
  /** The cell with a field for a new task, or the lane under its head. */
  const [adding, setAdding] = React.useState<string>();
  const [foldedRows, setFoldedRows] = React.useState<readonly string[]>([]);
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const drop = useUnderPointer(root, drag, dropOf, sameDrop);
  const {
    land: landLane,
    lift,
    lifted,
    place,
    putBack,
  } = useLaneOrder(
    root,
    columns.map(({ lane }) => lane),
  );
  const liftedColumn = columns.find(({ lane }) => lane.id === lifted?.lane.id);
  // The task beside ends where the lanes do, above a scrollbar that takes room.
  React.useLayoutEffect(() => {
    const board = root.current;
    const work = board?.parentElement;
    if (!board || !work) return;
    const measure = () =>
      work.style.setProperty(
        "--cht-scrollbar",
        `${board.offsetHeight - board.clientHeight}px`,
      );
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(board);
    return () => {
      resized.disconnect();
      work.style.removeProperty("--cht-scrollbar");
    };
  }, []);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 6 },
    }),
  );
  const mayAdd = board.can("addTasks");
  const mayMove = board.can("editTasks");
  const modules = state.modules.filter(
    ({ archived, id }) =>
      !archived ||
      columns.some(({ shown }) => shown.some(({ module }) => module === id)),
  );
  const rows = swimlanesOf(by, modules, state.labels).map((swimlane) => ({
    swimlane,
    cells: cellsOf(columns, swimlane),
  }));
  const cells = rows.length
    ? rows.flatMap((row) => row.cells)
    : cellsOf(columns);

  const land = () => {
    setDrag(null);
    const to = cells.find(({ id }) => id === drop?.cell);
    const from = cells.find(({ id }) => id === drag?.from);
    if (!drag || !drop || !to) return;
    const { task } = drag;
    const stays = to.shown.findIndex(({ id }) => id === task.id) === drop.slot;
    if (stays && to.id === drag.from) return;
    const without = (tasks: readonly Task[]) =>
      tasks.filter(({ id }) => id !== task.id);
    void edit(task, {
      lane: to.column.lane.id,
      order: orderAt(drop.slot, without(to.shown), without(to.column.all)),
      ...(to.swimlane && from?.swimlane && to.swimlane.key !== from.swimlane.key
        ? to.swimlane.take(task, from.swimlane)
        : {}),
    });
  };

  const isFolded = (lane: Lane) => foldedLanes.includes(foldOf(channel, lane));
  const fold = (lane: Lane) => {
    setDisplay({ foldedLanes: toggled(foldedLanes, foldOf(channel, lane)) });
    // The lane's other button takes the place of the one pressed.
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLElement>(`[data-fold="${CSS.escape(lane.id)}"]`)
        ?.focus({ preventScroll: true }),
    );
  };

  const cards = ({ id: cell, shown }: Cell) => {
    const slot = drop?.cell === cell ? drop.slot : undefined;
    const others = shown.filter(({ id }) => id !== drag?.task.id);
    const gap = <div className="cht-gap" style={{ height: drag?.height }} />;
    return (
      <>
        {shown.map((task) => (
          <React.Fragment key={task.id}>
            {slot !== undefined && others[slot]?.id === task.id ? gap : null}
            <Card
              cell={cell}
              hidden={!!drop}
              movable={mayMove && !task.newer}
              onRename={onRename}
              related={related.has(task.id)}
              renaming={task.id === renaming}
              selected={task.id === selected}
              task={task}
            />
          </React.Fragment>
        ))}
        {slot !== undefined && slot >= others.length ? gap : null}
        {!shown.length && slot === undefined ? (
          <p className="cht-empty">
            {rows.length
              ? "Empty"
              : narrowed
                ? "No matching tasks"
                : mayMove
                  ? "Drop tasks here"
                  : "No tasks"}
          </p>
        ) : null}
      </>
    );
  };
  const head = ({ lane, shown }: Column) => (
    <LaneHead
      count={shown.length}
      lane={lane}
      onDialog={onDialog}
      onFold={() => fold(lane)}
      {...(mayAdd ? { onAdd: () => setAdding(lane.id) } : {})}
    />
  );
  const adder = (id: string, lane: Lane, starts?: Partial<TaskFields>) =>
    adding === id ? (
      <AddTask
        lane={lane}
        onClose={() => setAdding(undefined)}
        starts={starts}
      />
    ) : mayAdd ? (
      <button className="cht-add" onClick={() => setAdding(id)} type="button">
        <Icon name="plus" />
        New task
      </button>
    ) : null;
  /** Where a dragged lane would land, all its height. */
  const lanePlace = (lane: Lane) =>
    lifted?.lane.id === lane.id ? (
      <span className="cht-gap" style={{ height: lifted.height }} />
    ) : null;
  /** The same width for every part of a lane, below its head. */
  const part = (lane: Lane, content: React.ReactNode) => (
    <div
      {...place(lane)}
      className="cht-cell"
      data-folded={isFolded(lane) || undefined}
      key={lane.id}
    >
      {isFolded(lane) ? null : content}
    </div>
  );
  const addLane = board.can("changeLanes") ? (
    <Hint text="Add lane">
      <button
        aria-label="Add lane"
        className="cht-tool cht-add-lane"
        onClick={() => onDialog({ kind: "add" })}
        style={{ order: columns.length }}
        type="button"
      >
        <Icon name="plus" />
      </button>
    </Hint>
  ) : null;

  return (
    <DndContext
      // A lane only goes sideways: below 0, nothing is near an edge.
      autoScroll={{ threshold: { x: 0.1, y: lifted ? -1 : 0.15 } }}
      onDragCancel={() => {
        setDrag(null);
        putBack();
      }}
      onDragEnd={() => (lifted ? void landLane() : land())}
      onDragStart={({ active, activatorEvent }) => {
        const dragged = active.data.current as
          | { cell: string; task: Task }
          | { lane: Lane };
        if ("lane" in dragged) return lift(dragged.lane, activatorEvent);
        const { cell, task } = dragged;
        const box = (activatorEvent.target as Element)
          .closest("[data-task]")
          ?.getBoundingClientRect();
        if (box)
          setDrag({ task, from: cell, width: box.width, height: box.height });
      }}
      sensors={sensors}
    >
      <div
        className="cht-board"
        data-density={density}
        data-swimlanes={rows.length ? "" : undefined}
        ref={root}
      >
        {rows.length ? (
          <div className="cht-swimlanes">
            <div className="cht-swimlane-heads">
              <div className="cht-cells">
                {columns.map((column) => {
                  const { lane, shown } = column;
                  return isFolded(lane) ? (
                    <LaneStripHead
                      {...place(lane)}
                      key={lane.id}
                      lane={lane}
                      onOpen={() => fold(lane)}
                    >
                      <LaneMark size={16} type={lane.type} />
                      <span>{shown.length}</span>
                      {lanePlace(lane)}
                    </LaneStripHead>
                  ) : (
                    <div
                      {...place(lane)}
                      className="cht-lane"
                      data-lane={lane.type}
                      data-lane-id={lane.id}
                      key={lane.id}
                    >
                      {head(column)}
                      {lanePlace(lane)}
                    </div>
                  );
                })}
                {addLane}
              </div>
              {columns.some(({ lane }) => lane.id === adding) ? (
                <div className="cht-cells">
                  {columns.map(({ lane }) =>
                    part(
                      lane,
                      lane.id === adding ? adder(lane.id, lane) : null,
                    ),
                  )}
                </div>
              ) : null}
            </div>
            {rows.map(({ cells, swimlane: { key, starts } }) => (
              <SwimlaneRow
                by={by}
                count={
                  new Set(
                    cells.flatMap(({ shown }) => shown.map(({ id }) => id)),
                  ).size
                }
                folded={foldedRows.includes(key)}
                id={key}
                key={key}
                onFold={() => setFoldedRows(toggled(foldedRows, key))}
              >
                {cells.map((cell) => {
                  const { lane } = cell.column;
                  return isFolded(lane) ? (
                    <LaneStrip
                      {...place(lane)}
                      data-cell={cell.id}
                      data-over={drop?.cell === cell.id || undefined}
                      key={cell.id}
                      lane={lane}
                      onOpen={() => fold(lane)}
                    >
                      <span>{cell.shown.length || null}</span>
                    </LaneStrip>
                  ) : (
                    <div
                      {...place(lane)}
                      className="cht-cell"
                      data-cell={cell.id}
                      key={cell.id}
                    >
                      {cards(cell)}
                      {adder(cell.id, lane, starts)}
                    </div>
                  );
                })}
              </SwimlaneRow>
            ))}
            {columns.some(({ older }) => older) ? (
              <div className="cht-cells">
                {columns.map(({ lane, older }) =>
                  part(lane, <Older count={older} />),
                )}
              </div>
            ) : null}
          </div>
        ) : (
          <>
            {cells.map((cell) => {
              const { lane, older } = cell.column;
              return isFolded(lane) ? (
                <LaneStripHead
                  {...place(lane)}
                  data-cell={cell.id}
                  data-over={drop?.cell === cell.id || undefined}
                  key={lane.id}
                  lane={lane}
                  onOpen={() => fold(lane)}
                >
                  <StripName count={cell.shown.length} lane={lane} />
                  {lanePlace(lane)}
                </LaneStripHead>
              ) : (
                <section
                  {...place(lane)}
                  aria-label={lane.name}
                  className="cht-lane"
                  data-lane={lane.type}
                  data-lane-id={lane.id}
                  key={lane.id}
                >
                  {lanePlace(lane)}
                  {head(cell.column)}
                  <div className="cht-cards" data-cell={cell.id}>
                    {cards(cell)}
                    {adder(lane.id, lane)}
                    <Older count={older} />
                  </div>
                </section>
              );
            })}
            {addLane}
          </>
        )}
      </div>
      <DragOverlay dropAnimation={null}>
        {drag ? (
          <div
            className="cht-card cht-lifted"
            data-density={density}
            style={{ width: drag.width }}
          >
            <CardBody task={drag.task} />
          </div>
        ) : lifted && liftedColumn ? (
          <DraggedLane
            column={liftedColumn}
            density={density}
            folded={isFolded(lifted.lane)}
            height={lifted.height}
            width={lifted.width}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

/** What a swimlane is for, as elsewhere a module, priority or label shows. */
function SwimlaneName({ by, id }: { by: Swimlanes; id: string }) {
  const { labels, modules } = usePage().state;
  if (by === "priority") {
    const priority = id as Priority;
    return (
      <>
        <PriorityMark priority={priority} />
        {PRIORITY_NAME[priority]}
      </>
    );
  }
  if (by === "module")
    return (
      <>
        <Icon name="module" />
        <span className="cht-cut">
          {modules.find((module) => module.id === id)?.name ?? "No module"}
        </span>
      </>
    );
  const label = labels.find((one) => one.id === id);
  return (
    <>
      {label ? <LabelDot color={label.color} /> : <Icon name="tag" />}
      <span className="cht-cut">{label?.name ?? "No label"}</span>
    </>
  );
}

function SwimlaneRow({
  by,
  children,
  count,
  folded,
  id,
  onFold,
}: {
  by: Swimlanes;
  children: React.ReactNode;
  count: number;
  folded: boolean;
  id: string;
  onFold(): void;
}) {
  return (
    <section className="cht-swimlane">
      <button
        aria-expanded={!folded}
        className="cht-swimlane-name"
        onClick={onFold}
        type="button"
      >
        <Icon name={folded ? "forward" : "caret"} size={14} />
        <SwimlaneName by={by} id={id} />
        <span className="cht-count">
          {count === 1 ? "1 task" : `${count} tasks`}
        </span>
      </button>
      {folded ? null : <div className="cht-cells">{children}</div>}
    </section>
  );
}

export function List({
  columns,
  onDialog,
  onRename,
  related,
  renaming,
  selected,
}: Props) {
  const { board, families, openTask } = usePage();
  const [adding, setAdding] = React.useState<string>();
  const [{ density }] = useDisplay();
  const waitsForMe = useWaitsForMe();
  const mayAdd = board.can("addTasks");
  return (
    <div className="cht-list" data-density={density}>
      {columns.map(({ lane, older, shown }) => (
        <section aria-label={lane.name} data-lane={lane.type} key={lane.id}>
          <LaneHead
            count={shown.length}
            lane={lane}
            onDialog={onDialog}
            {...(mayAdd ? { onAdd: () => setAdding(lane.id) } : {})}
          />
          {shown.map((task) => (
            <div
              {...presses(
                () => openTask(task.id === selected ? undefined : task.id),
                board.can("editTasks") && !task.newer
                  ? () => onRename(task.id)
                  : undefined,
              )}
              className="cht-task-row"
              data-related={related.has(task.id) || undefined}
              data-selected={task.id === selected || undefined}
              data-task={task.id}
              data-waiting={waitsForMe(task) || undefined}
              key={task.id}
            >
              <TaskId task={task} />
              <Title
                {...(task.id === renaming
                  ? { onRenamed: () => onRename(undefined) }
                  : {})}
                task={task}
              >
                <ParentName parent={families.parentOf(task.id)} />
              </Title>
              <WaitsLine task={task} />
              <Chips task={task} />
              <Faces pubkeys={task.assignees} />
            </div>
          ))}
          {adding === lane.id ? (
            <AddTask lane={lane} onClose={() => setAdding(undefined)} />
          ) : null}
          <Older count={older} />
        </section>
      ))}
    </div>
  );
}
