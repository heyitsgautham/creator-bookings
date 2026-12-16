import type { CancelledCall, DeclinedCall, Fan, RequestedCall, UpcomingCall } from "../call";
import { respondByFor } from "../call";
import { parseCallId, type CallId } from "../ids";
import { toRupees } from "../money";

/** Builders for call fixtures in unit tests. Every call starts from Priya's seeded request and overrides what matters. */

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

/** A readable fixture name, up to six letters, as the uuid a stored call carries: "kabir" ends in 006b61626972. */
export function callId(name: string): CallId {
  const hex = [...new TextEncoder().encode(name)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const id = parseCallId(`00000000-0000-4000-8000-${hex.padStart(12, "0")}`);
  if (id === null) throw new Error(`bad fixture id ${name}`);
  return id;
}

export const priya: Fan = {
  name: "Priya Sharma",
  handle: "priya.wellness",
  history: "first-time",
  since: new Date("2026-08-10T10:00:00Z"),
  avatarUrl: "/fans/priya.png",
  pronoun: "her",
};

const base = {
  fan: priya,
  kind: "video",
  minutes: 30,
  price: toRupees(1500),
  note: "Excited to chat",
} as const;

export function requested(input: { id: string; startsAt: Date; requestedAt: Date; competingRequests?: number }): RequestedCall {
  return {
    ...base,
    status: "requested",
    id: callId(input.id),
    startsAt: input.startsAt,
    requestedAt: input.requestedAt,
    respondBy: respondByFor(input),
    competingRequests: input.competingRequests ?? 0,
  };
}

export function upcoming(input: { id: string; startsAt: Date; minutes?: 15 | 30 | 45 | 60 }): UpcomingCall {
  return { ...base, status: "upcoming", id: callId(input.id), startsAt: input.startsAt, minutes: input.minutes ?? 30 };
}

export function declined(input: { id: string; startsAt: Date; refundedAt: Date }): DeclinedCall {
  return {
    ...base,
    status: "declined",
    id: callId(input.id),
    startsAt: input.startsAt,
    reason: "unavailable",
    declineNote: "",
    sendBookingLink: true,
    refundedAt: input.refundedAt,
  };
}

export function cancelled(input: { id: string; startsAt: Date; refundedAt: Date }): CancelledCall {
  return { ...base, status: "cancelled", id: callId(input.id), startsAt: input.startsAt, refundedAt: input.refundedAt };
}
