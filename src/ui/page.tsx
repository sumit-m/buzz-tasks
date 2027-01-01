/** What every part of the pages reaches for: the board, the people, and one
 * way to run a change and tell when it fails. */
import * as React from "react";
import type { Board, BoardState, EditResult } from "../board.ts";
import {
  askAgain,
  concerned,
  newChat,
  startConcerns,
  tellAssigned,
  tell as tellInChat,
  tellStart,
  tellWaiting,
} from "../chat.ts";
import { type Item, ticked, withoutItem, wordsOf } from "../checklist.ts";
import { linkTo } from "../links.ts";
import {
  forNext,
  newestOf,
  type Repeating,
  repeating,
  repeatingFrom,
} from "../repeat.ts";
import { laneFor } from "../settings.ts";
import { isUnstarted, seconds } from "../start.ts";
import { type Families, openParts } from "../subtasks.ts";
import {
  PLUGIN_ID,
  type Task,
  type TaskFields,
  type Waiting,
} from "../task.ts";
import { postIn } from "./announce.ts";
import type { Conversation, HostUi, PageSession } from "./host.ts";
import css from "./styles.css";

export type Page = Readonly<{
  ui: HostUi;
  conversation: Conversation;
  session: PageSession;
  channel: string;
  viewer: string;
  board: Board;
  state: BoardState;
  today: string;
  /** Tasks that wait for an unfinished one. */
  blocked: ReadonlySet<string>;
  families: Families;
  /** Asks what becomes of the unfinished subtasks of `task`, then saves
   * `changes`, which finish it. */
  finishParts(task: Task, changes: Partial<TaskFields>): void;
  openTask(id: string | undefined): void;
  /** Opens what another plugin shows in a panel beside the conversation in
   * view; false when none is, or no plugin shows it. */
  openBeside(target: string): boolean;
  /** Leaves another task's panel open. */
  closeTask(id: string): void;
  /** Keeps the board open, also when the page closes, until it is called. */
  hold(): () => void;
}>;
const PageContext = React.createContext<Page | undefined>(undefined);
export const PageProvider = PageContext.Provider;

export function usePage(): Page {
  const page = React.useContext(PageContext);
  if (!page) throw new Error("Not inside a task page");
  return page;
}

export function useMayEdit(task: Task): boolean {
  const { board } = usePage();
  return board.can("editTasks") && !task.newer;
}

/** The app's controls, for what shows both here and in a chat. */
export const UiContext = React.createContext<HostUi | undefined>(undefined);

/** The app's own tooltip on `children`, one element of ours; none without
 * `text`. Only for what isn't said in it or beside it. */
export function Hint({
  children,
  text,
}: {
  children: React.ReactElement;
  text: string;
}) {
  const ui = React.useContext(UiContext);
  return ui && text ? (
    <ui.Tooltip content={text} side="bottom">
      {children}
    </ui.Tooltip>
  ) : (
    children
  );
}

/** How wide the element is, kept current; 0 until it shows. */
export function useWidth(element: React.RefObject<HTMLElement | null>): number {
  const [width, setWidth] = React.useState(0);
  React.useLayoutEffect(() => {
    const shown = element.current;
    if (!shown) return;
    const measure = () => setWidth(shown.clientWidth);
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(shown);
    return () => resized.disconnect();
  }, [element]);
  return width;
}

/** Changes with the styles, so an updated plugin brings its own. */
const STYLE = `${PLUGIN_ID}-${css.length}`;

/** Our styles and colours, for each separate piece the app places. */
export function Styled({
  as: Element = "div",
  className = "",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "div" | "span" }) {
  return (
    <Element {...props} className={`cht ${className}`}>
      {/* React keeps one of these, however many cards a chat has. */}
      <style href={STYLE} precedence="medium">
        {css}
      </style>
      {props.children}
    </Element>
  );
}

/** Whether a key is for the input method, as Enter that picks a Japanese word.
 * Safari and Buzz Desktop on a Mac tell only by the code. */
export const isComposing = (event: KeyboardEvent) =>
  event.isComposing || event.keyCode === 229;

export const isEnter = (event: React.KeyboardEvent) =>
  event.key === "Enter" && !isComposing(event.nativeEvent);

/** Escape leaves the field it is pressed in, not the app's tab around it. */
export const onEscape = (leave: () => void) => (event: React.KeyboardEvent) => {
  if (event.key !== "Escape") return;
  event.stopPropagation();
  if (!isComposing(event.nativeEvent)) leave();
};

export type Person = Readonly<{
  pubkey: string;
  /** As they call themselves, for a mention. */
  handle: string;
  /** Told apart from others of the same name. */
  name: string;
  picture: string | undefined;
  agent: boolean;
}>;

/** Names and pictures of `pubkeys`, kept current. */
export function usePeople(
  session: PageSession,
  pubkeys: readonly string[],
): (pubkey: string) => Person {
  const { media, names, profiles } = session;
  const key = pubkeys.join();
  const [, redraw] = React.useReducer((count: number) => count + 1, 0);
  React.useEffect(() => {
    const ids = key ? key.split(",") : [];
    const stop = [profiles.subscribe(redraw, ids), names?.subscribe(redraw)];
    profiles.ensure(ids).catch(() => {});
    return () => {
      for (const end of stop) end?.();
    };
  }, [key, names, profiles]);
  return (pubkey) => {
    const profile = profiles.snapshot().get(pubkey);
    const fallback = profile?.name ?? pubkey.slice(0, 8);
    return {
      pubkey,
      handle: fallback,
      name: names?.resolve(pubkey, fallback) ?? fallback,
      picture: profile?.picture && media(profile.picture, "avatar"),
      agent: !!profile?.isAgent,
    };
  };
}

/** Everyone in the channel, by name, the viewer first. */
export function useMembers(): Readonly<{
  members: readonly Person[];
  person(pubkey: string): Person;
}> {
  const { session, state, viewer } = usePage();
  const everyone = [
    ...new Set([
      ...state.roster.keys(),
      ...state.tasks.flatMap((task) => task.assignees),
    ]),
  ].sort();
  const known = usePeople(session, everyone);
  const person = (pubkey: string): Person => {
    const found = known(pubkey);
    return state.roster.get(pubkey) === "bot"
      ? { ...found, agent: true }
      : found;
  };
  const members = [...state.roster]
    .filter(([, role]) => role !== "writer")
    .map(([pubkey]) => person(pubkey))
    .sort(
      (a, b) =>
        Number(b.pubkey === viewer) - Number(a.pubkey === viewer) ||
        a.name.localeCompare(b.name),
    );
  return { members, person };
}

/** How long a notice offers to undo something. */
export const UNDO_MS = 5_000;

export const messageOf = (reason: unknown) =>
  reason instanceof Error ? reason.message : "Something went wrong.";

const FIELD_NAME: Partial<Record<keyof TaskFields, string>> = {
  kind: "type",
  due: "due date",
  start: "start date",
  repeat: "repeat",
  doneWhen: "“done when”",
  parent: "“subtask of”",
  refs: "links",
  waiting: "“waiting for”",
};

/** Whether changes to a task of a series are for all later ones too. */
export const ForAllContext = React.createContext(false);

/** Runs changes, with a notice for what went wrong. */
export function useChanges() {
  const forAll = React.useContext(ForAllContext);
  const {
    board,
    channel,
    closeTask,
    families,
    finishParts,
    session,
    state,
    ui,
    viewer,
  } = usePage();
  const { person } = useMembers();
  const failed = (reason: unknown) => {
    ui.toast({ message: messageOf(reason), tone: "error" });
  };
  /** False when it failed; the person has been told. */
  const attempt = async (work: () => Promise<unknown>): Promise<boolean> => {
    try {
      await work();
      return true;
    } catch (reason) {
      failed(reason);
      return false;
    }
  };
  const settle = (
    result: EditResult,
    changes: Partial<TaskFields>,
    again: (task: Task) => unknown = (task) => edit(task, changes),
  ) => {
    if (result.status === "saved") return;
    const { fields, task } = result;
    const what = fields.map((field) => FIELD_NAME[field] ?? field).join(", ");
    ui.toast({
      message: `Someone else just changed the ${what} of #${task.number}.`,
      action: { label: "Use mine", onClick: () => void again(task) },
    });
  };
  /** Also false while a dialog asks about the task's subtasks. */
  const edit = async (
    task: Task,
    changes: Partial<TaskFields>,
  ): Promise<boolean> => {
    if (board.leftBy(task, changes).length) {
      finishParts(task, changes);
      return false;
    }
    return attempt(async () => {
      const result = await board.editTask(task, changes, forAll);
      settle(result, changes);
      if (result.status === "saved") offerCancel(task, result.task);
      if (forAll) await editNewest(task, changes);
    });
  };
  /** A canceled task leaves its subtasks as they are, unless the person wants
   * them canceled too. */
  const offerCancel = (before: Task, after: Task) => {
    const { lanes } = state;
    const to = laneFor(lanes, after);
    const parts = openParts(after.id, families, lanes);
    if (to.type !== "canceled" || !parts.length) return;
    if (laneFor(lanes, before).type === "canceled") return;
    const many = parts.length > 1;
    ui.toast({
      message: `#${after.number} is canceled, but ${many ? `${parts.length} subtasks aren’t` : "1 subtask isn’t"} finished.`,
      action: {
        label: many ? "Cancel them too" : "Cancel it too",
        onClick: () => {
          for (const part of parts) void edit(part, { lane: to.id });
        },
      },
    });
  };
  /** The next one is a task of its own already once `task` has started. */
  const editNewest = async (task: Task, changes: Partial<TaskFields>) => {
    const newest = newestOf(task, state.tasks);
    if (!newest || newest.id === task.id) return;
    if (!isUnstarted(newest, state.lanes)) return;
    const copied = forNext(changes, seconds());
    if (!copied) return;
    const { assignees } = copied;
    const result = await board.editTask(newest, copied, true);
    settle(result, copied);
    if (result.status === "saved" && assignees)
      void tell(
        result.task,
        assignees.filter((pubkey) => !newest.assignees.includes(pubkey)),
      );
  };
  /** On whatever the notes are by then, so there is nothing to settle. */
  const tick = (task: Task, item: Item): Promise<boolean> =>
    attempt(async () => {
      const notes = ticked(task.notes, item, !item.done);
      const { status } = await board.editTask(task, { notes });
      if (status === "clash")
        throw new Error(
          "That item is gone: someone else changed the checklist in the meantime.",
        );
    });
  /** Adds a subtask, in the lane of work to be done. */
  const addPart = (
    task: Task,
    fields: Pick<TaskFields, "title"> & Partial<TaskFields>,
  ) =>
    attempt(() =>
      board.addTask({
        ...fields,
        parent: task.id,
        lane: state.lanes.lanes.find(({ type }) => type === "todo")?.id,
      }),
    );
  /** Makes an item of its checklist a subtask, with what is below it. */
  const split = async (task: Task, item: Item): Promise<boolean> => {
    const { below, notes } = withoutItem(task.notes, item);
    const title = wordsOf(item.text);
    const rest = [title === item.text ? "" : item.text, below];
    return (
      (await addPart(task, {
        title: title || item.text,
        notes: rest.filter(Boolean).join("\n\n"),
      })) && edit(task, { notes })
    );
  };
  const post = postIn(session, channel);
  const startChat = (task: Task) =>
    attempt(() => newChat(board, channel, task, post));
  const others = (pubkeys: readonly string[]) =>
    pubkeys.filter((pubkey) => pubkey !== viewer).map(person);
  /** Tells people other than the viewer that the task is theirs. */
  const tell = async (task: Task, pubkeys: readonly string[]) => {
    const people = others(pubkeys);
    if (!people.length) return;
    try {
      await tellAssigned(board, channel, task, people, post);
    } catch {
      failed(new Error("Assigned, but unable to send the message."));
    }
  };
  const unsent = () =>
    failed(new Error("Saved, but unable to send the message."));
  /** Sets or clears when work should start, with what else goes along, and tells
   * the agents that have the task. False when it wasn't saved. */
  const setStart = async (
    task: Task,
    start: number | undefined,
    more: Partial<TaskFields> = {},
  ): Promise<boolean> => {
    const changes = { ...more, start, asked: start && seconds() };
    let saved: Task | undefined;
    await attempt(async () => {
      const result = await board.editTask(task, changes, forAll);
      settle(result, changes, (theirs) => setStart(theirs, start, more));
      if (result.status === "saved") saved = result.task;
    });
    if (!saved) return false;
    const agents = others(
      startConcerns(board, task, saved, (pubkey) => person(pubkey).agent),
    );
    if (agents.length)
      tellStart(board, channel, saved, task, agents, post).catch(unsent);
    return true;
  };
  /** Makes `task`, the newest of its series, come back by `rule`, or no more. */
  const setRepeat = async (
    task: Task,
    rule: Repeating | undefined,
  ): Promise<boolean> => {
    // One that was deleted came after it: another may again.
    const again = { next: undefined };
    if (!rule) return edit(task, { repeat: undefined });
    if (!isUnstarted(task, state.lanes))
      return edit(task, {
        ...again,
        repeat: repeatingFrom(rule, task, seconds()),
      });
    const { due, repeat, start } = repeating(rule, task, seconds());
    const changes = { ...again, repeat, ...(due !== task.due && { due }) };
    return start === task.start
      ? edit(task, changes)
      : setStart(task, start, changes);
  };
  /** Asks its agents to start; without any, whoever presses it starts. */
  const startNow = (task: Task): Promise<boolean> => {
    const now = seconds();
    if (task.assignees.some((pubkey) => person(pubkey).agent))
      return setStart(task, now);
    const lane = state.lanes.lanes.find(({ type }) => type === "doing");
    return edit(task, {
      ...(lane && { lane: lane.id }),
      ...((!lane || (task.start ?? 0) > now) && { start: now }),
    });
  };
  const remind = (task: Task): Promise<boolean> =>
    attempt(async () => {
      await askAgain(board, channel, task, others(task.assignees), post);
      await board.editTask(task, { asked: seconds() });
    });
  /** Sets what the task waits for, or ends it, and tells whom that concerns.
   * False when it wasn't saved. */
  const wait = async (
    task: Task,
    waiting: Waiting | undefined,
  ): Promise<boolean> => {
    let saved: Task | undefined;
    await attempt(async () => {
      const result = await board.editTask(task, { waiting });
      settle(result, { waiting });
      if (result.status === "saved") saved = result.task;
    });
    if (!saved) return false;
    const who = concerned(task.waiting, waiting, viewer);
    if (who && state.roster.has(who))
      tellWaiting(board, channel, saved, task.waiting, person(who), post).catch(
        unsent,
      );
    return true;
  };
  /** Answers whoever asked what `task` waits for, which ends the wait. False
   * when it wasn't sent. */
  const reply = (task: Task, text: string): Promise<boolean> =>
    attempt(async () => {
      const { waiting } = task;
      if (!waiting) return;
      const asker = person(waiting.by);
      const sent = await tellInChat(
        board,
        channel,
        task,
        [asker],
        // In a Solo chat nothing around it says which task it is about.
        `@${asker.handle} ${text}${state.solo ? `\n${linkTo({ channel, task: task.id })}` : ""}`,
        post,
      );
      if (!(await board.messageArrives(sent)))
        throw new Error("Unable to send the message.");
      const over = { waiting: undefined };
      if (board.can("editTasks"))
        settle(await board.editTask(task, over), over);
      ui.toast({
        message: state.solo
          ? "Replied in the chat."
          : "Replied in the task's chat.",
      });
    });
  /** Off the board and out of its panel, or back in its lane. */
  const archive = async (task: Task, archived: boolean) => {
    if (archived) closeTask(task.id);
    if (!(await edit(task, { archived }))) return;
    ui.toast({
      message: `#${task.number} ${archived ? "archived" : "restored"}.`,
      ...(archived
        ? {
            duration: UNDO_MS,
            action: {
              label: "Undo",
              onClick: () =>
                void edit({ ...task, archived }, { archived: false }),
            },
          }
        : {}),
    });
  };
  /** In front of another lane, or last when none is named. */
  const moveLane = (id: string, before: string | undefined) =>
    attempt(() => board.editLanes({ move: id, ...(before ? { before } : {}) }));
  const copy = (text: string, done: string) =>
    attempt(async () => {
      await navigator.clipboard.writeText(text);
      ui.toast({ message: done });
    });
  return {
    addPart,
    archive,
    attempt,
    copy,
    edit,
    moveLane,
    remind,
    reply,
    setRepeat,
    setStart,
    split,
    startChat,
    startNow,
    tell,
    tick,
    wait,
  };
}

export function useNames() {
  const { state } = usePage();
  const { person } = useMembers();
  return {
    lane: (task: Task) => laneFor(state.lanes, task).name,
    label: (id: string) =>
      state.labels.find((label) => label.id === id)?.name ?? "a deleted label",
    module: (id: string) =>
      state.modules.find((module) => module.id === id)?.name ??
      "a deleted module",
    person: (pubkey: string) => person(pubkey).name,
    task: (id: string) => {
      const task = state.tasks.find((other) => other.id === id);
      return task ? `#${task.number} ${task.title}` : "a deleted task";
    },
  };
}
