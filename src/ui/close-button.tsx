"use client";

import { X } from "@phosphor-icons/react";
import { cx } from "./cx";

/** The ✕ in the modal, panel and notification corners, with a hit area larger than the glyph. */
export function CloseButton({
  onClick,
  label = "Close",
  size = 16,
  tone = "muted",
}: {
  onClick: () => void;
  label?: string;
  size?: 13 | 15 | 16 | 20;
  tone?: "muted" | "faint";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cx(
        "-m-2 grid shrink-0 place-items-center rounded-md p-2 transition-colors hover:bg-surface-cool hover:text-ink",
        tone === "muted" ? "text-ink-muted" : "text-ink-faint",
      )}
    >
      <X size={size} aria-hidden />
    </button>
  );
}
