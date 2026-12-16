import { Warning } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

/** The red warning line under a field, set in Inter 12 on every screen as the Figma draws it, with a #353241 icon. */
export function FieldError({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="flex items-start gap-1.5 font-inter text-12 leading-[14.5px] text-error">
      <Warning size={14} className="shrink-0 text-ink-soft" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
