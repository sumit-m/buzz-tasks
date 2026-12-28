/** What a task is linked to: other tasks of the channel, and addresses. */
import { isUnfinished, type Lanes, laneFor } from "./settings.ts";
import type { Task } from "./task.ts";

export const RELATIONS = ["blocks", "blockedBy", "relates"] as const;
/** To another task. It is kept on the task it was added to and shows on both. */
export type Relation = Readonly<{
  kind: (typeof RELATIONS)[number];
  task: string;
}>;
/** To anything else, as an entry of NIP-TK's `refs`. */
export type Ref = Readonly<{ key: string; url?: string; title?: string }>;

const FROM_THE_OTHER = {
  blocks: "blockedBy",
  blockedBy: "blocks",
  relates: "relates",
} as const;

const GITHUB =
  /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/(pull|issues)\/(\d+)\/?$/i;
const LINEAR = /^https:\/\/linear\.app\/[^/]+\/issue\/([a-z0-9]+-\d+)(\/|$)/i;

/** `address` under the key NIP-TK gives it, so every client writes the same
 * one; undefined when it is no link. */
export function refOf(address: string): Ref | undefined {
  const text = address.trim();
  if (!URL.canParse(text) || /[\s<>]/.test(text)) return undefined;
  const url = new URL(text);
  if (url.protocol === "buzz:") return { key: `url:${url.href}` };
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  const { href } = url;
  url.hash = "";
  const [, owner, repo, kind, number] = GITHUB.exec(url.href) ?? [];
  if (owner && repo)
    return {
      key: `github:${kind === "pull" ? "pr" : "issue"}:${`${owner}/${repo}`.toLowerCase()}#${number}`,
      url: href,
    };
  const issue = LINEAR.exec(url.href)?.[1];
  return {
    key: issue
      ? `linear:issue:${issue.toUpperCase()}`
      : `url:${url.href.replace(/#$/, "")}`,
    url: href,
  };
}

/** Where a reference leads, if anywhere. */
export const addressOf = ({ key, url }: Ref) =>
  url ?? (/^url:(https?|buzz):/.test(key) ? key.slice(4) : undefined);

/** Every relation of `task`, as seen from it, those kept on others too. */
export function relationsOf(
  task: Pick<Task, "id" | "links">,
  tasks: readonly Task[],
): Relation[] {
  const found = new Map<string, Relation>();
  const add = (relation: Relation) =>
    found.set(`${relation.kind} ${relation.task}`, relation);
  task.links.forEach(add);
  for (const other of tasks)
    for (const { kind, task: to } of other.links)
      if (to === task.id) add({ kind: FROM_THE_OTHER[kind], task: other.id });
  return [...found.values()];
}

/** What is left to save, on either task, for `task` to lose `relation`. */
export function unlinked(
  task: Task,
  relation: Relation,
  tasks: readonly Task[],
): Readonly<{ task: Task; links: readonly Relation[] }>[] {
  const other = tasks.find(({ id }) => id === relation.task);
  const without = (from: Task, kind: Relation["kind"], to: string) => {
    const links = from.links.filter(
      (link) => link.kind !== kind || link.task !== to,
    );
    return links.length < from.links.length ? [{ task: from, links }] : [];
  };
  return [
    ...without(task, relation.kind, relation.task),
    ...(other ? without(other, FROM_THE_OTHER[relation.kind], task.id) : []),
  ];
}

/** Those `task` waits for that aren't finished or archived. */
export function blockersOf(
  task: Task,
  tasks: readonly Task[],
  lanes: Lanes,
): Task[] {
  const ids = relationsOf(task, tasks)
    .filter(({ kind }) => kind === "blockedBy")
    .map((relation) => relation.task);
  return tasks.filter(
    (other) =>
      ids.includes(other.id) &&
      !other.archived &&
      isUnfinished(laneFor(lanes, other)),
  );
}

/** The tasks that wait for one that isn't finished or archived. */
export function blockedTasks(
  tasks: readonly Task[],
  lanes: Lanes,
): ReadonlySet<string> {
  const unfinished = new Set(
    tasks
      .filter(
        (task) =>
          !task.archived &&
          !["done", "canceled"].includes(laneFor(lanes, task).type),
      )
      .map(({ id }) => id),
  );
  const blocked = new Set<string>();
  for (const { id, links } of tasks)
    for (const { kind, task } of links) {
      if (kind === "blockedBy" && unfinished.has(task)) blocked.add(id);
      if (kind === "blocks" && unfinished.has(id)) blocked.add(task);
    }
  return new Set([...blocked].filter((id) => unfinished.has(id)));
}
