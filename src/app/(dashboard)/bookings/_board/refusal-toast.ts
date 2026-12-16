import { slotTakenLabel } from "@/domain/call-labels";
import type { Refusal, SlotTaken } from "@/server/bookings/respond";
import type { ToastInput } from "@/ui/toast";
import type { InvalidInput } from "../actions";

/** Why the server would not take an answer to a request, as the toast that tells the creator. */
export function refusalToast(refusal: Refusal | SlotTaken | InvalidInput, now: Date, timeZone: string): ToastInput {
  switch (refusal.reason) {
    case "expired":
      return { tone: "neutral", message: "That request has expired" };
    case "not-found":
      return { tone: "neutral", message: "That request was already answered" };
    case "slot-taken":
      return { tone: "neutral", message: "That time is already booked", detail: slotTakenLabel(refusal, now, timeZone) };
    case "invalid":
      return { tone: "neutral", message: "Couldn’t answer that request", detail: "Reload the page and try again." };
    default: {
      const _exhaustive: never = refusal;
      return _exhaustive;
    }
  }
}
