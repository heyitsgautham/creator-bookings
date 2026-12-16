import type { ReactNode } from "react";
import { Brand } from "./brand";
import { SidebarNav } from "./sidebar-nav";

/** The sidebar column from C1: brand, "YOUR WEBSITE", the three nav groups and the account block at the foot. */
export function Sidebar({ website, account }: { website: ReactNode; account: ReactNode }) {
  return (
    <>
      <Brand />
      <section aria-labelledby="sidebar-website" className="flex flex-col gap-2">
        <p id="sidebar-website" className="pt-1 pb-1.5 text-12 leading-4 text-ink-subtle">
          YOUR WEBSITE
        </p>
        {website}
      </section>
      <SidebarNav />
      <div className="min-h-5 flex-1" aria-hidden />
      {account}
    </>
  );
}
