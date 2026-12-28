/** The reviews tasks are linked to: what each is called, and whether it is
 * merged. The relay doesn't tell when that changes, so it is read again. */

import { type RelayEvent, tag } from "./record.ts";
import { addressOf, type Ref } from "./relations.ts";

const STATE_OF = {
  1630: "open",
  1631: "merged",
  1632: "closed",
  1633: "draft",
} as const;
export type ReviewState = (typeof STATE_OF)[keyof typeof STATE_OF];
export type Review = Readonly<{ title: string; state: ReviewState }>;
type Place = Readonly<{ id: string; owner: string; repository: string }>;
/** By id; undefined for one that is deleted or out of the viewer's reach, and
 * none yet for one that is still loading. */
export type Found = ReadonlyMap<string, Review | undefined>;

const KEY = /^[0-9a-f]{64}$/i;

/** The review `ref` leads to, if it is one of this community's. */
export function reviewIn(ref: Ref): Place | undefined {
  const address = addressOf(ref);
  if (!address?.startsWith("buzz://pr") || !URL.canParse(address))
    return undefined;
  const { hostname, searchParams } = new URL(address);
  const [id = "", owner = "", repository = ""] = ["id", "owner", "d"].map(
    (name) => searchParams.get(name) ?? "",
  );
  return hostname === "pr" && KEY.test(id) && KEY.test(owner) && repository
    ? { id: id.toLowerCase(), owner: owner.toLowerCase(), repository }
    : undefined;
}

/** How many of the linked reviews are merged, once one is. Those closed
 * without a merge don't count. */
export function mergedOf(
  refs: readonly Ref[],
  found: Found,
): Readonly<{ merged: number; all: number }> | undefined {
  const ids = new Set(refs.flatMap((ref) => reviewIn(ref)?.id ?? []));
  const states = [...ids]
    .map((id) => found.get(id)?.state)
    .filter((state) => state !== "closed");
  const merged = states.filter((state) => state === "merged").length;
  return merged ? { merged, all: states.length } : undefined;
}

/** What `events` say of the review at `place`. Its state is up to its author
 * and the repository's owner and maintainers; others can sign one too. */
function reviewAt(
  { id, owner, repository }: Place,
  events: readonly RelayEvent[],
): Review | undefined {
  const review = events.find((event) => event.kind === 1618 && event.id === id);
  const home = events.find(
    (event) =>
      event.kind === 30617 &&
      event.pubkey === owner &&
      tag(event, "d") === repository,
  );
  if (!review || !home || tag(review, "a") !== `30617:${owner}:${repository}`)
    return undefined;
  const maintainers = home.tags
    .filter(([name]) => name === "maintainers")
    .flatMap(([, ...pubkeys]) => pubkeys);
  const allowed = new Set([review.pubkey, owner, ...maintainers]);
  const newest = events
    .filter(
      ({ kind, pubkey, tags }) =>
        kind in STATE_OF &&
        allowed.has(pubkey) &&
        tags.some(
          ([name, value, , marker]) =>
            name === "e" && value === id && marker === "root",
        ),
    )
    .reduce<RelayEvent | undefined>(
      (last, event) =>
        last && last.created_at > event.created_at ? last : event,
      undefined,
    );
  return {
    title: tag(review, "subject") ?? review.content.split("\n")[0] ?? "",
    state: newest ? STATE_OF[newest.kind as keyof typeof STATE_OF] : "open",
  };
}

type Read = (
  filters: readonly Readonly<Record<string, unknown>>[],
  signal: AbortSignal,
) => Promise<readonly RelayEvent[]>;

const TOGETHER_MS = 30;
const FRESH_MS = 10_000;
const RETRY_MS = 10_000;
const READ_MS = 15_000;
const LOOK_AGAIN_MS = 5 * 60_000;
const AT_ONCE = 50;

/** Reads the reviews that are watched, all that show at once in one go. */
export function openReviews(
  read: Read,
  /** Calls `listener` when the person comes back to the app. */
  onReturn: (listener: () => void) => () => void,
) {
  const watched = new Map<string, { place: Place; by: number }>();
  const askedAt = new Map<string, number>();
  const listeners = new Set<() => void>();
  let due = new Map<string, Place>();
  let found: Found = new Map();
  let soon: ReturnType<typeof setTimeout> | undefined;
  let stop: (() => void) | undefined;

  const ask = (places: Iterable<Place>) => {
    const now = Date.now();
    for (const place of places) {
      if (now - (askedAt.get(place.id) ?? -FRESH_MS) < FRESH_MS) continue;
      askedAt.set(place.id, now);
      due.set(place.id, place);
    }
    if (due.size && !soon) soon = setTimeout(readDue, TOGETHER_MS);
  };
  const askAll = () => ask([...watched.values()].map(({ place }) => place));

  function readDue() {
    soon = undefined;
    const places = [...due.values()];
    due = new Map();
    for (let at = 0; at < places.length; at += AT_ONCE)
      void load(places.slice(at, at + AT_ONCE));
  }

  async function load(places: readonly Place[]) {
    const ids = places.map(({ id }) => id);
    let events: readonly RelayEvent[] | undefined;
    try {
      events = await read(
        [
          { kinds: [1618], ids, limit: ids.length },
          { kinds: Object.keys(STATE_OF).map(Number), "#e": ids, limit: 500 },
          {
            kinds: [30617],
            authors: [...new Set(places.map(({ owner }) => owner))],
            "#d": [...new Set(places.map(({ repository }) => repository))],
            limit: 500,
          },
        ],
        AbortSignal.timeout(READ_MS),
      );
    } catch {
      for (const id of ids) askedAt.delete(id);
      setTimeout(askAll, RETRY_MS);
    }
    const next = new Map(found);
    for (const place of places)
      next.set(
        place.id,
        events ? reviewAt(place, events) : found.get(place.id),
      );
    found = next;
    for (const listener of [...listeners]) listener();
  }

  return {
    snapshot: () => found,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Keeps `places` current until the returned function is called. */
    watch(places: readonly Place[]) {
      for (const place of places) {
        const by = watched.get(place.id)?.by ?? 0;
        watched.set(place.id, { place, by: by + 1 });
      }
      if (watched.size && !stop) {
        const looking = setInterval(askAll, LOOK_AGAIN_MS);
        const stopReturn = onReturn(askAll);
        stop = () => {
          clearInterval(looking);
          stopReturn();
        };
      }
      ask(places);
      return () => {
        for (const { id } of places) {
          const last = watched.get(id);
          if (last && last.by > 1)
            watched.set(id, { ...last, by: last.by - 1 });
          else watched.delete(id);
        }
        if (watched.size) return;
        stop?.();
        stop = undefined;
      };
    },
  };
}
export type Reviews = ReturnType<typeof openReviews>;
