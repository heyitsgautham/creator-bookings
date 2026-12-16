import type { useToast } from "@/ui/toast";

type Toasts = ReturnType<typeof useToast>;

/* Demo deliveries stay up for a minute, long enough to read a code or open a link; hovering pauses them. */
const DEMO_TOAST_MS = 60_000;

/** No SMS provider is connected, so the server hands the code back and it shows here, saying so plainly. */
export function showDemoCode(toast: Toasts, code: string): void {
  toast.show({
    tone: "neutral",
    message: `Demo only. Your code is ${code}.`,
    detail: "Real SMS isn't connected, so codes show here. Codes are hashed, expire in 5 min, 5 tries.",
    durationMs: DEMO_TOAST_MS,
  });
}

/** No email provider is connected, so the reset link comes back to this browser instead of an inbox. */
export function showDemoResetLink(toast: Toasts, resetUrl: string): void {
  toast.show({
    tone: "neutral",
    message: "Demo only. Open your reset link.",
    detail: "Real email isn't connected, so the link shows here.",
    action: { label: "Open link", onAction: () => window.location.assign(resetUrl) },
    durationMs: DEMO_TOAST_MS,
  });
}
