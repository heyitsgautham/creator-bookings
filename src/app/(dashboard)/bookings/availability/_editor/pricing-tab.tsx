"use client";

import { Phone, Shield, VideoCamera } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { Fragment, useId, useState, useTransition } from "react";
import { CALL_KINDS, CALL_LENGTHS, type CallKind, type CallLength } from "@/domain/call";
import { formatRupees } from "@/domain/money";
import { parsePrice, priceProblemMessage, type PriceDraft, type PriceTable } from "@/domain/pricing";
import { Button } from "@/ui/button";
import { cx } from "@/ui/cx";
import { Select } from "@/ui/select";
import { useToast } from "@/ui/toast";
import { sendTestRequestAction } from "../actions";
import { SideCard } from "./side-cards";

const KIND_HEAD: Record<CallKind, { label: string; Icon: typeof VideoCamera }> = {
  video: { label: "Video call", Icon: VideoCamera },
  voice: { label: "Voice call", Icon: Phone },
};

/** The id of one price field, so a failed save can focus the first bad one. */
export function priceFieldId(kind: CallKind, minutes: CallLength): string {
  return `price-${kind}-${minutes}`;
}

type PricingTabProps = {
  draft: PriceDraft;
  saved: PriceTable;
  dirty: boolean;
  /** Errors show on fields the creator has left, and on every field after a save attempt. */
  showAllErrors: boolean;
  onChange: (kind: CallKind, minutes: CallLength, text: string) => void;
};

/**
 * The Pricing tab, which the Figma never draws. It follows the Availability tab's language: one card of rows on
 * the left with the same row rhythm, dividers and approval note, and the right column's side cards.
 */
export function PricingTab({ draft, saved, dirty, showAllErrors, onChange }: PricingTabProps) {
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set());

  return (
    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
      <section
        aria-labelledby="call-prices-title"
        className="flex min-w-0 flex-1 flex-col gap-[18px] rounded-card border border-line bg-white p-4 sm:p-6"
      >
        <div className="flex flex-col gap-1">
          <h2 id="call-prices-title" className="text-16 leading-[20.8px] font-semibold text-ink">
            Call prices
          </h2>
          <p className="text-13 leading-[18px] text-ink-muted">
            What fans pay for each call. New requests use these prices — calls already booked keep the price they were
            booked at.
          </p>
        </div>
        <div role="table" aria-label="Call prices" className="flex flex-col">
          <div role="row" className="grid grid-cols-[64px_repeat(2,minmax(0,1fr))] items-center gap-4 pb-2.5 sm:grid-cols-[100px_repeat(2,minmax(0,180px))]">
            <span role="columnheader" className="text-12 font-medium text-ink-faint">
              Length
            </span>
            {CALL_KINDS.map((kind) => {
              const { label, Icon } = KIND_HEAD[kind];
              return (
                <span key={kind} role="columnheader" className="flex items-center gap-1.5 text-12 font-medium text-ink-faint">
                  <Icon size={14} aria-hidden />
                  {label}
                </span>
              );
            })}
          </div>
          {CALL_LENGTHS.map((minutes) => (
            <Fragment key={minutes}>
              <div aria-hidden className="h-px bg-line" />
              <div
                role="row"
                className="grid grid-cols-[64px_repeat(2,minmax(0,1fr))] items-start gap-4 py-3 sm:grid-cols-[100px_repeat(2,minmax(0,180px))]"
              >
                <span role="rowheader" className="flex h-[33px] items-center text-14 font-semibold text-ink">
                  {minutes} min
                </span>
                {CALL_KINDS.map((kind) => {
                  const id = priceFieldId(kind, minutes);
                  const read = parsePrice(draft[kind][minutes]);
                  const error = !read.ok && (showAllErrors || left.has(id)) ? priceProblemMessage(read.problem) : null;
                  return (
                    <PriceField
                      key={kind}
                      id={id}
                      label={`${KIND_HEAD[kind].label}, ${minutes} min`}
                      value={draft[kind][minutes]}
                      error={error}
                      onChange={(text) => onChange(kind, minutes, text)}
                      onBlur={() => setLeft((current) => new Set(current).add(id))}
                    />
                  );
                })}
              </div>
            </Fragment>
          ))}
        </div>
        <div className="flex gap-2.5 rounded-button bg-surface-cool px-3.5 py-3">
          <Shield size={14} aria-hidden className="shrink-0 text-ink-soft" />
          <p className="text-12 leading-[18px] text-ink-soft">
            Fans pay when they request a call. If you decline, or a request expires unanswered, they’re refunded in full.
          </p>
        </div>
      </section>
      <div className="flex flex-col gap-4 xl:w-[360px] xl:shrink-0">
        <TestRequestCard saved={saved} dirty={dirty} />
      </div>
    </div>
  );
}

function PriceField({
  id,
  label,
  value,
  error,
  onChange,
  onBlur,
}: {
  id: string;
  label: string;
  value: string;
  error: string | null;
  onChange: (text: string) => void;
  onBlur: () => void;
}) {
  const errorId = useId();
  return (
    <div role="cell" className="flex min-w-0 flex-col gap-1">
      <div
        className={cx(
          "flex h-[33px] items-center gap-1 rounded-lg bg-white px-3 transition-shadow duration-150",
          error
            ? "shadow-[inset_0_0_0_1.5px_var(--color-error)]"
            : "shadow-[inset_0_0_0_1px_var(--color-line-sand)] hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus-within:shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:focus-within:shadow-[inset_0_0_0_1.5px_var(--color-ink)]",
        )}
      >
        <span aria-hidden className="text-13 font-medium text-ink-faint">
          ₹
        </span>
        <input
          id={id}
          value={value}
          inputMode="numeric"
          autoComplete="off"
          aria-label={label}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          className="h-full min-w-0 flex-1 bg-transparent text-13 font-medium text-ink tabular-nums outline-none"
        />
      </div>
      {error ? (
        <p id={errorId} className="text-12 text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const KIND_OPTIONS = CALL_KINDS.map((kind) => ({ value: kind, label: KIND_HEAD[kind].label }));
const LENGTH_OPTIONS = CALL_LENGTHS.map((minutes) => ({ value: minutes, label: `${minutes} min` }));

/**
 * Fans have no screens in this demo, so this card is how a creator sees saved prices reach new requests:
 * it books a request from a demo fan into Bookings at the saved price.
 */
function TestRequestCard({ saved, dirty }: { saved: PriceTable; dirty: boolean }) {
  const [kind, setKind] = useState<CallKind>("video");
  const [minutes, setMinutes] = useState<CallLength>(30);
  const [pending, startTransition] = useTransition();
  const toast = useToast();
  const router = useRouter();

  const send = () =>
    startTransition(async () => {
      // No Retry here: a request that reached the server before the connection dropped would be sent twice.
      const result = await sendTestRequestAction({ kind, minutes }).catch(() => null);
      if (result === null) {
        toast.show({ tone: "error", message: "Couldn’t send the test request. Check your connection and try again." });
        return;
      }
      if (!result.ok) {
        toast.show({ tone: "neutral", message: result.message });
        return;
      }
      toast.show({
        message: `Test request sent · ${result.fanName} pays ${formatRupees(result.price)}`,
        action: { label: "View", onAction: () => router.push("/bookings") },
      });
    });

  return (
    <SideCard title="Try your prices" gapClass="gap-3.5">
      <p className="text-12 text-ink-muted">
        Send yourself a test request from a demo fan. It lands in Bookings at your saved price, in your next open slot.
      </p>
      <div className="flex min-h-[31px] items-center justify-between gap-2.5">
        <span className="text-13 font-medium text-ink-soft">Call type</span>
        <Select label="Call type" variant="soft" placement="bottom-end" value={kind} options={KIND_OPTIONS} onChange={setKind} listWidthClass="w-[160px]" />
      </div>
      <div className="flex min-h-[31px] items-center justify-between gap-2.5">
        <span className="text-13 font-medium text-ink-soft">Length</span>
        <Select label="Length" variant="soft" placement="bottom-end" value={minutes} options={LENGTH_OPTIONS} onChange={setMinutes} listWidthClass="w-[160px]" />
      </div>
      <div className="flex items-center justify-between gap-2.5 border-t border-line pt-3.5">
        <span className="text-13 font-medium text-ink-soft">The fan pays</span>
        <span className="text-15 font-semibold text-ink tabular-nums">{formatRupees(saved[kind][minutes])}</span>
      </div>
      <Button variant="secondary" size="sm" fullWidth onClick={send} loading={pending} disabled={dirty}>
        {pending ? "Sending…" : "Send test request"}
      </Button>
      {dirty ? <p className="text-11 text-ink-faint">Save your prices first. Test requests use saved prices.</p> : null}
    </SideCard>
  );
}
