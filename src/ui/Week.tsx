/** Seven days from today, today's with what is late; a task dragged to another
 * day is due then. */

import {
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import * as React from "react";
import { isLate, monthName, sinceLabel, weekday, weekOf } from "../agenda.ts";
import type { HomeTask } from "../home.ts";
import {
  ChannelPill,
  mayEdit,
  OpenTitle,
  Priority,
  Ring,
  TitleLine,
  useHomeChanges,
  useHomePage,
  useOpener,
  useWait,
} from "./homeParts.tsx";
import { useHomeView } from "./homes.ts";
import { Icon } from "./icons.tsx";
import { Hint } from "./page.tsx";

const dayNumber = (day: string) => Number(day.slice(8));

export function Week() {
  const { agenda, today } = useHomePage();
  const { setDue } = useHomeChanges();
  const { everyone } = useHomeView();
  const [dragged, setDragged] = React.useState<HomeTask>();
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 6 },
    }),
  );
  const { days, doing, todo, waiting } = weekOf(agenda, today);
  const [first, ...others] = days;
  const last = days.at(-1)?.day ?? today;
  const all = days.flatMap(({ tasks }) => tasks);
  const late = all.filter((one) => isLate(one, today)).length;
  const due = all.length - late;
  const month = monthName(today);
  const until =
    monthName(last) === month
      ? dayNumber(last)
      : `${monthName(last)} ${dayNumber(last)}`;
  return (
    <DndContext
      collisionDetection={pointerWithin}
      onDragCancel={() => setDragged(undefined)}
      onDragEnd={({ over }) => {
        const day = over?.id;
        if (dragged && typeof day === "string" && day !== dragged.task.due)
          void setDue(dragged, day);
        setDragged(undefined);
      }}
      onDragStart={({ active }) =>
        setDragged(active.data.current?.one as HomeTask)
      }
      sensors={sensors}
    >
      <div className="cht-week">
        <header>
          <h2>{everyone ? "Everyone's week" : "Your week"}</h2>
          <div className="cht-hdates">
            <Icon name="calendar" size={14} />
            <span>
              {month} {dayNumber(today)} to {until}
            </span>
            {due ? <b>{due} due</b> : null}
            {late ? <b data-late>{late} late</b> : null}
          </div>
        </header>
        <div className="cht-hdays">
          {first ? <Column day={first.day} now tasks={first.tasks} /> : null}
          {others.map(({ day, tasks }) => (
            <Column day={day} key={day} tasks={tasks} />
          ))}
        </div>
        <div className="cht-hbelow">
          <Rest name="Waiting for you" red tasks={waiting} />
          <Rest name="In progress" tasks={doing} />
          <Rest name="To do" tasks={todo} />
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {dragged ? (
          <span className="cht cht-hlifted">{dragged.task.title}</span>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function Column({
  day,
  now = false,
  tasks,
}: {
  day: string;
  now?: boolean;
  tasks: readonly HomeTask[];
}) {
  const { isOver, setNodeRef } = useDroppable({ id: day });
  return (
    <section
      aria-label={now ? "Today" : weekday(day)}
      className="cht-hday"
      data-empty={!tasks.length || undefined}
      data-now={now || undefined}
      data-over={isOver || undefined}
      ref={setNodeRef}
    >
      <h3>
        <b>{dayNumber(day)}</b>
        <span>{now ? "Today" : weekday(day, "short")}</span>
      </h3>
      {tasks.map((one) => (
        <Item key={one.task.id} one={one} />
      ))}
      {now && !tasks.length ? <p>Nothing due today.</p> : null}
    </section>
  );
}

/** Draggable where the viewer may change it. */
function useDragged(one: HomeTask) {
  const page = useHomePage();
  const { isDragging, listeners, setNodeRef } = useDraggable({
    id: one.task.id,
    data: { one },
    disabled: !mayEdit(page, one),
  });
  return {
    ...listeners,
    ...useOpener(one),
    "data-dragged": isDragging || undefined,
    ref: setNodeRef,
  };
}

function Item({ one }: { one: HomeTask }) {
  const { person, today, viewer } = useHomePage();
  const wait = useWait(one);
  const { assignees, due = today } = one.task;
  const agent = assignees.find(
    (pubkey) => pubkey !== viewer && person(pubkey).agent,
  );
  const about = [
    agent && one.lane === "doing" && !wait
      ? `${person(agent).name} is on it`
      : "",
    due < today ? `late ${sinceLabel(due, today)}` : "",
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <div {...useDragged(one)} className="cht-hitem">
      <Ring one={one} />
      <div>
        <OpenTitle one={one}>
          <Priority one={one} />
        </OpenTitle>
        {wait ? <small>{wait.text}</small> : null}
        {about ? (
          <small>{about.charAt(0).toUpperCase() + about.slice(1)}</small>
        ) : null}
        <ChannelPill id={one.channel} />
      </div>
    </div>
  );
}

function Rest({
  name,
  red = false,
  tasks,
}: {
  name: string;
  red?: boolean;
  tasks: readonly HomeTask[];
}) {
  if (!tasks.length) return null;
  return (
    <section>
      <h3 data-tone={red ? "red" : undefined}>{name}</h3>
      {tasks.map((one) => (
        <RestItem key={one.task.id} one={one} />
      ))}
    </section>
  );
}
function RestItem({ one }: { one: HomeTask }) {
  const wait = useWait(one);
  return (
    <Hint text={wait?.text ?? ""}>
      <div {...useDragged(one)} className="cht-hline">
        <Ring one={one} />
        <TitleLine one={one} />
        <ChannelPill id={one.channel} />
      </div>
    </Hint>
  );
}
