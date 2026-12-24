/** Positions in a lane as text that sorts, so moving a task saves that task
 * alone: there is always room for one more between any two. */
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
const digit = (position: string, at: number) =>
  Math.max(0, DIGITS.indexOf(position[at] ?? "0"));

/** A position after `before` and ahead of `after`; either may be missing. */
export function between(before = "", after = ""): string {
  if (!after || before >= after) return following(before);
  let shared = "";
  for (let at = 0; ; at++) {
    const low = digit(before, at);
    const high =
      at < after.length && after.startsWith(shared)
        ? digit(after, at)
        : DIGITS.length;
    if (high - low > 1) return shared + DIGITS[Math.floor((low + high) / 2)];
    shared += DIGITS[low];
  }
}

/** The next position after the last one, kept short as a lane grows. */
function following(last: string): string {
  if (!last) return "i";
  const next = DIGITS[digit(last, last.length - 1) + 1];
  return next ? last.slice(0, -1) + next : `${last}1`;
}
