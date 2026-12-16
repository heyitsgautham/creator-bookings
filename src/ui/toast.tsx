"use client";

import { Check, Info, WarningCircle } from "@phosphor-icons/react";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cx } from "./cx";

/*
 * C40b draws #2e9260, C32 the brighter #1a9e58. Neutral is for messages the Figma does not draw, like demo codes,
 * and error for a request that failed, such as a save that never reached the server.
 */
const TONE = {
  success: { surface: "bg-success", Icon: Check },
  "success-bright": { surface: "bg-success-bright", Icon: Check },
  neutral: { surface: "bg-ink", Icon: Info },
  error: { surface: "bg-error", Icon: WarningCircle },
} as const;

export type ToastTone = keyof typeof TONE;

export type ToastInput = {
  message: string;
  /** A second, quieter line, such as why a demo code is shown on screen. */
  detail?: string;
  tone?: ToastTone;
  action?: { label: string; onAction: () => void };
  durationMs?: number;
};

type ShownToast = ToastInput & { key: number; leaving: boolean };

type ToastApi = { show: (toast: ToastInput) => void; dismiss: () => void };

const ToastContext = createContext<ToastApi | null>(null);
/* Kept apart from the API so only components that ask whether a toast is up re-render when one comes or goes. */
const ToastShowingContext = createContext(false);

const DEFAULT_DURATION_MS = 5000;
const ACTION_DURATION_MS = 7000;
const EXIT_MS = 140;

/** Holds the one bottom-centre toast. Mount once, near the root. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ShownToast | null>(null);
  const nextKey = useRef(0);

  const dismiss = useCallback(() => {
    setToast((current) => (current ? { ...current, leaving: true } : current));
  }, []);

  const show = useCallback((input: ToastInput) => {
    nextKey.current += 1;
    setToast({ ...input, key: nextKey.current, leaving: false });
  }, []);

  useEffect(() => {
    if (!toast?.leaving) return;
    const timer = window.setTimeout(() => setToast((current) => (current?.key === toast.key ? null : current)), EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const api = useMemo(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext value={api}>
      <ToastShowingContext value={toast !== null && !toast.leaving}>{children}</ToastShowingContext>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-8 z-50 flex justify-center">
        {toast ? <ToastView key={toast.key} toast={toast} onDismiss={dismiss} /> : null}
      </div>
    </ToastContext>
  );
}

function ToastView({ toast, onDismiss }: { toast: ShownToast; onDismiss: () => void }) {
  const [paused, setPaused] = useState(false);
  const duration = toast.durationMs ?? (toast.action ? ACTION_DURATION_MS : DEFAULT_DURATION_MS);

  useEffect(() => {
    if (paused || toast.leaving) return;
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [paused, toast.leaving, duration, onDismiss]);

  const { surface, Icon: ToneIcon } = TONE[toast.tone ?? "success"];

  return (
    <div
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cx(
        "pointer-events-auto flex max-w-full items-center gap-3 rounded-xl px-4 py-3 text-white shadow-toast",
        "animate-[toast-in_220ms_var(--ease-out-expo)] motion-reduce:animate-[toast-fade_220ms_ease-out]",
        "transition-opacity duration-150",
        toast.leaving && "opacity-0",
        surface,
      )}
    >
      <ToneIcon size={16} className="shrink-0" aria-hidden />
      <div className="min-w-0 text-13 font-medium">
        <p>{toast.message}</p>
        {toast.detail ? <p className="mt-0.5 font-normal text-white/80">{toast.detail}</p> : null}
      </div>
      {toast.action ? (
        <button
          type="button"
          onClick={() => {
            toast.action?.onAction();
            onDismiss();
          }}
          className="-mx-1.5 -my-1 shrink-0 rounded-md px-1.5 py-1 text-13 font-bold text-white underline transition-colors hover:bg-white/15"
        >
          {toast.action.label}
        </button>
      ) : null}
    </div>
  );
}

/** Whether a toast is on screen, for floating UI that would sit under it, like the booking-link pill. */
export function useToastShowing(): boolean {
  return use(ToastShowingContext);
}

export function useToast(): ToastApi {
  const api = use(ToastContext);
  if (!api) throw new Error("useToast needs a ToastProvider above it");
  return api;
}
