import { cookies } from "next/headers";
import { NOTICE_COOKIE, parseNoticeMemory } from "@/domain/call-notice";
import { getCreatorSummary } from "@/server/creator-summary";
import { getActiveUpcoming } from "@/server/bookings/queries";
import { requireCreator } from "@/server/session";
import { CallNotification } from "./call-notification";

/** Reads the creator's booked calls and any saved snooze for the any-page call card. Render inside Suspense. */
export async function CallNotificationSlot() {
  const creatorId = await requireCreator();
  const now = new Date();
  const [calls, creator, jar] = await Promise.all([getActiveUpcoming(creatorId, now), getCreatorSummary(creatorId), cookies()]);
  return (
    <CallNotification
      calls={calls}
      memory={parseNoticeMemory(jar.get(NOTICE_COOKIE)?.value)}
      serverNow={now}
      timeZone={creator.timeZone}
    />
  );
}
