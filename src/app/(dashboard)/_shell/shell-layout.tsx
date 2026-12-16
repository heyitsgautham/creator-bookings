"use client";

import { List } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { CloseButton } from "@/ui/close-button";
import { NativeDialog } from "@/ui/native-dialog";
import { Brand } from "./brand";

type ShellLayoutProps = {
  /** The sidebar's contents, shown in the fixed column at 1024 px and up and in the drawer below it. */
  sidebar: ReactNode;
  callNotification: ReactNode;
  children: ReactNode;
};

/**
 * The dashboard frame. At 1024 px and wider the 266 px sidebar stays fixed beside the page; below that it
 * folds into a drawer behind the menu button.
 */
export function ShellLayout({ sidebar, callNotification, children }: ShellLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const closeDrawer = () => setDrawerOpen(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[266px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-ink px-4 py-2 text-14 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col gap-5 overflow-y-auto border border-sidebar-edge bg-surface-cool px-5 py-6 lg:flex">
        {sidebar}
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface-cool px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          className="-ml-2 grid size-10 place-items-center rounded-lg text-ink-soft transition-colors hover:bg-white"
        >
          <List size={20} aria-hidden />
        </button>
        <Brand />
      </header>

      <NativeDialog
        open={drawerOpen}
        onClose={closeDrawer}
        motion="slide-right"
        aria-label="Menu"
        className="fixed inset-y-0 right-auto left-0 m-0 h-dvh max-h-none w-[266px] max-w-[85vw] bg-surface-cool shadow-panel backdrop:bg-ink/22 lg:hidden"
      >
        <div
          className="flex min-h-full flex-col gap-5 px-5 py-6"
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest("a[href]")) closeDrawer();
          }}
        >
          <div className="absolute top-6 right-5">
            <CloseButton onClick={closeDrawer} label="Close menu" />
          </div>
          {sidebar}
        </div>
      </NativeDialog>

      <main id="main" tabIndex={-1} className="min-w-0 px-4 pt-6 pb-12 outline-none lg:pt-8 lg:pr-10 lg:pb-12 lg:pl-[34px]">
        {children}
      </main>

      <div className="pointer-events-none fixed inset-x-4 top-[72px] z-40 flex justify-end lg:inset-x-auto lg:top-6 lg:right-6">
        <div className="pointer-events-auto max-w-full">{callNotification}</div>
      </div>
    </div>
  );
}
