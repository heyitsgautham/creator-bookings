"use client";

import type { ReactNode } from "react";
import { NativeDialog } from "./native-dialog";

type SidePanelProps = {
  open: boolean;
  onClose: () => void;
  /** The id of the panel's heading. */
  labelledBy: string;
  children: ReactNode;
};

/** The right-hand panel from C23: 500 px, full height, rounded on its left edge, over a light ink scrim. */
export function SidePanel({ open, onClose, labelledBy, children }: SidePanelProps) {
  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      motion="slide-left"
      aria-labelledby={labelledBy}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[500px] max-w-full overflow-y-auto overscroll-contain rounded-l-2xl bg-white text-ink-soft shadow-panel backdrop:bg-ink/22"
    >
      <div className="flex min-h-full flex-col gap-5 p-7">{children}</div>
    </NativeDialog>
  );
}
