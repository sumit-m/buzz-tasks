/** Checklists in a task's notes, whose items are Markdown: `- [ ] Write tests`. */

export type Item = Readonly<{
  /** Its Markdown, after the box. */
  text: string;
  done: boolean;
  /** Where the box's mark is in the notes. */
  at: number;
}>;

const BOX = /^[\s>]*(?:[-*+]|\d{1,9}[.)])\s+\[([ xX])\]\s+(?=\S)/;
const FENCE = /^[\s>]*(?:[-*+]\s+)?(`{3,}|~{3,})(.*)/;

/** In their order. Those in a block of code are no items. */
export function itemsIn(notes: string): Item[] {
  const items: Item[] = [];
  let code = "";
  let start = 0;
  for (const line of notes.split("\n")) {
    const [, fence = "", after = ""] = FENCE.exec(line) ?? [];
    const box = BOX.exec(line);
    if (code) {
      if (fence.startsWith(code) && !after.trim()) code = "";
    } else if (fence && !after.includes("`")) code = fence;
    else if (box)
      items.push({
        text: line.slice(box[0].length).trim(),
        done: box[1] !== " ",
        at: start + box[0].indexOf("[") + 1,
      });
    start += line.length + 1;
  }
  return items;
}

/** `notes` without that item and what is indented below it, which comes as
 * text of its own. */
export function withoutItem(
  notes: string,
  { at }: Item,
): Readonly<{ notes: string; below: string }> {
  const lines = notes.split("\n");
  const row = notes.slice(0, at).split("\n").length - 1;
  const depth = (line = "") => line.length - line.trimStart().length;
  let end = row + 1;
  for (let next = end; next < lines.length; next++) {
    if (!lines[next]?.trim()) continue;
    if (depth(lines[next]) <= depth(lines[row])) break;
    end = next + 1;
  }
  const below = lines.slice(row + 1, end);
  const edge = Math.min(...below.filter((line) => line.trim()).map(depth));
  return {
    notes: lines.toSpliced(row, end - row).join("\n"),
    below: below.map((line) => line.slice(edge)).join("\n"),
  };
}

/** An item's words without their Markdown, to be a title. */
export const wordsOf = (text: string) =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\*\*|__|~~|`/g, "")
    .trim();

export const ticked = (notes: string, { at }: Item, done: boolean) =>
  notes.slice(0, at) + (done ? "x" : " ") + notes.slice(at + 1);

/** As a list to go through from the start. */
export const unticked = (notes: string) =>
  itemsIn(notes).reduce((text, item) => ticked(text, item, false), notes);

type Tick = Readonly<{
  text: string;
  /** Which it is of the items with the same text. */
  nth: number;
  done: boolean;
}>;

/** The items ticked and unticked from `before` to `after`; undefined when
 * more than that changed. */
export function ticksBetween(
  before: string,
  after: string,
): Tick[] | undefined {
  const [was, now] = [itemsIn(before), itemsIn(after)];
  if (unticked(before) !== unticked(after)) return undefined;
  return now.flatMap(({ done, text }, index) =>
    done === was[index]?.done
      ? []
      : [
          {
            text,
            nth: now.slice(0, index).filter((one) => one.text === text).length,
            done,
          },
        ],
  );
}

function withTicks(notes: string, ticks: readonly Tick[]): string | undefined {
  let next = notes;
  for (const { done, nth, text } of ticks) {
    const alike = itemsIn(next).filter((item) => item.text === text);
    const item = alike[nth] ?? alike.at(-1);
    if (!item) return undefined;
    next = ticked(next, item, done);
  }
  return next;
}

/** Two changes to the same notes as one, when at least one of them only ticked
 * items that the other still has. */
export function mergedNotes(
  base: string,
  mine: string,
  theirs: string,
): string | undefined {
  const [my, their] = [ticksBetween(base, mine), ticksBetween(base, theirs)];
  return (my && withTicks(theirs, my)) ?? (their && withTicks(mine, their));
}

const LIST_LINE = /^([\s>]*)([-*+]|\d{1,9}[.)])\s+(\[[ xX]\](?:\s+|$))?/;
const EMPTY_ITEM = /(?:^|\n)[\s>]*(?:[-*+]|\d{1,9}[.)])\s+\[ \]\s*$/;

/** An empty item for the line under `line`, in the list that is in. */
function itemUnder(line: string): string | undefined {
  const [, indent, marker] = LIST_LINE.exec(line) ?? [];
  return marker === undefined
    ? undefined
    : `\n${indent}${marker.replace(/\d+/, (number) => `${Number(number) + 1}`)} [ ] `;
}

/** `notes` with an empty item at the end, to type in. */
export function withNewItem(notes: string): string {
  const text = notes.trimEnd();
  if (!text) return "- [ ] ";
  const last = text.slice(text.lastIndexOf("\n") + 1);
  return text + (itemUnder(last) ?? "\n\n- [ ] ");
}
export const withoutEmptyItem = (notes: string) =>
  notes.replace(EMPTY_ITEM, "");

/** What Enter puts in place of `from` to `to` when it's pressed in an item: the
 * next item, or an empty line when that one is empty, as text right under a
 * list belongs to its last item. */
export function onEnter(
  notes: string,
  caret: number,
): Readonly<{ from: number; to: number; text: string }> | undefined {
  const start = caret && notes.lastIndexOf("\n", caret - 1) + 1;
  const [line = ""] = notes.slice(start).split("\n", 1);
  const [head, , , box] = LIST_LINE.exec(line) ?? [];
  if (!head || !box || caret < start + head.length) return undefined;
  return line.slice(head.length).trim()
    ? { from: caret, to: caret, text: itemUnder(line) ?? "" }
    : { from: start, to: start + line.length, text: start ? "\n" : "" };
}
