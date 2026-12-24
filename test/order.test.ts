import { expect, test } from "vitest";
import { between } from "../src/order.ts";

test("there is always room before, after and between, and lanes stay short to write", () => {
  const lane = [between()];
  for (let count = 0; count < 300; count++) lane.push(between(lane.at(-1)));
  expect(lane.at(-1)?.length).toBeLessThan(15);
  for (let count = 0; count < 60; count++) {
    lane.unshift(between(undefined, lane[0]));
    const at = (count * 7) % (lane.length - 1);
    lane.splice(at + 1, 0, between(lane[at], lane[at + 1]));
  }
  expect(lane).toEqual([...lane].sort());
  expect(new Set(lane).size).toBe(lane.length);
});
