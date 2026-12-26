/** What a channel sets for its tasks: lanes, permissions, labels, modules. */
import {
  contentOf,
  isObject,
  type JsonObject,
  type RelayEvent,
  recordOf,
} from "./record.ts";
import {
  ACTIONS,
  type Action,
  type Audience,
  DEFAULT_PERMISSIONS,
  type Permissions,
} from "./roles.ts";

export const LANE_TYPES = [
  "backlog",
  "todo",
  "doing",
  "done",
  "canceled",
] as const;
export type LaneType = (typeof LANE_TYPES)[number];
/** The four of upstream's task format (NIP-TK). */
export type Status = "open" | "active" | "done" | "canceled";
export const STATUS_OF: Readonly<Record<LaneType, Status>> = {
  backlog: "open",
  todo: "open",
  doing: "active",
  done: "done",
  canceled: "canceled",
};

export type Lane = Readonly<{ id: string; name: string; type: LaneType }>;
export type Lanes = Readonly<{
  lanes: readonly Lane[];
  /** Where each deleted lane's tasks went. */
  moved: Readonly<Record<string, string>>;
}>;

export const DEFAULT_LANES: Lanes = {
  lanes: [
    { id: "backlog", name: "Backlog", type: "backlog" },
    { id: "todo", name: "To do", type: "todo" },
    { id: "doing", name: "In progress", type: "doing" },
    { id: "review", name: "Review", type: "doing" },
    { id: "done", name: "Done", type: "done" },
    { id: "canceled", name: "Canceled", type: "canceled" },
  ],
  moved: {},
};

export const isUnfinished = ({ type }: Lane) =>
  type !== "done" && type !== "canceled";
const hasWhatItNeeds = (lanes: readonly Lane[]) =>
  lanes.some(({ type }) => type === "done") && lanes.some(isUnfinished);

/** Another client's lanes as far as they can be used, or undefined when tasks
 * would have nowhere to be. */
export function lanesOf(event: RelayEvent): Lanes | undefined {
  const content = contentOf(event);
  if (!Array.isArray(content?.lanes)) return undefined;
  const seen = new Set<string>();
  const lanes = content.lanes.flatMap((lane: unknown): Lane[] => {
    if (!isObject(lane)) return [];
    const { id, name, type } = lane;
    if (typeof id !== "string" || typeof name !== "string" || seen.has(id))
      return [];
    if (!LANE_TYPES.includes(type as LaneType)) return [];
    seen.add(id);
    return [{ id, name, type: type as LaneType }];
  });
  if (!hasWhatItNeeds(lanes)) return undefined;
  const moved = isObject(content.moved) ? content.moved : {};
  return {
    lanes,
    moved: Object.fromEntries(
      Object.entries(moved).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ),
  };
}

/** The lane a task is in: its own, the one its deleted lane's tasks went to,
 * or, for a task from another client, the first that fits its status. */
export function laneFor(
  { lanes, moved }: Lanes,
  task: Readonly<{ lane?: string | undefined; status: Status }>,
): Lane {
  const visited = new Set<string>();
  for (let id = task.lane; id && !visited.has(id); id = moved[id]) {
    visited.add(id);
    const lane = lanes.find((other) => other.id === id);
    if (lane) return lane;
  }
  const fitting: readonly LaneType[] =
    task.status === "open"
      ? ["todo", "backlog"]
      : task.status === "active"
        ? ["doing"]
        : [task.status, "done"];
  for (const type of fitting) {
    const lane = lanes.find((other) => other.type === type);
    if (lane) return lane;
  }
  return (lanes.find(isUnfinished) ?? lanes[0]) as Lane;
}

export type LaneChange =
  | Readonly<{ add: Lane; before?: string }>
  | Readonly<{ rename: string; name: string }>
  | Readonly<{ retype: string; type: LaneType }>
  | Readonly<{ move: string; before?: string }>
  | Readonly<{ remove: string; tasksTo: string }>;

const place = (lanes: readonly Lane[], lane: Lane, before?: string) => {
  const rest = lanes.filter(({ id }) => id !== lane.id);
  const at = rest.findIndex(({ id }) => id === before);
  return rest.toSpliced(at === -1 ? rest.length : at, 0, lane);
};

export function changeLanes(current: Lanes, change: LaneChange): Lanes {
  const lane = (id: string) => {
    const found = current.lanes.find((other) => other.id === id);
    if (!found) throw new Error("This lane was deleted.");
    return found;
  };
  const having = (lanes: readonly Lane[], moved = current.moved): Lanes => {
    if (!hasWhatItNeeds(lanes))
      throw new Error(
        "Keep at least one lane for finished tasks and one for open tasks.",
      );
    return { lanes, moved };
  };
  if ("add" in change)
    return having(place(current.lanes, change.add, change.before));
  if ("move" in change)
    return having(place(current.lanes, lane(change.move), change.before));
  if ("remove" in change) {
    const { remove, tasksTo } = change;
    if (lane(remove) === lane(tasksTo))
      throw new Error("Choose another lane for its tasks.");
    return having(
      current.lanes.filter(({ id }) => id !== remove),
      { ...current.moved, [remove]: tasksTo },
    );
  }
  const changed =
    "rename" in change
      ? { ...lane(change.rename), name: named(change.name) }
      : { ...lane(change.retype), type: change.type };
  return having(
    current.lanes.map((other) => (other.id === changed.id ? changed : other)),
  );
}

export function permissionsOf(event: RelayEvent): Permissions | undefined {
  const content = contentOf(event);
  if (!content) return undefined;
  const audience = (action: Action): Audience => {
    const value = content[action];
    return value === "everyone" || value === "admins"
      ? value
      : DEFAULT_PERMISSIONS[action];
  };
  return Object.fromEntries(
    ACTIONS.map((action) => [action, audience(action)]),
  ) as Permissions;
}

/** The names of the app's own tints. */
export const COLORS = [
  "blue",
  "green",
  "yellow",
  "red",
  "teal",
  "purple",
  "orange",
  "pink",
  "indigo",
  "gray",
] as const;
export type Color = (typeof COLORS)[number];

export type Label = Readonly<{ id: string; name: string; color: Color }>;
export type Module = Readonly<{
  id: string;
  name: string;
  description: string;
  /** Not offered any more; its tasks keep it. */
  archived: boolean;
}>;

/** What a label or module is called; undefined when it can't be read. */
export function nameOf(event: RelayEvent): string | undefined {
  const name = contentOf(event)?.name;
  return typeof name === "string" && name.trim() ? name : undefined;
}

export function moduleOf(event: RelayEvent): Module | undefined {
  const name = nameOf(event);
  const { archived, description } = contentOf(event) ?? {};
  return name
    ? {
        id: recordOf(event),
        name,
        description: typeof description === "string" ? description : "",
        archived: archived === true,
      }
    : undefined;
}

export function labelOf(event: RelayEvent): Label | undefined {
  const name = nameOf(event);
  const color = contentOf(event)?.color as Color;
  return name
    ? {
        id: recordOf(event),
        name,
        color: COLORS.includes(color) ? color : "gray",
      }
    : undefined;
}

/** The colour the fewest labels have, in the order of `COLORS`. */
export function nextColor(labels: readonly Label[]): Color {
  const uses = (color: Color) =>
    labels.filter((label) => label.color === color).length;
  return COLORS.reduce((best, color) =>
    uses(color) < uses(best) ? color : best,
  );
}

/** One line, as a title or name is kept. */
export function named(text: string): string {
  const name = text.replace(/\s+/g, " ").trim();
  if (!name) throw new Error("Enter a name.");
  if (new TextEncoder().encode(name).length > 512)
    throw new Error("This name is too long.");
  return name;
}

export const sameName = (a: string, b: string) =>
  a.toLowerCase() === b.toLowerCase();

/** `content` with `fields` changed: what other versions added stays. */
export const withFields = (
  content: JsonObject | undefined,
  fields: JsonObject,
): string => JSON.stringify({ version: 1, ...content, ...fields });
