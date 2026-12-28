import { expect, test } from "vitest";
import { cardFor, type Renderer } from "../src/linkCards.ts";

const renderer = (
  pluginId: string,
  more: Partial<Renderer> = {},
): Renderer => ({
  key: pluginId,
  pluginId,
  revision: "1",
  matches: () => true,
  component: () => null,
  ...more,
});
const PAGE = "buzz://plugin?id=files&page=files&route.folder=menus";
const REVIEW = "buzz://pr?id=1&owner=2&d=shop";

test("a Buzz link gets the card it has in chats", () => {
  const files = renderer("files", { order: 5 });
  const other = renderer("other");
  expect(cardFor(REVIEW, [files, other])).toBe(other);
  expect(cardFor(PAGE, [files, other])).toBe(files);
  expect(cardFor(PAGE, [other])).toBeUndefined();
  expect(cardFor("https://example.org", [other])).toBeUndefined();
});

test("a link keeps its address when no small card can be drawn", () => {
  const cards = (more: Partial<Renderer>) =>
    cardFor(REVIEW, [renderer("files", more)]);
  expect(cards({ matches: () => false })).toBeUndefined();
  expect(
    cards({
      matches: () => {
        throw new Error("broken");
      },
    }),
  ).toBeUndefined();
  expect(cards({ status: () => "needs-setup" })).toBeUndefined();
  expect(cards({ sizes: () => ({ large: { aspect: 1 } }) })).toBeUndefined();
  expect(
    cards({ sizes: () => ({ small: true, large: { aspect: 1 } }) }),
  ).toBeDefined();
});
