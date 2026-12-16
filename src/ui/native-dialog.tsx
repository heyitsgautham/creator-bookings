"use client";

import { useEffect, useRef, type ReactNode } from "react";

type NativeDialogProps = {
  open: boolean;
  onClose: () => void;
  /** How it enters and leaves; see [data-motion] in globals.css. */
  motion: "scale" | "slide-left" | "slide-right";
  className: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-label"?: string;
  children: ReactNode;
};

/**
 * A modal <dialog> driven by React state. showModal gives the focus trap, the inert page and Escape, and focus
 * returns to whatever opened it. Focus starts on the child marked data-autofocus, if any. A click counts as outside only when it starts and ends on the backdrop, so
 * dragging a text selection out of the dialog never closes it. Children must fill the dialog for that to hold.
 */
export function NativeDialog({ open, onClose, motion, className, children, ...aria }: NativeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      // React keeps autoFocus to itself, so the browser's own dialog focusing never sees it. data-autofocus does.
      dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      {...aria}
      ref={dialogRef}
      data-motion={motion}
      className={className}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        openerRef.current?.focus();
        openerRef.current = null;
      }}
      onPointerDown={(event) => {
        pressedOutsideRef.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (pressedOutsideRef.current && event.target === event.currentTarget) onClose();
        pressedOutsideRef.current = false;
      }}
    >
      {children}
    </dialog>
  );
}
