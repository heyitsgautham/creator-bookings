import { Suspense, type ReactNode } from "react";
import { CallNotificationSlot } from "./_calls/call-notification-slot";
import { AppShell } from "./_shell/app-shell";

/**
 * Every dashboard page sits in the shell. The layout reads no session itself: the shell's creator details and
 * the call card sit behind their own Suspense boundaries. Each page does the same with its content, starting
 * with requireCreator(), so moving between pages shows the page's fallback at once instead of blocking.
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <AppShell
      callNotification={
        <Suspense fallback={null}>
          <CallNotificationSlot />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
