import { describe, expect, it } from "vitest";
import { RECOMMENDED_RULES, type Availability } from "./availability";
import {
  changeSummary,
  checkOpenBlock,
  editAvailability,
  isDirty,
  openEditor,
  valueToSave,
  type AvailabilityEditor,
} from "./availability-editor";
import { makeRange, toMinute, type TimeRange } from "./time";
import { makeSpan, type UnavailableSpan } from "./unavailable-span";
import { toIsoDate } from "./zoned-time";

const range = (start: number, end: number): TimeRange => {
  const result = makeRange({ start: toMinute(start), end: toMinute(end) });
  if (!result.ok) throw new Error(result.reason);
  return result.range;
};

const span = (from: string, to: string, note = ""): UnavailableSpan => {
  const result = makeSpan({ from: toIsoDate(from), to: toIsoDate(to), note });
  if (!result.ok) throw new Error(result.reason);
  return result.span;
};

const travelling = span("2026-10-15", "2026-10-18", "Travelling");

const saved: Availability = {
  timeZone: "Asia/Kolkata",
  weekly: {
    mon: { enabled: true, ranges: [range(600, 780), range(900, 1080)] },
    tue: { enabled: true, ranges: [range(600, 780), range(840, 1080)] },
    wed: { enabled: true, ranges: [range(600, 1080)] },
    thu: { enabled: true, ranges: [range(660, 780), range(840, 1080)] },
    fri: { enabled: true, ranges: [range(600, 960)] },
    sat: { enabled: true, ranges: [range(660, 840)] },
    sun: { enabled: false },
  },
  unavailable: [travelling],
  rules: RECOMMENDED_RULES,
};

const start = (): AvailabilityEditor => openEditor(saved);

describe("openEditor", () => {
  it("starts clean", () => {
    expect(isDirty(start())).toBe(false);
  });
});

describe("days", () => {
  it("switches a day off and back on with the hours it had", () => {
    const off = editAvailability(start(), { type: "toggle-day", day: "mon" });
    expect(off.draft.weekly.mon).toEqual({ enabled: false });
    expect(isDirty(off)).toBe(true);
    const on = editAvailability(off, { type: "toggle-day", day: "mon" });
    expect(on.draft.weekly.mon).toEqual(saved.weekly.mon);
    expect(isDirty(on)).toBe(false);
  });

  it("gives a day that was never on 10:00 AM to 6:00 PM", () => {
    const on = editAvailability(start(), { type: "toggle-day", day: "sun" });
    expect(on.draft.weekly.sun).toEqual({ enabled: true, ranges: [range(600, 1080)] });
  });
});

describe("blocks", () => {
  const open = (day: "wed" | "sun" | "mon", block: TimeRange | null) => editAvailability(start(), { type: "open-block", day, block });

  it("opens a new block an hour after the last, as C25 offers 7:00 to 9:00 PM on Monday", () => {
    expect(open("mon", null).openBlock).toEqual({ day: "mon", replacing: null, start: 1140, end: 1260 });
  });

  it("counts an open block as a change, as C25 enables Save", () => {
    expect(isDirty(open("mon", null))).toBe(true);
  });

  it("keeps a new block in order and closes the editor", () => {
    const next = editAvailability(open("wed", null), { type: "commit-block" });
    expect(next.openBlock).toBeNull();
    expect(next.draft.weekly.wed).toEqual({ enabled: true, ranges: [range(600, 1080), range(1140, 1260)] });
  });

  it("refuses a block that runs into another and leaves the editor open", () => {
    const moved = editAvailability(open("wed", null), { type: "set-block-start", start: toMinute(1000) });
    const next = editAvailability(moved, { type: "commit-block" });
    expect(next.openBlock).not.toBeNull();
    expect(next.draft.weekly.wed).toEqual(saved.weekly.wed);
    expect(checkOpenBlock(next)).toEqual({ ok: false, problem: { kind: "overlaps", other: range(600, 1080) } });
  });

  it("refuses an end before its start", () => {
    const backwards = editAvailability(open("wed", null), { type: "set-block-end", end: toMinute(1110) });
    expect(checkOpenBlock(backwards)).toEqual({ ok: false, problem: { kind: "end-not-after-start" } });
  });

  it("changes an existing block in place, checking it only against the day's other blocks", () => {
    const opened = open("wed", range(600, 1080));
    const shorter = editAvailability(opened, { type: "set-block-end", end: toMinute(840) });
    expect(editAvailability(shorter, { type: "commit-block" }).draft.weekly.wed).toEqual({ enabled: true, ranges: [range(600, 840)] });
  });

  it("cancels without changing the day", () => {
    const next = editAvailability(open("mon", null), { type: "cancel-block" });
    expect(isDirty(next)).toBe(false);
  });

  it("switches the day off when its last block is removed", () => {
    const next = editAvailability(start(), { type: "remove-range", day: "fri", range: range(600, 960) });
    expect(next.draft.weekly.fri).toEqual({ enabled: false });
  });

  it("copies hours to the chosen days and closes a block open on one of them", () => {
    const next = editAvailability(open("wed", null), { type: "copy-hours", from: "mon", to: ["wed", "sun"] });
    expect(next.draft.weekly.wed).toEqual(saved.weekly.mon);
    expect(next.draft.weekly.sun).toEqual(saved.weekly.mon);
    expect(next.openBlock).toBeNull();
  });
});

describe("valueToSave", () => {
  it("keeps the open block in what is saved", () => {
    const result = valueToSave(editAvailability(start(), { type: "open-block", day: "mon", block: null }));
    expect(result.ok && result.availability.weekly.mon).toEqual({
      enabled: true,
      ranges: [range(600, 780), range(900, 1080), range(1140, 1260)],
    });
  });

  it("refuses while the open block doesn't fit", () => {
    const opened = editAvailability(start(), { type: "open-block", day: "mon", block: null });
    const bad = editAvailability(opened, { type: "set-block-start", start: toMinute(1000) });
    expect(valueToSave(bad).ok).toBe(false);
  });
});

describe("unavailable days", () => {
  it("adds a span in date order and removes it again", () => {
    const early = span("2026-10-05", "2026-10-06");
    const added = editAvailability(start(), { type: "add-span", span: early });
    expect(added.draft.unavailable).toEqual([early, travelling]);
    const removed = editAvailability(added, { type: "remove-span", span: early });
    expect(isDirty(removed)).toBe(false);
  });

  it("ignores a span that overlaps one already set", () => {
    const next = editAvailability(start(), { type: "add-span", span: span("2026-10-18", "2026-10-20") });
    expect(next.draft.unavailable).toEqual(saved.unavailable);
  });
});

describe("rules", () => {
  it("changes one rule and resets all of them", () => {
    const changed = editAvailability(start(), { type: "set-rule", rule: "noticeHours", value: 12 });
    expect(changed.draft.rules.noticeHours).toBe(12);
    expect(editAvailability(changed, { type: "reset-rules" }).draft.rules).toEqual(RECOMMENDED_RULES);
  });
});

describe("saving and discarding", () => {
  it("discard returns to the saved value", () => {
    const changed = editAvailability(start(), { type: "toggle-day", day: "sat" });
    expect(isDirty(editAvailability(changed, { type: "discard" }))).toBe(false);
  });

  it("saved makes the draft the new baseline", () => {
    const changed = editAvailability(start(), { type: "toggle-day", day: "sat" });
    const done = editAvailability(changed, { type: "saved", availability: changed.draft });
    expect(isDirty(done)).toBe(false);
    expect(done.saved.weekly.sat).toEqual({ enabled: false });
  });
});

describe("changeSummary", () => {
  it("names what changed, as C41 says weekly hours", () => {
    const hours = editAvailability(start(), { type: "toggle-day", day: "sat" });
    expect(changeSummary(hours)).toBe("your weekly hours");
    const both = editAvailability(hours, { type: "set-rule", rule: "breakMinutes", value: 30 });
    expect(changeSummary(both)).toBe("your weekly hours and booking rules");
    const three = editAvailability(both, { type: "remove-span", span: travelling });
    expect(changeSummary(three)).toBe("your weekly hours, unavailable days and booking rules");
  });
});
