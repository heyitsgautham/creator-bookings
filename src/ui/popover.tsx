"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode, type ToggleEvent } from "react";
import { cx } from "./cx";
import { placePanel, type Placement } from "./popover-placement";

export type { Placement };

const VIEWPORT_MARGIN = 16;
/* The usual gap under a trigger, and the gap a flipped panel keeps whatever its drawn offset. */
const DEFAULT_OFFSET = 6;

/**
 * State for one popover and the button that toggles it. The button uses the native popovertarget, so the
 * browser handles toggling, Escape and click-outside, and clicking the trigger again closes rather than reopens.
 */
export function usePopover() {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => document.getElementById(id)?.hidePopover(), [id]);
  return {
    id,
    open,
    setOpen,
    close,
    triggerRef,
    triggerProps: { ref: triggerRef, popoverTarget: id, "aria-expanded": open, "aria-controls": id },
  };
}

export type PopoverState = ReturnType<typeof usePopover>;

const px = (value: number | null) => (value === null ? "auto" : `${value}px`);

/**
 * Pins the panel to its trigger. Before the panel has rendered it has no size, so it goes on the asked-for side;
 * once it has one, it flips to the other side or scrolls inside a capped height when the window is too short.
 */
function place(panel: HTMLElement, anchor: HTMLElement, placement: Placement, offset: number) {
  const viewport = { width: document.documentElement.clientWidth, height: window.innerHeight };
  const position = placePanel({
    anchor: anchor.getBoundingClientRect(),
    // scrollHeight is the content's full height, even while a cap makes the panel itself shorter.
    panel: { width: panel.offsetWidth, height: panel.scrollHeight },
    viewport,
    placement,
    offset,
    flippedOffset: Math.min(offset, DEFAULT_OFFSET),
    margin: VIEWPORT_MARGIN,
  });
  Object.assign(panel.style, {
    inset: "auto",
    margin: "0",
    top: px(position.top),
    bottom: px(position.bottom),
    left: px(position.left),
    right: px(position.right),
    maxWidth: `${viewport.width - 2 * VIEWPORT_MARGIN}px`,
    maxHeight: position.maxHeight === null ? "" : `${position.maxHeight}px`,
    overflowY: position.maxHeight === null ? "" : "auto",
  });
  panel.dataset.motion = position.side === "top" ? "lift" : "drop";
}

type PopoverProps = {
  state: PopoverState;
  placement?: Placement;
  offset?: number;
  role?: "dialog" | "menu" | "listbox";
  label: string;
  /** Runs once the panel is open, to move focus into it. */
  onOpened?: (panel: HTMLElement) => void;
  className?: string;
  children: ReactNode;
};

/**
 * A panel in the top layer, anchored to its trigger and kept there while the page scrolls or resizes. A resize
 * observer places it again once it first has a size, before that frame paints, and whenever its content grows.
 */
export function Popover({
  state,
  placement = "bottom-start",
  offset = DEFAULT_OFFSET,
  role = "dialog",
  label,
  onOpened,
  className,
  children,
}: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { open, setOpen, triggerRef } = state;

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const observer = new ResizeObserver(() => {
      const anchor = triggerRef.current;
      if (anchor && panel.matches(":popover-open")) place(panel, anchor, placement, offset);
    });
    observer.observe(panel);
    if (panel.firstElementChild) observer.observe(panel.firstElementChild);
    return () => observer.disconnect();
  }, [placement, offset, triggerRef]);

  useEffect(() => {
    const panel = panelRef.current;
    const anchor = triggerRef.current;
    if (!open || !panel || !anchor) return;
    const reposition = () => place(panel, anchor, placement, offset);
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
    };
  }, [open, placement, offset, triggerRef]);

  return (
    <div
      ref={panelRef}
      id={state.id}
      popover="auto"
      role={role}
      aria-label={label}
      data-motion={placement.startsWith("top") ? "lift" : "drop"}
      onBeforeToggle={(event: ToggleEvent<HTMLDivElement>) => {
        const anchor = triggerRef.current;
        if (event.newState === "open" && anchor) place(event.currentTarget, anchor, placement, offset);
      }}
      onToggle={(event: ToggleEvent<HTMLDivElement>) => {
        const opened = event.newState === "open";
        setOpen(opened);
        if (opened) {
          onOpened?.(event.currentTarget);
        } else if (event.currentTarget.contains(document.activeElement) || document.activeElement === document.body) {
          triggerRef.current?.focus();
        }
      }}
      className={cx("fixed overflow-visible bg-transparent p-0 text-ink-soft", className)}
    >
      {children}
    </div>
  );
}

/** Moves focus between the items of a menu or listbox with the arrow keys, Home and End. */
export function moveFocus(container: HTMLElement, selector: string, key: string): boolean {
  const items = Array.from(container.querySelectorAll<HTMLElement>(selector));
  if (items.length === 0) return false;
  const current = items.findIndex((item) => item === document.activeElement);
  const next =
    key === "ArrowDown"
      ? (current + 1) % items.length
      : key === "ArrowUp"
        ? (current - 1 + items.length) % items.length
        : key === "Home"
          ? 0
          : key === "End"
            ? items.length - 1
            : -1;
  if (next === -1) return false;
  items[next]?.focus();
  return true;
}

