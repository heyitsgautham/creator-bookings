import type { Metadata } from "next";
import { Suspense } from "react";
import { localDateOf } from "@/domain/zoned-time";
import { listBookedCalls } from "@/server/availability/booked-calls";
import { getPriceTable } from "@/server/availability/pricing-store";
import { getAvailabilityState } from "@/server/availability/store";
import { getCreatorSummary } from "@/server/creator-summary";
import { requireCreator } from "@/server/session";
import { AvailabilityScreen } from "./_editor/availability-screen";
import { AvailabilitySkeleton } from "./_editor/availability-skeleton";

export const metadata: Metadata = { title: "Availability & pricing" };

/** Availability & pricing, tabbed as C41 and C42 draw it: ?tab=availability or ?tab=pricing. */
export default function AvailabilityPage() {
  return (
    <Suspense fallback={<AvailabilitySkeleton />}>
      <LoadedAvailability />
    </Suspense>
  );
}

async function LoadedAvailability() {
  const creatorId = await requireCreator();
  const now = new Date();
  const [state, prices, bookedCalls, creator] = await Promise.all([
    getAvailabilityState({ creatorId, now }),
    getPriceTable(creatorId),
    listBookedCalls({ creatorId, now }),
    getCreatorSummary(creatorId),
  ]);
  const saved = state.kind === "saved" ? state.availability : state.starter;
  return (
    <AvailabilityScreen
      saved={saved}
      firstSetup={state.kind === "never-set"}
      prices={prices}
      bookedCalls={bookedCalls}
      bookingUrl={creator.bookingPageUrl}
      today={localDateOf(now, saved.timeZone)}
    />
  );
}
