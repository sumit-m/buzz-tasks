/** Tasks in the chat: a link to one, alone or in a sentence, and the message
 * that tells someone they were assigned it. */
import * as React from "react";
import type { BoardState } from "../board.ts";
import { dayLabel, dayOf } from "../dates.ts";
import { messageTask, type Place, taskIn } from "../links.ts";
import { laneFor } from "../settings.ts";
import type { Task } from "../task.ts";
import { TaskId } from "./Board.tsx";
import { type Services, useBoard, useConnection } from "./ChannelPage.tsx";
import { Icon, KindMark, LaneMark } from "./icons.tsx";
import { type Person, Styled, UiContext, usePeople } from "./page.tsx";
import { Face, StartChip } from "./parts.tsx";

type Found = Readonly<{
  task?: Task;
  state?: BoardState;
  /** Shown instead of a task that can't be. */
  missing: string;
  person(pubkey: string): Person;
}>;
const nothing = () => () => {};

function useTask(
  { boards, relay }: Services,
  { channel, task: id }: Required<Place>,
): Found {
  const session = useConnection(relay);
  const { board } = useBoard(boards, session, channel);
  const state = React.useSyncExternalStore(board?.subscribe ?? nothing, () =>
    board?.snapshot(),
  );
  const task = state?.tasks.find((other) => other.id === id);
  const people = task?.assignees ?? [];
  const known = usePeopleOf(session, people);
  const loading = !state || state.status === "loading";
  return {
    ...(task ? { task } : {}),
    ...(state ? { state } : {}),
    missing: loading
      ? "Loading task…"
      : state.status === "error"
        ? "A task you can't see"
        : state.partial
          ? "A finished task"
          : "This task was deleted, or you can't see it",
    person: (pubkey) => ({
      ...known(pubkey),
      ...(state?.roster.get(pubkey) === "bot" ? { agent: true } : {}),
    }),
  };
}
const NO_ONE = {
  profiles: {
    snapshot: () => new Map(),
    subscribe: nothing,
    ensure: async () => {},
  },
  media: () => undefined,
};
const usePeopleOf = (
  session: ReturnType<typeof useConnection>,
  pubkeys: readonly string[],
) =>
  usePeople(
    session ?? (NO_ONE as unknown as Parameters<typeof usePeople>[0]),
    pubkeys,
  );

const Where = ({ state, task }: { state: BoardState; task: Task }) => {
  const lane = laneFor(state.lanes, task);
  if (task.archived)
    return (
      <>
        <Icon name="archive" size={14} />
        Archived
      </>
    );
  return (
    <>
      <LaneMark size={14} type={lane.type} />
      <span className="cht-cut">{lane.name}</span>
    </>
  );
};

function Due({ state, task }: { state: BoardState; task: Task }) {
  if (!task.due) return null;
  const today = dayOf(new Date());
  const { type } = laneFor(state.lanes, task);
  const late = task.due <= today && type !== "done" && type !== "canceled";
  return (
    <span className="cht-chip" data-late={late || undefined}>
      <Icon name="calendar" size={12} />
      {dayLabel(task.due, today)}
    </span>
  );
}

/** The whole card, for a message that is about nothing but the task. */
function TaskCard({
  assigned,
  onOpen,
  place,
  services,
}: {
  assigned: boolean;
  onOpen(): void;
  place: Required<Place>;
  services: Services;
}) {
  const { missing, person, state, task } = useTask(services, place);
  return (
    <Styled>
      <button className="cht-chat-card" onClick={onOpen} type="button">
        {task && state ? (
          <>
            <span className="cht-top">
              <TaskId task={task} />
              <span className="cht-id">
                <Where state={state} task={task} />
              </span>
            </span>
            <span className="cht-title">{task.title}</span>
            {task.assignees.length || task.due || task.start ? (
              <span className="cht-chips">
                {assigned && task.assignees.length ? "Assigned to" : null}
                {task.assignees.map((pubkey) =>
                  assigned ? (
                    <span className="cht-mention" key={pubkey}>
                      @{person(pubkey).name}
                    </span>
                  ) : (
                    <span className="cht-who" key={pubkey}>
                      <Face person={person(pubkey)} />
                      {person(pubkey).name}
                    </span>
                  ),
                )}
                <StartChip
                  lanes={state.lanes}
                  person={person}
                  task={task}
                  today={dayOf(new Date())}
                />
                <Due state={state} task={task} />
              </span>
            ) : null}
          </>
        ) : (
          <span className="cht-id">
            <Icon name="task" size={14} />
            {missing}
          </span>
        )}
      </button>
    </Styled>
  );
}

/** A link in a sentence. The app draws it as a link, and follows it itself
 * where there is no conversation to open the task beside. */
function TaskLink({ services, url }: { services: Services; url: string }) {
  const place = taskIn(url) as Required<Place>;
  const { missing, task } = useTask(services, place);
  return (
    <Styled
      as="span"
      className="cht-link"
      onClick={(event) => {
        if (event.ctrlKey || event.metaKey || !services.follow(place)) return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {task ? (
        <>
          <KindMark kind={task.kind} /> #{task.number} {task.title}
        </>
      ) : (
        missing
      )}
    </Styled>
  );
}

/** The card below a sentence with a link, in the app's slot of two lines. */
function SlotCard({
  onOpen,
  services,
  url,
}: {
  onOpen(place: Required<Place>): void;
  services: Services;
  url: string;
}) {
  const place = taskIn(url) as Required<Place>;
  const { missing, person, state, task } = useTask(services, place);
  return (
    <UiContext.Provider value={services.ui}>
      <Styled className="cht-slot">
        <button
          className="cht-chat-card"
          onClick={() => onOpen(place)}
          type="button"
        >
          {task && state ? (
            <>
              <span className="cht-id">
                <TaskId task={task} />
                <Where state={state} task={task} />
                {task.assignees.slice(0, 3).map((pubkey) => (
                  <Face hint key={pubkey} person={person(pubkey)} />
                ))}
              </span>
              <span className="cht-title">{task.title}</span>
            </>
          ) : (
            <span className="cht-id">
              <Icon name="task" size={14} />
              {missing}
            </span>
          )}
        </button>
      </Styled>
    </UiContext.Provider>
  );
}

/** Below the task's card, in its chat, who was told of it is enough, and what
 * agents were asked to do. */
const Told = ({
  more,
  names,
}: {
  more: string | undefined;
  names: readonly string[];
}) => (
  <Styled>
    <span className="cht-chips">
      Assigned to
      {names.map((name) => (
        <span className="cht-mention" key={name}>
          @{name}
        </span>
      ))}
    </span>
    {more ? <p className="cht-told">{more}</p> : null}
  </Styled>
);

type Message = Readonly<{
  content: string;
  /** Set on a reply. */
  threadRootId?: string;
}>;

/** What the plugin adds to conversations. */
export const chatParts = (services: Services) => ({
  message: {
    id: "task",
    title: "Tasks",
    ownsSurface: true,
    matches: ({ content }: Message) => !!messageTask(content),
    component({ message }: { message: Message }) {
      const about = messageTask(message.content);
      if (about?.told.length && message.threadRootId)
        return <Told more={about.more} names={about.told} />;
      return about ? (
        <TaskCard
          assigned={about.told.length > 0}
          onOpen={() => services.follow(about.task)}
          place={about.task}
          services={services}
        />
      ) : null;
    },
  },
  link: {
    id: "task",
    title: "Task links",
    matches: (url: string) => !!taskIn(url),
    component: ({ url }: { url: string }) => (
      <TaskLink services={services} url={url} />
    ),
  },
  preview: {
    id: "task",
    title: "Tasks",
    matches: (url: string) => !!taskIn(url),
    component: ({ open, url }: { url: string; open(): boolean }) => (
      <SlotCard
        onOpen={(place) => {
          if (!services.follow(place)) open();
        }}
        services={services}
        url={url}
      />
    ),
  },
});
