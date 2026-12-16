import type { Metadata } from "next";
import { Suspense } from "react";
import { getCreatorSummary } from "@/server/creator-summary";
import { getBookingsSetup, listCalls } from "@/server/bookings/queries";
import { requireCreator } from "@/server/session";
import { BookingsBoard } from "./_board/bookings-board";
import { BookingsHeader } from "./_board/bookings-header";
import { StatCards } from "./_board/stat-cards";
import { FirstTimeIntro } from "./_intro/first-time-intro";

export const metadata: Metadata = { title: "Bookings" };

/** Bookings: the C0 intro until hours are set, then C1's requests, upcoming calls and next call. */
export default function BookingsPage() {
  return (
    <Suspense fallback={<BookingsFallback />}>
      <Bookings />
    </Suspense>
  );
}

async function Bookings() {
  const creatorId = await requireCreator();
  const setup = await getBookingsSetup(creatorId);
  if (setup.kind === "first-time") return <FirstTimeIntro />;

  const now = new Date();
  const [calls, creator] = await Promise.all([
    listCalls({ creatorId, statuses: ["requested", "upcoming"] }),
    getCreatorSummary(creatorId),
  ]);
  const boardCalls = calls.filter((call) => call.status === "requested" || call.status === "upcoming");

  return (
    <div className="flex flex-col gap-8">
      <BookingsHeader />
      <StatCards />
      <BookingsBoard calls={boardCalls} serverNow={now} timeZone={creator.timeZone} bookAheadDays={setup.bookAheadDays} />
    </div>
  );
}

function BookingsFallback() {
  return (
    <div className="flex flex-col gap-8" aria-busy>
      <BookingsHeader />
      <div className="h-[158px] animate-pulse rounded-card bg-surface-cool motion-reduce:animate-none lg:max-w-[1093px]" />
      <div className="h-[400px] animate-pulse rounded-card bg-surface-cool motion-reduce:animate-none" />
    </div>
  );
}
