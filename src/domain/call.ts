import type { CallId } from "./ids";
import type { Rupees } from "./money";

export const CALL_KINDS = ["video", "voice"] as const;
export type CallKind = (typeof CALL_KINDS)[number];

export const CALL_LENGTHS = [15, 30, 45, 60] as const;
export type CallLength = (typeof CALL_LENGTHS)[number];

export const DECLINE_REASONS = ["unavailable", "not-offered", "fully-booked", "other"] as const;
export type DeclineReason = (typeof DECLINE_REASONS)[number];

/** The possessive a fan goes by, as in "Priya gets her ₹1,500 back". */
export const FAN_PRONOUNS = ["her", "his", "their"] as const;
export type FanPronoun = (typeof FAN_PRONOUNS)[number];

export type FanHistory = "first-time" | { bookedBefore: number };

export type Fan = {
  name: string;
  handle: string;
  history: FanHistory;
  /** First booking or follow, shown as "Fan since Aug 2026". */
  since: Date;
  avatarUrl: string | null;
  pronoun: FanPronoun;
};

/** What every call carries, whatever happened to it. `note` is the fan's message with the request. */
type CallBase = {
  id: CallId;
  fan: Fan;
  kind: CallKind;
  minutes: CallLength;
  price: Rupees;
  startsAt: Date;
  note: string;
};

export type RequestedCall = CallBase & {
  status: "requested";
  requestedAt: Date;
  respondBy: Date;
  /** Requests from other fans for the same slot. */
  competingRequests: number;
};

export type UpcomingCall = CallBase & { status: "upcoming" };

export type DeclinedCall = CallBase & {
  status: "declined";
  reason: DeclineReason;
  /** The creator's message to the fan, at most DECLINE_NOTE_MAX characters. */
  declineNote: string;
  sendBookingLink: boolean;
  refundedAt: Date;
};

export type CancelledCall = CallBase & { status: "cancelled"; refundedAt: Date };

export type Call = RequestedCall | UpcomingCall | DeclinedCall | CancelledCall;

export type CallStatus = Call["status"];

export const DECLINE_NOTE_MAX = 300;

/** "Undo" on a decline is honoured this long after it. The decline toast stays up for the same window. */
export const UNDO_DECLINE_MS = 2 * 60_000;

/** Requests expire 48h after they arrive, or 2h before the call, whichever comes first. */
export const REQUEST_TTL_MS = 48 * 60 * 60_000;
export const REQUEST_CUTOFF_BEFORE_CALL_MS = 2 * 60 * 60_000;

export function respondByFor(request: { requestedAt: Date; startsAt: Date }): Date {
  return new Date(
    Math.min(
      request.requestedAt.getTime() + REQUEST_TTL_MS,
      request.startsAt.getTime() - REQUEST_CUTOFF_BEFORE_CALL_MS,
    ),
  );
}

export function callEndsAt(call: { startsAt: Date; minutes: number }): Date {
  return new Date(call.startsAt.getTime() + call.minutes * 60_000);
}
