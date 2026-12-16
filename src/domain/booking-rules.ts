import { RECOMMENDED_RULES, type BookingRules } from "./availability";

export type BookingRule = keyof BookingRules;

export const BOOKING_RULES: readonly BookingRule[] = ["breakMinutes", "noticeHours", "bookAheadDays"];

/** The labels beside each select in the C5 booking rules card. */
export const RULE_LABELS: Record<BookingRule, string> = {
  breakMinutes: "Break between calls",
  noticeHours: "Notice before a booking",
  bookAheadDays: "Book up to",
};

const PRESETS: Record<BookingRule, readonly number[]> = {
  breakMinutes: [0, 5, 10, 15, 30, 45, 60],
  noticeHours: [1, 2, 4, 8, 12, 24, 48, 72],
  bookAheadDays: [7, 14, 30, 60, 90],
};

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

function ruleValueLabel(rule: BookingRule, value: number): string {
  switch (rule) {
    case "breakMinutes":
      return value === 0 ? "No break" : `${value} min`;
    case "noticeHours":
      return plural(value, "hour", "hours");
    case "bookAheadDays":
      return `${plural(value, "day", "days")} ahead`;
    default: {
      const exhaustive: never = rule;
      return exhaustive;
    }
  }
}

/** The presets for one rule, plus the current value when it is not a preset, in ascending order. */
export function ruleOptions(input: { rule: BookingRule; current: number }): { value: number; label: string }[] {
  const values = new Set([...PRESETS[input.rule], input.current]);
  return [...values].sort((a, b) => a - b).map((value) => ({ value, label: ruleValueLabel(input.rule, value) }));
}

export function isRecommended(rules: BookingRules): boolean {
  return BOOKING_RULES.every((rule) => rules[rule] === RECOMMENDED_RULES[rule]);
}
