import "server-only";
import { CALL_LENGTHS, respondByFor, type Call, type CallLength, type Fan } from "@/domain/call";
import { parseCallId, type CallId } from "@/domain/ids";
import { toRupees } from "@/domain/money";
import type { call } from "../db/schema";

export type CallRow = typeof call.$inferSelect;

/** A row the database broke its own rules on. The check constraints should make this unreachable. */
class CorruptCallRow extends Error {
  constructor(id: string, problem: string) {
    super(`Call ${id} is corrupt: ${problem}`);
  }
}

function toCallId(value: string): CallId {
  const id = parseCallId(value);
  if (id === null) throw new CorruptCallRow(value, "malformed id");
  return id;
}

function toCallLength(row: CallRow): CallLength {
  const length = CALL_LENGTHS.find((minutes) => minutes === row.minutes);
  if (length === undefined) throw new CorruptCallRow(row.id, `length ${row.minutes}`);
  return length;
}

function fanOf(row: CallRow): Fan {
  return {
    name: row.fanName,
    handle: row.fanHandle,
    history: row.fanBookedBefore === 0 ? "first-time" : { bookedBefore: row.fanBookedBefore },
    since: row.fanSince,
    avatarUrl: row.fanAvatarUrl,
    pronoun: row.fanPronoun,
  };
}

/** Turns a stored call into the domain Call its status says it is. */
export function callFromRow(row: CallRow): Call {
  const base = {
    id: toCallId(row.id),
    fan: fanOf(row),
    kind: row.kind,
    minutes: toCallLength(row),
    price: toRupees(row.priceRupees),
    startsAt: row.startsAt,
    note: row.note,
  };
  switch (row.status) {
    case "requested":
      return {
        ...base,
        status: "requested",
        requestedAt: row.requestedAt,
        respondBy: respondByFor(row),
        competingRequests: row.competingRequests,
      };
    case "upcoming":
      return { ...base, status: "upcoming" };
    case "declined": {
      const { declineReason, declineNote, sendBookingLink, refundedAt } = row;
      if (declineReason === null || declineNote === null || sendBookingLink === null || refundedAt === null) {
        throw new CorruptCallRow(row.id, "declined without its decline fields");
      }
      return { ...base, status: "declined", reason: declineReason, declineNote, sendBookingLink, refundedAt };
    }
    case "cancelled": {
      if (row.refundedAt === null) throw new CorruptCallRow(row.id, "cancelled without a refund");
      return { ...base, status: "cancelled", refundedAt: row.refundedAt };
    }
    default: {
      const _exhaustive: never = row.status;
      return _exhaustive;
    }
  }
}
