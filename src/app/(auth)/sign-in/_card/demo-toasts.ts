import type { useToast } from "@/ui/toast";

type Toasts = ReturnType<typeof useToast>;

/* Demo deliveries stay up for a minute, long enough to read a code or open a link; hovering pauses them. */
const DEMO_TOAST_MS = 60_000;

/**
 * No SMS provider is connected, so the server hands the code back for a new number, or to the browser that created
 * the number's account, and it shows here, saying so plainly.
 */
export function showDemoCode(toast: Toasts, code: string): void {
  toast.show({
    tone: "neutral",
    message: `Demo only. Your code is ${code}.`,
    detail: "No SMS is connected, so this number's codes show only in this browser.",
    durationMs: DEMO_TOAST_MS,
  });
}

/** A reserved address such as aanya@example.com has no inbox, so its reset link comes back to this browser. */
export function showDemoResetLink(toast: Toasts, resetUrl: string): void {
  toast.show({
    tone: "neutral",
    message: "Demo only. Open your reset link.",
    detail: "This address can't receive mail, so the link shows here.",
    action: { label: "Open link", onAction: () => window.location.assign(resetUrl) },
    durationMs: DEMO_TOAST_MS,
  });
}
