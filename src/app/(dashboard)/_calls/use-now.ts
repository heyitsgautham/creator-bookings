"use client";

import { useMemo, useSyncExternalStore } from "react";

/*
 * One shared one-second clock for countdowns and call phases. While nothing listens the timer stops, and the
 * first reader after that gets a fresh reading rather than the time it last stopped at.
 */

const TICK_MS = 1000;
const listeners = new Set<() => void>();
let current = 0;
let timer: number | null = null;

function read(): number {
  if (timer === null) current = Math.floor(Date.now() / TICK_MS) * TICK_MS;
  return current;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (timer === null) {
    current = Date.now();
    timer = window.setInterval(() => {
      current = Date.now();
      for (const notify of listeners) notify();
    }, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  };
}

/** The time now, ticking every second. The server render and hydration read `serverNow`, so the first paint matches. */
export function useNow(serverNow: Date): Date {
  const serverMs = serverNow.getTime();
  const ms = useSyncExternalStore(subscribe, read, () => serverMs);
  return useMemo(() => new Date(ms), [ms]);
}
