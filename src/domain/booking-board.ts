import { callEndsAt, type CancelledCall, type Call, type DeclinedCall, type RequestedCall, type UpcomingCall } from "./call";
import { toRupees, type Rupees } from "./money";

/*
 * How the Bookings page sorts a creator's calls at a given moment. The server sorts once for the first paint and
 * the page sorts again on every clock tick, so a request that expires or a call that ends leaves its list live.
 */

/** "NEEDS YOUR RESPONSE": requests still open, the one that expires soonest first. */
export function openRequests(calls: readonly Call[], now: Date): RequestedCall[] {
  return calls
    .filter((call): call is RequestedCall => call.status === "requested" && call.respondBy.getTime() > now.getTime())
    .sort((a, b) => a.respondBy.getTime() - b.respondBy.getTime());
}

/** "UPCOMING": booked calls that have not ended, in start order. The first one is the next call. */
export function activeUpcoming(calls: readonly Call[], now: Date): UpcomingCall[] {
  return calls
    .filter((call): call is UpcomingCall => call.status === "upcoming" && callEndsAt(call).getTime() > now.getTime())
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
}

export type PastCall =
  | { outcome: "completed"; call: UpcomingCall }
  | { outcome: "expired"; call: RequestedCall }
  | { outcome: "declined"; call: DeclinedCall }
  | { outcome: "cancelled"; call: CancelledCall };

function pastEntry(call: Call, now: Date): PastCall | null {
  switch (call.status) {
    case "upcoming":
      return callEndsAt(call).getTime() <= now.getTime() ? { outcome: "completed", call } : null;
    case "requested":
      return call.respondBy.getTime() <= now.getTime() ? { outcome: "expired", call } : null;
    case "declined":
      return { outcome: "declined", call };
    case "cancelled":
      return { outcome: "cancelled", call };
    default: {
      const _exhaustive: never = call;
      return _exhaustive;
    }
  }
}

/** "Past calls": everything that no longer needs the creator, by its call time, newest first. */
export function pastCalls(calls: readonly Call[], now: Date): PastCall[] {
  return calls
    .map((call) => pastEntry(call, now))
    .filter((entry): entry is PastCall => entry !== null)
    .sort((a, b) => b.call.startsAt.getTime() - a.call.startsAt.getTime());
}

/** What goes back to fans when these calls are cancelled. */
export function refundTotal(calls: readonly { price: Rupees }[]): Rupees {
  return toRupees(calls.reduce((sum, call) => sum + call.price, 0));
}
