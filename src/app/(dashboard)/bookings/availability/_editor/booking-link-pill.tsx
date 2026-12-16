"use client";

import { ArrowUpRight, Globe } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Button } from "@/ui/button";
import { ButtonLink } from "@/ui/button-link";
import { cx } from "@/ui/cx";
import { useToast, useToastShowing } from "@/ui/toast";
import { WHOLE_PIXEL_WIDTH } from "./whole-pixel";

const COPIED_MS = 2000;

/**
 * The floating "Your booking page" pill from C5, bottom right. Copy puts the creator's link on the clipboard and
 * says so in the pill itself; Open shows their page preview in a new tab. While a toast is up the pill steps
 * aside, as C40b draws it, so the two never stack on a phone.
 */
export function BookingLinkPill({ bookingUrl }: { bookingUrl: string }) {
  const toast = useToast();
  const toastShowing = useToastShowing();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPIED_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`https://${bookingUrl}`);
      setCopied(true);
    } catch {
      toast.show({ tone: "neutral", message: `Couldn’t copy. Your link is ${bookingUrl}` });
    }
  };

  return (
    <section
      aria-label="Your booking page"
      inert={toastShowing}
      className={cx(
        "pointer-events-none fixed inset-x-4 bottom-4 z-30 flex justify-center transition-[opacity,translate,visibility] duration-200 sm:inset-x-auto sm:right-8 sm:bottom-6",
        toastShowing && "invisible translate-y-2 opacity-0",
      )}
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border border-line bg-white py-2 pr-2 pl-4 shadow-popover">
        <Globe size={16} aria-hidden className="shrink-0 text-ink-soft" />
        <div className="flex min-w-0 flex-col">
          <span aria-live="polite" className={cx("text-11 leading-[14px] font-medium", copied ? "text-success" : "text-ink-muted")}>
            {copied ? "Link copied" : "Your booking page"}
          </span>
          <span className="truncate text-13 leading-[17px] font-semibold text-ink">{bookingUrl}</span>
        </div>
        <Button variant="secondary" size="sm" shape="pill" onClick={copy} aria-label={`Copy ${bookingUrl}`} className={WHOLE_PIXEL_WIDTH}>
          Copy
        </Button>
        <ButtonLink
          href="/onboarding/website"
          target="_blank"
          rel="noopener"
          size="sm"
          shape="pill"
          leadingIcon={<ArrowUpRight size={14} aria-hidden />}
          aria-label="Open your booking page in a new tab"
          className={WHOLE_PIXEL_WIDTH}
        >
          Open
        </ButtonLink>
      </div>
    </section>
  );
}
