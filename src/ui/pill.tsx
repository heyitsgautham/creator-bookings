import type { ReactNode } from "react";
import { cx } from "./cx";

const TONE = {
  white: "bg-white text-ink-soft",
  neutral: "bg-surface-cool text-ink-soft",
  amber: "bg-amber-wash text-amber",
  green: "bg-success-wash text-success",
  red: "bg-danger-wash text-danger-text",
  night: "bg-night-raised text-night-text",
} as const;

/* sm is the 22 px chip ("Video · 30 min", "Respond in 22h"), md the 28 px status ("Starts in 8 min", "Live"). */
const SIZE = { sm: "h-[22px] text-11", md: "h-7 text-12" } as const;

export type PillTone = keyof typeof TONE;

export function Pill({
  tone,
  size = "sm",
  icon,
  children,
}: {
  tone: PillTone;
  size?: keyof typeof SIZE;
  /** An icon element, 11 or 12 px as drawn. */
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <span className={cx("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 font-medium whitespace-nowrap", SIZE[size], TONE[tone])}>
      {icon}
      {children}
    </span>
  );
}

/**
 * "count" is the grey section count ("NEEDS YOUR RESPONSE 2"); "alert" is the red sidebar badge.
 * label replaces the bare number for screen readers, as in "3 new".
 */
export function Badge({ tone, label, children }: { tone: "count" | "alert"; label?: string; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full",
        tone === "count"
          ? "h-[18px] min-w-[22px] bg-surface-cool px-[7px] text-11 font-semibold text-ink"
          : "size-[18px] bg-danger text-12 leading-4 text-white",
      )}
    >
      {label ? (
        <>
          <span aria-hidden>{children}</span>
          <span className="sr-only">{label}</span>
        </>
      ) : (
        children
      )}
    </span>
  );
}
