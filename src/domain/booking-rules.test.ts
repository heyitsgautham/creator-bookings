import { describe, expect, it } from "vitest";
import { RECOMMENDED_RULES } from "./availability";
import { isRecommended, ruleOptions } from "./booking-rules";

describe("ruleOptions", () => {
  it("labels each rule the way C5 draws its select", () => {
    const label = (rule: Parameters<typeof ruleOptions>[0]["rule"], value: number) =>
      ruleOptions({ rule, current: value }).find((option) => option.value === value)?.label;
    expect(label("breakMinutes", 15)).toBe("15 min");
    expect(label("breakMinutes", 0)).toBe("No break");
    expect(label("noticeHours", 24)).toBe("24 hours");
    expect(label("noticeHours", 1)).toBe("1 hour");
    expect(label("bookAheadDays", 30)).toBe("30 days ahead");
  });

  it("keeps a stored value that isn't one of the presets, in order", () => {
    const values = ruleOptions({ rule: "breakMinutes", current: 25 }).map((option) => option.value);
    expect(values).toContain(25);
    expect(values).toEqual([...values].sort((a, b) => a - b));
  });
});

describe("isRecommended", () => {
  it("is true for the C5 defaults only", () => {
    expect(isRecommended(RECOMMENDED_RULES)).toBe(true);
    expect(isRecommended({ ...RECOMMENDED_RULES, noticeHours: 12 })).toBe(false);
  });
});
