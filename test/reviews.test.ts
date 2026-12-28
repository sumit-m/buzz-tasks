import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { RelayEvent } from "../src/record.ts";
import { mergedOf, openReviews, reviewIn } from "../src/reviews.ts";

const key = (letter: string) => letter.repeat(64);
const OWNER = key("a");
const AUTHOR = key("b");
const linkTo = (id: string) => ({
  key: `url:buzz://pr?id=${id}&owner=${OWNER}&d=shop`,
});
const placeOf = (id: string) => {
  const place = reviewIn(linkTo(id));
  if (!place) throw new Error("no review link");
  return place;
};

let at = 0;
const event = (
  kind: number,
  pubkey: string,
  tags: string[][],
  id = "",
): RelayEvent => ({ id, kind, pubkey, tags, content: "", created_at: ++at });
const repository = event(30617, OWNER, [
  ["d", "shop"],
  ["maintainers", key("c")],
]);
const review = (id: string, title: string) =>
  event(
    1618,
    AUTHOR,
    [
      ["a", `30617:${OWNER}:shop`],
      ["subject", title],
    ],
    id,
  );
const status = (kind: number, id: string, by = OWNER) =>
  event(kind, by, [["e", id, "", "root"]]);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test("a card counts the merged reviews of its task, without the closed ones", async () => {
  const [one, two, closed, faked, gone] = ["1", "2", "3", "4", "5"].map(
    key,
  ) as [string, string, string, string, string];
  const events = [
    repository,
    review(one, "Round prices once"),
    status(1631, one, key("c")),
    review(two, "Show the tax"),
    review(closed, "Drop the tax"),
    status(1632, closed, AUTHOR),
    review(faked, "Not merged at all"),
    status(1631, faked, key("d")),
  ];
  const reviews = openReviews(
    async () => events,
    () => () => {},
  );
  reviews.watch([one, two, closed, faked, gone].map(placeOf));
  await vi.advanceTimersByTimeAsync(50);
  const found = reviews.snapshot();
  expect(found.get(one)).toEqual({
    title: "Round prices once",
    state: "merged",
  });
  expect(found.get(faked)?.state).toBe("open");
  expect(found.has(gone) && found.get(gone)).toBeUndefined();

  const counted = (...ids: string[]) => mergedOf(ids.map(linkTo), found);
  expect(counted(one, closed)).toEqual({ merged: 1, all: 1 });
  expect(counted(one, two)).toEqual({ merged: 1, all: 2 });
  expect(counted(one, gone)).toEqual({ merged: 1, all: 2 });
  expect(counted(two)).toBeUndefined();
});

test("a merge shows on coming back to the app, and after a while without", async () => {
  const id = key("1");
  const events = [repository, review(id, "Round prices once")];
  const read = vi.fn(async () => [...events]);
  let comeBack = () => {};
  const reviews = openReviews(read, (listener) => {
    comeBack = listener;
    return () => {};
  });
  const stops = [reviews.watch([placeOf(id)]), reviews.watch([placeOf(id)])];
  await vi.advanceTimersByTimeAsync(20_000);
  expect(read).toHaveBeenCalledTimes(1);
  expect(reviews.snapshot().get(id)?.state).toBe("open");

  events.push(status(1631, id));
  comeBack();
  await vi.advanceTimersByTimeAsync(50);
  expect(reviews.snapshot().get(id)?.state).toBe("merged");

  events.push(status(1630, id));
  await vi.advanceTimersByTimeAsync(5 * 60_000);
  expect(reviews.snapshot().get(id)?.state).toBe("open");

  for (const stop of stops) stop();
  read.mockClear();
  await vi.advanceTimersByTimeAsync(20 * 60_000);
  expect(read).not.toHaveBeenCalled();
});

test("a failed read keeps what was known, and is tried again", async () => {
  const id = key("1");
  let fails = true;
  const reviews = openReviews(
    async () => {
      if (fails) throw new Error("rate-limited");
      return [repository, review(id, "Round prices once")];
    },
    () => () => {},
  );
  reviews.watch([placeOf(id)]);
  await vi.advanceTimersByTimeAsync(50);
  expect(reviews.snapshot().get(id)).toBeUndefined();
  fails = false;
  await vi.advanceTimersByTimeAsync(11_000);
  expect(reviews.snapshot().get(id)?.title).toBe("Round prices once");
});
