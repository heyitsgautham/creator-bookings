import type { Metadata } from "next";
import { Suspense } from "react";
import { greetingFor } from "@/domain/greeting";
import { getCreatorSummary } from "@/server/creator-summary";
import { requireCreator } from "@/server/session";
import { PlaceholderPage } from "../_shell/placeholder-page";

export const metadata: Metadata = { title: "Home" };

const SUBTITLE = "Here’s what’s happening with your page today.";

/** Home is drawn only as grey placeholders under a greeting (C51). */
export default function HomePage() {
  return (
    <Suspense fallback={<PlaceholderPage title={<span className="invisible">Loading</span>} subtitle={SUBTITLE} />}>
      <GreetedHome />
    </Suspense>
  );
}

async function GreetedHome() {
  const creator = await getCreatorSummary(await requireCreator());
  return <PlaceholderPage title={`${greetingFor(new Date(), creator.timeZone)}, ${creator.firstName}`} subtitle={SUBTITLE} />;
}
