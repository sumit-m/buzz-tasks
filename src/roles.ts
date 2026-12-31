/** Who may do what, by role in the channel alone: a person and an agent with
 * the same role may do the same. */
import type { RelayEvent } from "./record.ts";
import { tag } from "./record.ts";

export type Role = "owner" | "admin" | "member" | "bot" | "guest" | "writer";

export const ACTIONS = [
  "addTasks",
  "editTasks",
  "deleteTasks",
  "editLabels",
  "deleteLabels",
  "changeLanes",
] as const;
/** What a channel can set. Labels here stand for modules too. */
export type Action = (typeof ACTIONS)[number];
export type Audience = "everyone" | "admins";
export type Permissions = Readonly<Record<Action, Audience>>;

export const DEFAULT_PERMISSIONS: Permissions = {
  addTasks: "everyone",
  editTasks: "everyone",
  deleteTasks: "admins",
  editLabels: "admins",
  deleteLabels: "admins",
  changeLanes: "admins",
};

export const isAdmin = (role: Role | undefined) =>
  role === "owner" || role === "admin";

/** Whether the relay keeps from someone with `role` who has which role: from a
 * channel's guests, and from people outside it. They change nothing, so what
 * was saved last will do for them. */
export const rolesHidden = (role: Role | undefined) =>
  !role || role === "guest";

/** Whether `role` may do `action`. Changing permissions is always the owner's
 * and admins'; without a role, or as a guest, nothing is allowed. */
export function may(
  role: Role | undefined,
  action: Action | "changePermissions",
  permissions: Permissions,
): boolean {
  if (isAdmin(role)) return true;
  if (role !== "member" && role !== "bot") return false;
  return action !== "changePermissions" && permissions[action] === "everyone";
}

export type Roster = ReadonlyMap<string, Role>;

/** The relay-signed member list (kind 39002). */
export const rosterOf = (event: RelayEvent | undefined): Roster =>
  new Map(
    event?.tags.flatMap(([name, pubkey, , role]) =>
      name === "p" && pubkey ? [[pubkey, (role || "member") as Role]] : [],
    ),
  );

const PUT_MEMBER = 9000;
const REMOVED = 9001;
const JOINED = 9021;
const LEFT = 9022;
/** The channel's own record of who had which role when. */
export const CREATED = 9007;
export const MEMBER_CHANGES = [PUT_MEMBER, REMOVED];
export const OWN_CHANGES = [JOINED, LEFT];

/** The role `pubkey` had at `time`, from those events. */
export function roleAt(
  changes: readonly RelayEvent[],
  pubkey: string,
  time: number,
): Role | undefined {
  let role: Role | undefined;
  for (const event of [...changes].sort(
    (a, b) => a.created_at - b.created_at,
  )) {
    if (event.created_at > time) break;
    if (event.pubkey === pubkey && event.kind === CREATED) role = "owner";
    else if (event.pubkey === pubkey && event.kind === LEFT) role = undefined;
    else if (event.pubkey === pubkey && event.kind === JOINED)
      role ??= "member";
    else if (!MEMBER_CHANGES.includes(event.kind)) continue;
    else if (tag(event, "p") === pubkey)
      role =
        event.kind === PUT_MEMBER
          ? ((tag(event, "role") ?? "member") as Role)
          : undefined;
  }
  return role;
}
