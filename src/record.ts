/** NIP-AR artifacts (kind 45010), the records everything is kept in: each
 * save is a whole revision that names the one before it. */
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";

export const RECORD_KIND = 45010;

export type RelayEvent = Readonly<{
  id: string;
  pubkey: string;
  kind: number;
  created_at: number;
  content: string;
  tags: readonly (readonly string[])[];
}>;
export type EventTemplate = Readonly<{
  kind: number;
  content: string;
  tags: string[][];
}>;

export const tag = (event: Pick<RelayEvent, "tags">, name: string) =>
  event.tags.find((entry) => entry[0] === name)?.[1];

export const recordOf = (event: RelayEvent) => tag(event, "d") ?? "";
export const isDeletion = (event: RelayEvent) => tag(event, "op") === "delete";

const ENVELOPE = new Set([
  "ar",
  "d",
  "h",
  "type",
  "title",
  "op",
  "prev",
  "root",
]);
/** Tags that belong to one signature or one text, never copied to the next. */
const NOT_KEPT = new Set(["auth", "preview"]);

export type Snapshot = Readonly<{
  title: string;
  /** The conversation the record belongs to, a thread root in the channel. */
  root?: string | undefined;
  tags: string[][];
  content: string;
}>;

/** The next revision of `head`, or the first one. A deleted record comes back
 * as a restore. Tags on `head` that neither the envelope nor `owned` names are
 * kept, as another client may have put them there. */
export function revision(
  at: Readonly<{ channel: string; type: string; id: string }>,
  head: RelayEvent | undefined,
  next: Snapshot,
  owned: ReadonlySet<string> = new Set(),
): EventTemplate {
  const kept = (head?.tags ?? []).filter(
    ([name = ""]) =>
      !ENVELOPE.has(name) && !NOT_KEPT.has(name) && !owned.has(name),
  );
  return {
    kind: RECORD_KIND,
    content: next.content,
    tags: [
      ...envelope(
        at,
        !head ? "create" : isDeletion(head) ? "restore" : "update",
      ),
      ["title", next.title],
      ...(head ? [["prev", head.id]] : []),
      ...(next.root ? [["root", next.root]] : []),
      ...next.tags,
      ...kept.map((entry) => [...entry]),
    ],
  };
}

export function deletion(head: RelayEvent): EventTemplate {
  const root = tag(head, "root");
  return {
    kind: RECORD_KIND,
    content: "",
    tags: [
      ...envelope(
        {
          channel: tag(head, "h") ?? "",
          type: tag(head, "type") ?? "",
          id: recordOf(head),
        },
        "delete",
      ),
      ["prev", head.id],
      ...(root ? [["root", root]] : []),
    ],
  };
}

const envelope = (
  { channel, type, id }: { channel: string; type: string; id: string },
  op: string,
) => [
  ["ar", "1"],
  ["d", id],
  ["h", channel],
  ["type", type],
  ["op", op],
];

/** NIP-AR's derived identity: everyone who makes the record `key` of `type` in
 * `channel` arrives at the same id, so only one of them can create it. */
export function derivedId(channel: string, type: string, key: string): string {
  const hash = bytesToHex(
    sha256(utf8ToBytes(`nip-ar-artifact\0${channel}\0${type}\0${key}`)),
  );
  const variant = ((Number.parseInt(hash.slice(16, 18), 16) & 63) | 128)
    .toString(16)
    .padStart(2, "0");
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `8${hash.slice(13, 16)}`,
    `${variant}${hash.slice(18, 20)}`,
    hash.slice(20, 32),
  ].join("-");
}

export type JsonObject = Readonly<Record<string, unknown>>;

export const isObject = (value: unknown): value is JsonObject =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A record's content, or undefined when it isn't a JSON object. */
export function contentOf(event: RelayEvent): JsonObject | undefined {
  try {
    const value: unknown = JSON.parse(event.content);
    return isObject(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Revisions from first to last by what each one replaced: signers choose
 * their own `created_at`, so it doesn't order them. */
export function inOrder(revisions: readonly RelayEvent[]): RelayEvent[] {
  const after = new Map(revisions.map((event) => [tag(event, "prev"), event]));
  const known = new Set(revisions.map(({ id }) => id));
  let next = revisions.find((event) => {
    const previous = tag(event, "prev");
    return previous === undefined || !known.has(previous);
  });
  const ordered: RelayEvent[] = [];
  while (next && ordered.length < revisions.length) {
    ordered.push(next);
    next = after.get(next.id);
  }
  return ordered;
}

/** Brings a deleted record back as `last`, its revision before the deletion. */
export function restoration(
  deleted: RelayEvent,
  last: RelayEvent,
): EventTemplate {
  return revision(
    {
      channel: tag(last, "h") ?? "",
      type: tag(last, "type") ?? "",
      id: recordOf(last),
    },
    deleted,
    {
      title: tag(last, "title") ?? "",
      root: tag(last, "root"),
      content: last.content,
      tags: last.tags
        .filter(([name = ""]) => !ENVELOPE.has(name) && !NOT_KEPT.has(name))
        .map((entry) => [...entry]),
    },
  );
}
