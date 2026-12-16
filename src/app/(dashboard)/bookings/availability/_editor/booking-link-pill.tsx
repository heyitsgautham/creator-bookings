"use client";

import { ArrowUpRight, Globe } from "@phosphor-icons/react";
import { Button } from "@/ui/button";
import { ButtonLink } from "@/ui/button-link";
import { useToast } from "@/ui/toast";

/**
 * The floating "Your booking page" pill from C5, bottom right. Copy puts the creator's link on the clipboard;
 * Open shows their page preview in a new tab.
 */
export function BookingLinkPill({ bookingUrl }: { bookingUrl: string }) {
  const toast = useToast();

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`https://${bookingUrl}`);
      toast.show({ tone: "neutral", message: "Booking link copied" });
    } catch {
      toast.show({ tone: "neutral", message: `Couldn’t copy. Your link is ${bookingUrl}` });
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-30 flex justify-center sm:inset-x-auto sm:right-8 sm:bottom-6">
      <div className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-full border border-line bg-white py-2 pr-2 pl-4 shadow-popover">
        <Globe size={16} aria-hidden className="shrink-0 text-ink-soft" />
        <div className="flex min-w-0 flex-col">
          <span className="text-11 font-medium text-ink-muted">Your booking page</span>
          <span className="truncate text-13 font-semibold text-ink">{bookingUrl}</span>
        </div>
        <Button variant="secondary" size="sm" shape="pill" onClick={copy} aria-label={`Copy ${bookingUrl}`}>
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
        >
          Open
        </ButtonLink>
      </div>
    </div>
  );
}
