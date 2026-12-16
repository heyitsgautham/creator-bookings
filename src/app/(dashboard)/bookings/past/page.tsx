import { CaretLeft } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { pastCalls } from "@/domain/booking-board";
import { getCreatorSummary } from "@/server/creator-summary";
import { listCalls } from "@/server/bookings/queries";
import { requireCreator } from "@/server/session";
import { PastCallList } from "./past-call-list";

export const metadata: Metadata = { title: "Past calls" };

const SUBTITLE = "Finished, declined and cancelled calls, newest first.";

/** Where "Past calls" on Bookings leads. The Figma draws no screen for it, so it reuses the upcoming list's look. */
export default function PastCallsPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <Link
          href="/bookings"
          className="-m-1 flex w-fit items-center gap-1 rounded-md p-1 text-13 font-medium text-ink-soft transition-colors hover:bg-surface-cool"
        >
          <CaretLeft size={12} aria-hidden />
          Bookings
        </Link>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-24 font-semibold text-ink">Past calls</h1>
          <p className="text-14 text-ink-muted">{SUBTITLE}</p>
        </div>
      </header>
      <Suspense fallback={<div className="h-[260px] animate-pulse rounded-card bg-surface-cool motion-reduce:animate-none xl:max-w-[736px]" />}>
        <PastCalls />
      </Suspense>
    </div>
  );
}

async function PastCalls() {
  const creatorId = await requireCreator();
  const now = new Date();
  const [calls, creator] = await Promise.all([
    listCalls({ creatorId, statuses: ["requested", "upcoming", "declined", "cancelled"] }),
    getCreatorSummary(creatorId),
  ]);
  return <PastCallList entries={pastCalls(calls, now)} now={now} timeZone={creator.timeZone} />;
}
