import { Suspense, type ReactNode } from "react";
import { getCreatorSummary } from "@/server/creator-summary";
import { requireCreator } from "@/server/session";
import { AccountMenu } from "./account-menu";
import { ShellLayout } from "./shell-layout";
import { Sidebar } from "./sidebar";
import { WebsiteCard } from "./website-card";

type AppShellProps = {
  /**
   * The any-page call card from C51 and C51b, pinned top right on every dashboard page.
   * The bookings feature mounts its notification component here from (dashboard)/layout.tsx.
   */
  callNotification: ReactNode;
  children: ReactNode;
};

/**
 * The dashboard frame from C1. The chrome and navigation render at once; only the creator's own website card
 * and account block wait for the session, each behind its own Suspense, so pages never wait on the shell.
 */
export function AppShell({ callNotification, children }: AppShellProps) {
  return (
    <ShellLayout
      callNotification={callNotification}
      sidebar={
        <Sidebar
          website={
            <Suspense fallback={<CardSkeleton heightClass="h-14" />}>
              <CreatorWebsiteCard />
            </Suspense>
          }
          account={
            <Suspense fallback={<CardSkeleton heightClass="h-[63px]" />}>
              <CreatorAccountMenu />
            </Suspense>
          }
        />
      }
    >
      {children}
    </ShellLayout>
  );
}

async function CreatorWebsiteCard() {
  const creator = await getCreatorSummary(await requireCreator());
  return <WebsiteCard fullName={creator.fullName} websiteUrl={creator.websiteUrl} avatarUrl={creator.avatarUrl} />;
}

async function CreatorAccountMenu() {
  const creator = await getCreatorSummary(await requireCreator());
  return <AccountMenu fullName={creator.fullName} contact={creator.contact} avatarUrl={creator.avatarUrl} />;
}

function CardSkeleton({ heightClass }: { heightClass: string }) {
  return <div className={`${heightClass} animate-pulse rounded-xl border border-line bg-white motion-reduce:animate-none`} />;
}
