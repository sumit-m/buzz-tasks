import { expect, test } from "vitest";
import {
  itemsIn,
  mergedNotes,
  onEnter,
  ticked,
  withNewItem,
  withoutEmptyItem,
} from "../src/checklist.ts";

const NOTES = `Before the release:

- [x] Write tests
  * [ ] On **Firefox**
1. [ ] Ask Mia
> - [X] Quoted

\`\`\`md
- [ ] An example
\`\`\`
- [ ]
- [link] Not one`;
const tick = (notes: string, text: string) => {
  const item = itemsIn(notes).find((one) => one.text === text);
  if (!item) throw new Error(`No ${text}`);
  return ticked(notes, item, !item.done);
};

test("items are found as the app draws them, none in code", () => {
  expect(itemsIn(NOTES).map(({ done, text }) => [text, done])).toEqual([
    ["Write tests", true],
    ["On **Firefox**", false],
    ["Ask Mia", false],
    ["Quoted", true],
  ]);
  expect(tick(NOTES, "Ask Mia")).toBe(
    NOTES.replace("[ ] Ask Mia", "[x] Ask Mia"),
  );
});

test("a tick and any other change to the notes both stay", () => {
  const mine = tick(NOTES, "Ask Mia");
  const reworded = `Soon!\n${NOTES}`.replace("Write tests", "Write all tests");
  const both = tick(reworded, "Ask Mia");
  expect(mergedNotes(NOTES, mine, reworded)).toBe(both);
  expect(mergedNotes(NOTES, reworded, mine)).toBe(both);
  expect(mergedNotes(NOTES, mine, tick(NOTES, "Quoted"))).toBe(
    tick(mine, "Quoted"),
  );
  expect(mergedNotes(NOTES, mine, "Never mind")).toBeUndefined();
  const twins = "- [ ] Call\n- [ ] Call";
  expect(
    mergedNotes(twins, "- [ ] Call\n- [x] Call", `- [ ] First\n${twins}`),
  ).toBe("- [ ] First\n- [ ] Call\n- [x] Call");
});

test("Enter starts the next item, and ends the list on an empty one", () => {
  const enter = (notes: string) => {
    const next = onEnter(notes, notes.length);
    return next && notes.slice(0, next.from) + next.text + notes.slice(next.to);
  };
  expect(enter("- [x] One")).toBe("- [x] One\n- [ ] ");
  expect(enter("  9. [ ] Nine")).toBe("  9. [ ] Nine\n  10. [ ] ");
  expect(enter("- [ ] One\n- [ ] ")).toBe("- [ ] One\n\n");
  expect(enter("- One")).toBeUndefined();
  expect(withNewItem("Text")).toBe("Text\n\n- [ ] ");
  expect(withNewItem("- [x] One\n")).toBe("- [x] One\n- [ ] ");
  expect(withoutEmptyItem("- [x] One\n- [ ] ")).toBe("- [x] One");
});
