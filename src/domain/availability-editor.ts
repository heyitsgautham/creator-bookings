import { availabilityToJson } from "./availability-schema";
import { RECOMMENDED_RULES, type Availability } from "./availability";
import { spansOverlap } from "./availability-invariants";
import type { BookingRule } from "./booking-rules";
import { checkRange, insertRange, suggestRange, withoutRange, type RangeProblem } from "./day-ranges";
import type { Minute, TimeRange } from "./time";
import type { UnavailableSpan } from "./unavailable-span";
import { copyHours, WEEKDAYS, type DayHours, type Weekday, type WeeklyHours } from "./weekly-hours";
import { daysBetween } from "./zoned-time";

type DayRanges = [TimeRange, ...TimeRange[]];

/** The block open in the C25 inline editor: a new one (replacing null) or an existing one being changed. */
export type OpenBlock = { day: Weekday; replacing: TimeRange | null; start: Minute; end: Minute };

/**
 * The availability editor's state: the saved value, the draft the creator is changing, the block open in the
 * inline editor, and the hours each day had before it was switched off in this visit, so switching it back on
 * restores them. Dirty is derived by comparing draft with saved, never stored.
 */
export type AvailabilityEditor = {
  saved: Availability;
  draft: Availability;
  openBlock: OpenBlock | null;
  offHours: Partial<Record<Weekday, DayRanges>>;
};

export type EditorAction =
  | { type: "toggle-day"; day: Weekday }
  /** Opens the inline editor on an existing block, or on a new one when block is null. */
  | { type: "open-block"; day: Weekday; block: TimeRange | null }
  | { type: "set-block-start"; start: Minute }
  | { type: "set-block-end"; end: Minute }
  /** Keeps the open block when it fits the day, and leaves the editor open with its problem when it doesn't. */
  | { type: "commit-block" }
  | { type: "cancel-block" }
  | { type: "remove-range"; day: Weekday; range: TimeRange }
  | { type: "copy-hours"; from: Weekday; to: readonly Weekday[] }
  | { type: "add-span"; span: UnavailableSpan }
  | { type: "remove-span"; span: UnavailableSpan }
  | { type: "set-rule"; rule: BookingRule; value: number }
  | { type: "reset-rules" }
  | { type: "set-time-zone"; timeZone: string }
  | { type: "discard" }
  | { type: "saved"; availability: Availability };

export function openEditor(saved: Availability): AvailabilityEditor {
  return { saved, draft: saved, openBlock: null, offHours: {} };
}

function rangesOf(day: DayHours): TimeRange[] {
  return day.enabled ? day.ranges : [];
}

function dayFrom(ranges: readonly TimeRange[]): DayHours {
  const [first, ...rest] = ranges;
  return first ? { enabled: true, ranges: [first, ...rest] } : { enabled: false };
}

function withDay(state: AvailabilityEditor, day: Weekday, hours: DayHours): AvailabilityEditor {
  const weekly: WeeklyHours = { ...state.draft.weekly, [day]: hours };
  return { ...state, draft: { ...state.draft, weekly } };
}

function toggleDay(state: AvailabilityEditor, day: Weekday): AvailabilityEditor {
  const current = state.draft.weekly[day];
  if (current.enabled) {
    return { ...withDay(state, day, { enabled: false }), offHours: { ...state.offHours, [day]: current.ranges } };
  }
  const remembered = state.offHours[day];
  const fallback = suggestRange([]);
  const ranges = remembered ?? (fallback ? [fallback] : []);
  return withDay(state, day, dayFrom(ranges));
}

function openBlock(state: AvailabilityEditor, day: Weekday, block: TimeRange | null): AvailabilityEditor {
  if (block) return { ...state, openBlock: { day, replacing: block, start: block.start, end: block.end } };
  const suggested = suggestRange(rangesOf(state.draft.weekly[day]));
  if (!suggested) return state;
  return { ...state, openBlock: { day, replacing: null, start: suggested.start, end: suggested.end } };
}

/** Whether the open block fits its day: it must end after it starts and stay clear of the day's other blocks. */
export function checkOpenBlock(state: AvailabilityEditor):
  | { ok: true; weekly: WeeklyHours }
  | { ok: false; problem: RangeProblem }
  | null {
  const block = state.openBlock;
  if (!block) return null;
  const current = rangesOf(state.draft.weekly[block.day]);
  const others = block.replacing ? withoutRange(current, block.replacing) : current;
  const checked = checkRange({ others, start: block.start, end: block.end });
  if (!checked.ok) return checked;
  return { ok: true, weekly: { ...state.draft.weekly, [block.day]: dayFrom(insertRange(others, checked.range)) } };
}

function commitBlock(state: AvailabilityEditor): AvailabilityEditor {
  const checked = checkOpenBlock(state);
  if (!checked?.ok) return state;
  return { ...state, openBlock: null, draft: { ...state.draft, weekly: checked.weekly } };
}

/** Closes the open block when an edit to its day makes it stale. */
function closeBlockOn(state: AvailabilityEditor, days: readonly Weekday[]): AvailabilityEditor {
  return state.openBlock && days.includes(state.openBlock.day) ? { ...state, openBlock: null } : state;
}

function addSpan(state: AvailabilityEditor, span: UnavailableSpan): AvailabilityEditor {
  if (state.draft.unavailable.some((existing) => spansOverlap(existing, span))) return state;
  const unavailable = [...state.draft.unavailable, span].sort((a, b) => daysBetween(b.from, a.from));
  return { ...state, draft: { ...state.draft, unavailable } };
}

function removeSpan(state: AvailabilityEditor, span: UnavailableSpan): AvailabilityEditor {
  const unavailable = state.draft.unavailable.filter((existing) => existing.from !== span.from || existing.to !== span.to);
  return { ...state, draft: { ...state.draft, unavailable } };
}

/** The editor's reducer. Edits that would break a rule (overlapping blocks or days off) leave the state alone. */
export function editAvailability(state: AvailabilityEditor, action: EditorAction): AvailabilityEditor {
  switch (action.type) {
    case "toggle-day":
      return toggleDay(closeBlockOn(state, [action.day]), action.day);
    case "open-block":
      return openBlock(state, action.day, action.block);
    case "set-block-start":
      return state.openBlock ? { ...state, openBlock: { ...state.openBlock, start: action.start } } : state;
    case "set-block-end":
      return state.openBlock ? { ...state, openBlock: { ...state.openBlock, end: action.end } } : state;
    case "commit-block":
      return commitBlock(state);
    case "cancel-block":
      return { ...state, openBlock: null };
    case "remove-range": {
      const remaining = withoutRange(rangesOf(state.draft.weekly[action.day]), action.range);
      return withDay(closeBlockOn(state, [action.day]), action.day, dayFrom(remaining));
    }
    case "copy-hours": {
      const weekly = copyHours({ weekly: state.draft.weekly, ...action });
      return { ...closeBlockOn(state, action.to), draft: { ...state.draft, weekly } };
    }
    case "add-span":
      return addSpan(state, action.span);
    case "remove-span":
      return removeSpan(state, action.span);
    case "set-rule":
      return { ...state, draft: { ...state.draft, rules: { ...state.draft.rules, [action.rule]: action.value } } };
    case "reset-rules":
      return { ...state, draft: { ...state.draft, rules: RECOMMENDED_RULES } };
    case "set-time-zone":
      return { ...state, draft: { ...state.draft, timeZone: action.timeZone } };
    case "discard":
      return openEditor(state.saved);
    case "saved":
      return openEditor(action.availability);
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}

/** Whether two values store the same thing, compared through the one wire shape. */
function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** True when the draft differs from what's saved, or a block is open in the inline editor. */
export function isDirty(state: AvailabilityEditor): boolean {
  return state.openBlock !== null || !sameJson(availabilityToJson(state.saved), availabilityToJson(state.draft));
}

/** What "Save" writes: the draft with the open block kept, or the reason the open block can't be kept. */
export function valueToSave(state: AvailabilityEditor): { ok: true; availability: Availability } | { ok: false; problem: RangeProblem } {
  const checked = checkOpenBlock(state);
  if (checked === null) return { ok: true, availability: state.draft };
  if (!checked.ok) return checked;
  return { ok: true, availability: { ...state.draft, weekly: checked.weekly } };
}

/** What the creator changed, for the unsaved-changes modals: "your weekly hours and booking rules". */
export function changeSummary(state: AvailabilityEditor): string {
  const saved = availabilityToJson(state.saved);
  const draft = availabilityToJson(state.draft);
  const parts = [
    (state.openBlock !== null || !WEEKDAYS.every((day) => sameJson(saved.weekly[day], draft.weekly[day]))) && "weekly hours",
    !sameJson(saved.unavailable, draft.unavailable) && "unavailable days",
    !sameJson(saved.rules, draft.rules) && "booking rules",
    saved.timeZone !== draft.timeZone && "time zone",
  ].filter((part) => part !== false);
  const last = parts.at(-1);
  if (last === undefined) return "nothing";
  const list = parts.length === 1 ? last : `${parts.slice(0, -1).join(", ")} and ${last}`;
  return `your ${list}`;
}
