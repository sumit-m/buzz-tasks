/** What Day, Week and List of the viewer's tasks have in common. */
import * as React from "react";
import {
  type Agenda,
  comingLabel,
  type GroupName,
  groupOf,
  isLate,
  sinceLabel,
} from "../agenda.ts";
import type { HomeTask } from "../home.ts";
import type { Place } from "../links.ts";
import { COLORS } from "../settings.ts";
import { UnfinishedParts } from "../subtasks.ts";
import type { Everywhere } from "./homes.ts";
import type { HostUi } from "./host.ts";
import { Icon, type IconName, PriorityMark } from "./icons.tsx";
import { Hint, messageOf, UNDO_MS } from "./page.tsx";
import { Face, ParentName, ProgressChip, RepeatMark } from "./parts.tsx";

export type HomePage = Everywhere &
  Readonly<{
    ui: HostUi;
    agenda: Agenda;
    /** The task whose panel is open. */
    openId: string | undefined;
    /** The parent or subtasks of that one. */
    related: ReadonlySet<string>;
    /** Asks what becomes of its unfinished subtasks, then finishes it. */
    finishParts(one: HomeTask): void;
    open(one: HomeTask | undefined): void;
    openPage(place?: Place): void;
  }>;
const HomeContext = React.createContext<HomePage | undefined>(undefined);
export const HomeProvider = HomeContext.Provider;
export function useHomePage(): HomePage {
  const page = React.useContext(HomeContext);
  if (!page) throw new Error("Not inside the tasks page");
  return page;
}

/** Colours enough to tell channels apart; two of them share one only when
 * there are more. */
const TINTS = COLORS.filter((color) => color !== "gray" && color !== "red");
const iconOf = (channelType = "stream", visibility = "open"): IconName =>
  channelType === "solo" ? "chat" : visibility === "private" ? "lock" : "hash";

export function useChannels() {
  const { session, state } = useHomePage();
  const tints = React.useMemo(() => {
    const taken = new Map<string, string>();
    for (const id of [...state.channels.keys()].sort()) {
      const from = Number.parseInt(id.slice(0, 6), 16);
      const free = TINTS.findIndex(
        (_, at) =>
          ![...taken.values()].includes(
            TINTS[(from + at) % TINTS.length] ?? "",
          ),
      );
      taken.set(id, TINTS[(from + Math.max(0, free)) % TINTS.length] ?? "blue");
    }
    return taken;
  }, [state.channels]);
  return (id: string) => {
    const about = session.channels.get?.(id);
    return {
      name: about?.name ?? (state.channels.get(id)?.name || "a channel"),
      icon: iconOf(about?.channelType, about?.visibility),
      solo: about?.channelType === "solo",
      tint: tints.get(id) ?? "gray",
    };
  };
}

export function ChannelName({ id, size = 12 }: { id: string; size?: number }) {
  const { icon, name } = useChannels()(id);
  return (
    <>
      <Icon name={icon} size={size} />
      <span className="cht-cut">{name}</span>
    </>
  );
}
export function ChannelPill({ id }: { id: string }) {
  const { tint } = useChannels()(id);
  return (
    <span className="cht-hpill" data-color={tint}>
      <ChannelName id={id} size={14} />
    </span>
  );
}

/** Finishes a task, or puts it back, with a notice that can undo it. */
export function useHomeChanges() {
  const { finishParts, home, state, ui } = useHomePage();
  const attempt = async (work: () => Promise<unknown>): Promise<boolean> => {
    try {
      await work();
      return true;
    } catch (reason) {
      ui.toast({ message: messageOf(reason), tone: "error" });
      return false;
    }
  };
  const edit = async (
    one: HomeTask,
    change: Parameters<typeof home.edit>[1],
  ) => {
    const result = await home.edit(one, change);
    if (result.status === "clash")
      throw new Error(
        `Someone else just changed #${one.task.number}. Try again.`,
      );
    return { ...one, task: result.task };
  };
  const finish = async (one: HomeTask) => {
    const isPart = ({ lane, task }: HomeTask) =>
      lane !== "done" && state.parents.get(task.id)?.id === one.task.id;
    return state.tasks.some(isPart) ? finishParts(one) : finishAlone(one);
  };
  const finishAlone = (one: HomeTask) =>
    attempt(async () => {
      const { lane, order, waiting } = one.task;
      const over = await edit(one, ({ lanes }) => ({
        lane: lanes.find(({ type }) => type === "done")?.id,
      })).catch((reason) => {
        // Those that aren't known here.
        if (reason instanceof UnfinishedParts) finishParts(one);
        else throw reason;
      });
      if (!over) return;
      ui.toast({
        message: `#${one.task.number} finished.`,
        duration: UNDO_MS,
        action: {
          label: "Undo",
          onClick: () =>
            void attempt(() => edit(over, () => ({ lane, order, waiting }))),
        },
      });
    });
  const reopen = (one: HomeTask) =>
    attempt(async () => {
      await edit(one, ({ lanes }) => ({
        lane: (
          lanes.find(({ type }) => type === "todo") ??
          lanes.find(({ type }) => type !== "done" && type !== "canceled")
        )?.id,
      }));
      ui.toast({ message: `#${one.task.number} is open again.` });
    });
  const setDue = (one: HomeTask, due: string) =>
    attempt(() => edit(one, () => ({ due })));
  return { attempt, finish, reopen, setDue };
}

export const mayEdit = ({ state }: HomePage, { channel, task }: HomeTask) =>
  !task.newer && !!state.channels.get(channel)?.can("editTasks");

/** A channel that takes one there. */
export function ChannelButton({
  children,
  className = "cht-where",
  hint,
  id,
  onClick,
}: {
  children?: React.ReactNode;
  className?: string;
  hint(name: string): string;
  id: string;
  onClick(): void;
}) {
  const { name, tint } = useChannels()(id);
  return (
    <Hint text={hint(name)}>
      <button
        className={className}
        data-color={tint}
        onClick={onClick}
        type="button"
      >
        <ChannelName id={id} size={14} />
        {children}
      </button>
    </Hint>
  );
}

/** A task's circle: a press finishes it. */
export function Ring({ one }: { one: HomeTask }) {
  const page = useHomePage();
  const { finish, reopen } = useHomeChanges();
  const group = groupOf(one, page.viewer, page.today);
  const done = group === "done";
  const { number } = one.task;
  const tone = isLate(one, page.today) ? "late" : group;
  if (!mayEdit(page, one))
    return <span className="cht-ring" data-tone={tone} />;
  const label = done ? `Open #${number} again` : `Finish #${number}`;
  return (
    <Hint text={done ? "Open again" : "Finish"}>
      <button
        aria-label={label}
        className="cht-ring"
        data-tone={tone}
        onClick={(event) => {
          event.stopPropagation();
          void (done ? reopen : finish)(one);
        }}
        type="button"
      >
        <Icon name="check" size={12} />
      </button>
    </Hint>
  );
}

/** When it is due, as a sentence would have it. */
export function When({ one }: { one: HomeTask }) {
  const { today } = useHomePage();
  const { due, finishedAt } = one.task;
  if (one.lane === "done")
    return finishedAt ? (
      <span className="cht-hwhen">
        {new Date(finishedAt * 1000).toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        })}
      </span>
    ) : null;
  if (!due || due === today) return null;
  return (
    <span className="cht-hwhen" data-late={due < today || undefined}>
      {due < today ? sinceLabel(due, today) : comingLabel(due, today)}
    </span>
  );
}

/** Who else has it, as far as they are shown. */
export const holdersOf = ({ lane, task }: HomeTask, viewer: string) =>
  lane === "done"
    ? []
    : task.assignees.filter((pubkey) => pubkey !== viewer).slice(0, 3);
export function Holders({ one }: { one: HomeTask }) {
  const { person, viewer } = useHomePage();
  const holders = holdersOf(one, viewer);
  return holders.length ? (
    <span className="cht-faces">
      {holders.map((pubkey) => (
        <Face hint key={pubkey} person={person(pubkey)} />
      ))}
    </span>
  ) : null;
}

/** What it waits for: `mine` when that is the viewer's answer. */
export function useWait(
  one: HomeTask,
): Readonly<{ mine: boolean; text: string }> | undefined {
  const { person, viewer } = useHomePage();
  const { waiting } = one.task;
  if (!waiting || one.lane === "done") return undefined;
  const { by, reason } = waiting;
  const mine = waiting.person === viewer;
  const who = mine
    ? by && by !== viewer
      ? person(by).name
      : "Waiting for you"
    : waiting.person
      ? `Waiting for ${person(waiting.person).name}`
      : "Waiting";
  return { mine, text: `${who}: ${reason}` };
}

/** A row or card opens its task on a press anywhere, and from the keyboard by
 * its title. */
export const useOpener = (one: HomeTask) => {
  const { open, openId, related } = useHomePage();
  const selected = openId === one.task.id;
  return {
    "data-home": one.task.id,
    "data-related": related.has(one.task.id) || undefined,
    "data-selected": selected || undefined,
    onClick: () => open(selected ? undefined : one),
  };
};
export const OpenTitle = ({
  children,
  one,
}: {
  children?: React.ReactNode;
  one: HomeTask;
}) => (
  <button className="cht-hopen cht-cut" type="button">
    {one.task.title}
    {children}
  </button>
);

/** Nothing for a task without one. */
export const Priority = ({ one }: { one: HomeTask }) =>
  one.task.priority === "none" ? null : (
    <PriorityMark priority={one.task.priority} size={14} />
  );
/** What it is a subtask of, or how many of its own are done. */
export function FamilyOf({ one: { task } }: { one: HomeTask }) {
  const { state } = useHomePage();
  const progress = state.progress.get(task.id);
  return (
    <>
      <ParentName parent={state.parents.get(task.id)} />
      {progress?.all ? (
        <ProgressChip partial={state.partial} progress={progress} />
      ) : null}
    </>
  );
}
export const TitleLine = ({ one }: { one: HomeTask }) => (
  <span className="cht-htitle">
    <OpenTitle one={one} />
    <FamilyOf one={one} />
    <Priority one={one} />
    <RepeatMark task={one.task} />
  </span>
);

export const RED: ReadonlySet<GroupName> = new Set(["waiting", "late"]);
