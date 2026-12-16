"use client";

import type { ReactNode } from "react";
import { cx } from "./cx";
import { NativeDialog } from "./native-dialog";

const WIDTH = { 440: "w-[440px]", 560: "w-[560px]" } as const;
const PADDING = { 24: "p-6", 28: "p-7", 32: "p-8" } as const;

/* "dialog" is C36, C41, C42 and C27. "photo" is the crop card on 3f, over a light scrim. */
const APPEARANCE = {
  dialog: "rounded-dialog shadow-dialog backdrop:bg-ink/45",
  photo: "rounded-photo shadow-photo backdrop:bg-white/17",
} as const;

/*
 * "center" for most dialogs. "top" holds C27 60 px from the top, so it does not jump as its warning box comes and goes.
 * "photo" holds the 3f crop card 160 px down on a 960 px screen, so "Upload failed" keeps the cropper's top edge.
 */
const PLACEMENT = {
  center: "m-auto max-h-[calc(100dvh-32px)]",
  top: "mx-auto mt-[min(60px,6dvh)] mb-auto max-h-[calc(100dvh-2*min(60px,6dvh))]",
  photo: "mx-auto mt-[max(16px,calc(50dvh-320px))] mb-auto max-h-[calc(100dvh-32px)]",
} as const;

type ModalProps = {
  open: boolean;
  onClose: () => void;
  /** The id of the dialog's heading. */
  labelledBy: string;
  describedBy?: string;
  width: keyof typeof WIDTH;
  padding: keyof typeof PADDING;
  appearance?: keyof typeof APPEARANCE;
  placement?: keyof typeof PLACEMENT;
  children: ReactNode;
};

/** A centred modal on the native <dialog>: scrim, Escape, click outside, focus trap and focus return. */
export function Modal({
  open,
  onClose,
  labelledBy,
  describedBy,
  width,
  padding,
  appearance = "dialog",
  placement = "center",
  children,
}: ModalProps) {
  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      motion="scale"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      className={cx(
        "max-w-[calc(100vw-32px)] overflow-y-auto overscroll-contain bg-white text-ink-soft",
        PLACEMENT[placement],
        WIDTH[width],
        APPEARANCE[appearance],
      )}
    >
      <div className={cx("flex flex-col", PADDING[padding])}>{children}</div>
    </NativeDialog>
  );
}
