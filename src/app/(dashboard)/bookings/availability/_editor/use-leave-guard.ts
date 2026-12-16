"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useEffectEvent, useRef } from "react";

/** Marks the extra history entry that catches the browser's back button while there are unsaved changes. */
const GUARD_KEY = "__availabilityGuard";

/** Where the creator was heading when the guard stopped them. */
export type LeaveTarget = { kind: "link"; href: string } | { kind: "back" };

function onGuardEntry(): boolean {
  const state: unknown = window.history.state;
  return typeof state === "object" && state !== null && GUARD_KEY in state;
}

/** A same-origin link to another page that a plain click would follow inside this tab. */
function interceptedHref(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
    return null;
  }
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download")) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Asks before the creator leaves with unsaved changes (C41). In-app links and the browser's back button call
 * onLeaveAttempt instead of leaving, and `leave` then completes the trip; a reload or tab close gets the
 * browser's own prompt.
 *
 * Back is caught with one extra history entry for this page, pushed while there are changes. Pressing back lands
 * on the entry below it; the guard pushes its entry again and asks. A guard entry left over after saving is
 * skipped, so one press of back still leaves.
 */
export function useLeaveGuard(input: {
  dirty: boolean;
  /** The URL the guard entry carries, so the open tab survives a back press the creator cancelled. */
  currentUrl: string;
  onLeaveAttempt: (target: LeaveTarget) => void;
}): { leave: (target: LeaveTarget) => void } {
  const { dirty } = input;
  const router = useRouter();
  const leavingRef = useRef(false);
  const attempt = useEffectEvent(input.onLeaveAttempt);
  const currentUrl = useEffectEvent(() => input.currentUrl);
  const isDirty = useEffectEvent(() => dirty);

  useEffect(() => {
    if (!dirty) return;
    if (!onGuardEntry()) window.history.pushState({ [GUARD_KEY]: true }, "", currentUrl());
    const beforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  useEffect(() => {
    leavingRef.current = false;
    const pathname = window.location.pathname;

    const onClick = (event: MouseEvent) => {
      if (!isDirty() || leavingRef.current) return;
      const href = interceptedHref(event);
      if (href === null) return;
      event.preventDefault();
      event.stopPropagation();
      attempt({ kind: "link", href });
    };

    const onPopState = () => {
      if (leavingRef.current || window.location.pathname !== pathname || onGuardEntry()) return;
      if (!isDirty()) {
        window.history.back();
        return;
      }
      window.history.pushState({ [GUARD_KEY]: true }, "", currentUrl());
      attempt({ kind: "back" });
    };

    window.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPopState);
    };
  }, []);

  const leave = useCallback(
    (target: LeaveTarget) => {
      leavingRef.current = true;
      if (target.kind === "link") router.push(target.href);
      else window.history.go(-2);
    },
    [router],
  );

  return { leave };
}
