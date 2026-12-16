import { formatTimeRange, makeRange, MINUTES_PER_DAY, SLOT_MINUTES, toMinute, type Minute, type TimeRange } from "./time";

/*
 * The rules for one day's blocks of hours. Blocks on a day may neither overlap nor touch: C25 greys 6:00 PM as
 * "In use" beside a block ending at 6:00 PM, so a block that would butt against another is extended instead.
 */

export type RangeProblem = { kind: "end-not-after-start" } | { kind: "overlaps"; other: TimeRange };

/** True when the minute falls inside another block or on its edge, so the time dropdown greys it. */
export function optionInUse(input: { others: readonly TimeRange[]; minute: Minute }): boolean {
  return input.others.some((other) => other.start <= input.minute && input.minute <= other.end);
}

/** Checks a new or edited block against the day's other blocks. */
export function checkRange(input: { others: readonly TimeRange[]; start: Minute; end: Minute }):
  | { ok: true; range: TimeRange }
  | { ok: false; problem: RangeProblem } {
  const made = makeRange({ start: input.start, end: input.end });
  if (!made.ok) return { ok: false, problem: { kind: "end-not-after-start" } };
  const other = input.others.find((candidate) => input.start <= candidate.end && candidate.start <= input.end);
  if (other) return { ok: false, problem: { kind: "overlaps", other } };
  return { ok: true, range: made.range };
}

const DEFAULT_DAY = { start: 10 * 60, end: 18 * 60 };
const GAP_AFTER_LAST = 60;
const SUGGESTED_LENGTH = 120;

/** The longest free block from start, up to the suggested two hours, or null when 30 minutes aren't free. */
function freeBlockFrom(others: readonly TimeRange[], start: number): TimeRange | null {
  if (start + SLOT_MINUTES > MINUTES_PER_DAY || optionInUse({ others, minute: toMinute(start) })) return null;
  let end = start;
  const limit = Math.min(start + SUGGESTED_LENGTH, MINUTES_PER_DAY);
  while (end + SLOT_MINUTES <= limit && !optionInUse({ others, minute: toMinute(end + SLOT_MINUTES) })) {
    end += SLOT_MINUTES;
  }
  if (end === start) return null;
  const made = makeRange({ start: toMinute(start), end: toMinute(end) });
  return made.ok ? made.range : null;
}

/**
 * What "+" fills in: an hour after the day's last block, two hours long (C25 offers 7:00 to 9:00 PM after a
 * block ending at 6:00 PM). An empty day gets 10:00 AM to 6:00 PM. Falls back to the first free gap, or null.
 */
export function suggestRange(ranges: readonly TimeRange[]): TimeRange | null {
  const last = ranges.at(-1);
  if (!last) {
    const made = makeRange({ start: toMinute(DEFAULT_DAY.start), end: toMinute(DEFAULT_DAY.end) });
    return made.ok ? made.range : null;
  }
  const preferred = freeBlockFrom(ranges, last.end + GAP_AFTER_LAST);
  if (preferred) return preferred;
  for (let start = 0; start < MINUTES_PER_DAY; start += SLOT_MINUTES) {
    const block = freeBlockFrom(ranges, start);
    if (block) return block;
  }
  return null;
}

function sameRange(a: TimeRange, b: TimeRange): boolean {
  return a.start === b.start && a.end === b.end;
}

/** The day's blocks with one more, kept in start order. */
export function insertRange(ranges: readonly TimeRange[], range: TimeRange): TimeRange[] {
  return [...ranges, range].sort((a, b) => a.start - b.start);
}

export function withoutRange(ranges: readonly TimeRange[], range: TimeRange): TimeRange[] {
  return ranges.filter((candidate) => !sameRange(candidate, range));
}

/** A message for the inline editor, in the product's words. */
export function rangeProblemMessage(problem: RangeProblem): string {
  switch (problem.kind) {
    case "end-not-after-start":
      return "End time must be after the start.";
    case "overlaps":
      return `That runs into your ${formatTimeRange(problem.other)} hours.`;
    default: {
      const exhaustive: never = problem;
      return exhaustive;
    }
  }
}
