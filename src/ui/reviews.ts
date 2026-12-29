/** The reviews linked to the tasks in view, read once for all that show them. */
import * as React from "react";
import type { Ref } from "../relations.ts";
import { type Found, openReviews, type Reviews, reviewIn } from "../reviews.ts";
import type { PageSession } from "./host.ts";
import { usePage } from "./page.tsx";

const opened = new WeakMap<PageSession, Reviews>();

function onReturn(listener: () => void) {
  const shown = () => {
    if (document.visibilityState === "visible") listener();
  };
  window.addEventListener("focus", shown);
  document.addEventListener("visibilitychange", shown);
  return () => {
    window.removeEventListener("focus", shown);
    document.removeEventListener("visibilitychange", shown);
  };
}

function reviewsOf(session: PageSession): Reviews {
  const known = opened.get(session);
  if (known) return known;
  const reviews = openReviews(async (filters, signal) => {
    if (!session.snapshotRead) throw new Error("Unable to read reviews here.");
    return session.snapshotRead(filters, { signal });
  }, onReturn);
  opened.set(session, reviews);
  return reviews;
}

/** Those `refs` lead to, kept current while this is shown. */
export function useReviews(refs: readonly Ref[]): Found {
  const reviews = reviewsOf(usePage().session);
  const key = refs.map(({ key, url }) => url ?? key).join("\n");
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for the refs, which are new on every change of the task
  React.useEffect(
    () => reviews.watch(refs.flatMap((ref) => reviewIn(ref) ?? [])),
    [reviews, key],
  );
  return React.useSyncExternalStore(reviews.subscribe, reviews.snapshot);
}
