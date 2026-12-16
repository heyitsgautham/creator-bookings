import type { UnavailableSpan } from "./unavailable-span";
import type { WeeklyHours } from "./weekly-hours";

export type BookingRules = { breakMinutes: number; noticeHours: number; bookAheadDays: number };

/** Every seeded creator starts in India, as the Figma's "Asia/Kolkata (IST)" picker shows. */
export const DEFAULT_TIME_ZONE = "Asia/Kolkata";

/** The "Reset to recommended" values from C5. */
export const RECOMMENDED_RULES: BookingRules = { breakMinutes: 15, noticeHours: 24, bookAheadDays: 30 };

export type Availability = {
  timeZone: string;
  weekly: WeeklyHours;
  unavailable: UnavailableSpan[];
  rules: BookingRules;
};
