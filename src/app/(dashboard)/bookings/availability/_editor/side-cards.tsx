"use client";

import { X } from "@phosphor-icons/react";
import { useState, type Dispatch, type ReactNode } from "react";
import type { BookingRules } from "@/domain/availability";
import type { EditorAction } from "@/domain/availability-editor";
import type { BookedCall } from "@/domain/booked-call";
import { BOOKING_RULES, ruleOptions, RULE_LABELS } from "@/domain/booking-rules";
import { spanBadge } from "@/domain/span-format";
import type { UnavailableSpan } from "@/domain/unavailable-span";
import type { IsoDate } from "@/domain/zoned-time";
import { Button } from "@/ui/button";
import { Select } from "@/ui/select";
import { UnavailableDaysModal } from "./unavailable-days-modal";

/**
 * The right column's card frame from C5: a 14 px card with 20 px padding. Text here uses whole-pixel line
 * heights, as Figma rounds them (19.5 px draws as 20), so stacked lines land where the frames put them.
 */
export function SideCard({ title, gapClass, children }: { title: string; gapClass: string; children: ReactNode }) {
  return (
    <section aria-label={title} className={`flex flex-col rounded-card border border-line bg-white p-5 ${gapClass}`}>
      <h2 className="text-15 leading-5 font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

/** "Unavailable days" from C5, with the C27 modal behind "Add unavailable days". */
export function UnavailableDaysCard({
  spans,
  today,
  timeZone,
  bookedCalls,
  dispatch,
}: {
  spans: readonly UnavailableSpan[];
  today: IsoDate;
  timeZone: string;
  bookedCalls: readonly BookedCall[];
  dispatch: Dispatch<EditorAction>;
}) {
  const [modal, setModal] = useState({ open: false, key: 0 });

  return (
    <SideCard title="Unavailable days" gapClass="gap-3">
      <p className="text-12 leading-4 text-ink-muted">No one can book you on these days. If your AI agent is on, it still takes brand calls.</p>
      {spans.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {spans.map((span) => {
            const badge = spanBadge(span);
            return (
              <li key={span.from} className="flex h-[55px] items-center gap-3 rounded-button bg-surface-cool px-3">
                <div className="flex w-11 shrink-0 flex-col items-center">
                  <span className="text-10 font-semibold text-ink-faint">{badge.month}</span>
                  <span className="text-15 leading-5 font-semibold whitespace-nowrap text-ink">{badge.days}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-13 leading-[17px] font-semibold text-ink">{span.note || "Unavailable"}</span>
                  <span className="text-12 leading-4 text-ink-muted">Unavailable all day</span>
                </div>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "remove-span", span })}
                  aria-label={`Remove ${badge.month} ${badge.days}${span.note ? `, ${span.note}` : ""}`}
                  className="-m-1.5 grid shrink-0 place-items-center rounded-md p-1.5 text-ink-faint transition-colors duration-150 hover:bg-white hover:text-ink"
                >
                  <X size={12} aria-hidden />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      <Button variant="secondary" size="sm" fullWidth onClick={() => setModal((current) => ({ open: true, key: current.key + 1 }))}>
        Add unavailable days
      </Button>
      <UnavailableDaysModal
        key={modal.key}
        open={modal.open}
        onClose={() => setModal((current) => ({ ...current, open: false }))}
        today={today}
        timeZone={timeZone}
        spans={spans}
        bookedCalls={bookedCalls}
        onAdd={(span) => dispatch({ type: "add-span", span })}
      />
    </SideCard>
  );
}

/** "Booking rules" from C5: three selects and "Reset to recommended". */
export function BookingRulesCard({ rules, dispatch }: { rules: BookingRules; dispatch: Dispatch<EditorAction> }) {
  return (
    <SideCard title="Booking rules" gapClass="gap-3.5">
      <p className="text-12 leading-4 text-ink-muted">Recommended settings — most creators keep these.</p>
      {BOOKING_RULES.map((rule) => (
        <div key={rule} className="flex min-h-[31px] items-center justify-between gap-2.5">
          <span className="text-13 leading-[17px] font-medium text-ink-soft">{RULE_LABELS[rule]}</span>
          <Select
            label={RULE_LABELS[rule]}
            variant="soft"
            placement="bottom-end"
            value={rules[rule]}
            options={ruleOptions({ rule, current: rules[rule] })}
            onChange={(value) => dispatch({ type: "set-rule", rule, value })}
            listWidthClass="w-[160px]"
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => dispatch({ type: "reset-rules" })}
        className="-my-1.5 self-start rounded-md py-1.5 text-12 leading-4 font-semibold text-ink-soft underline-offset-4 transition-colors duration-150 hover:text-ink hover:underline"
      >
        Reset to recommended
      </button>
    </SideCard>
  );
}

/** "Barter collaborations" from C5, as drawn. It is information only. */
export function BarterCard() {
  return (
    <SideCard title="Barter collaborations" gapClass="gap-2.5">
      <p className="text-12 leading-4 text-ink-muted">
        Whether brands can offer you a product-exchange deal instead of a paid one — based on your Instagram follower count.
      </p>
      <p className="flex items-start gap-2 text-13 leading-[17px] font-semibold text-ink">
        <span aria-hidden className="mt-[4.5px] size-2 shrink-0 rounded-full bg-ink" />
        Available to you — under 10,000 Instagram followers
      </p>
      <p className="text-12 leading-4 text-ink-muted">AI never takes a barter call, even if your AI agent is on. You’ll handle those yourself.</p>
    </SideCard>
  );
}
