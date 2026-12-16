import "server-only";
import type { Availability } from "@/domain/availability";
import { availabilitySchema, availabilityToJson } from "@/domain/availability-schema";
import type { availability } from "./db/schema";

type AvailabilityRow = Omit<typeof availability.$inferSelect, "creatorId" | "updatedAt">;

/** A stored row as a domain value. The JSON columns go through the one wire schema, so bad rows fail loudly. */
export function availabilityFromRow(row: AvailabilityRow): Availability {
  return availabilitySchema.parse({
    timeZone: row.timeZone,
    weekly: row.weekly,
    unavailable: row.unavailable,
    rules: { breakMinutes: row.breakMinutes, noticeHours: row.noticeHours, bookAheadDays: row.bookAheadDays },
  });
}

export function availabilityToRow(value: Availability): AvailabilityRow {
  const json = availabilityToJson(value);
  return {
    timeZone: json.timeZone,
    weekly: json.weekly,
    unavailable: json.unavailable,
    breakMinutes: json.rules.breakMinutes,
    noticeHours: json.rules.noticeHours,
    bookAheadDays: json.rules.bookAheadDays,
  };
}
