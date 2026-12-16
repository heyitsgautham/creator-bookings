"use client";

import { Calendar, CaretRight, Clock } from "@phosphor-icons/react/ssr";
import { useId } from "react";
import type { RequestedCall } from "@/domain/call";
import { fanHistoryLabel, kindLengthLabel, slotConflictLabel, whenLabel } from "@/domain/call-labels";
import { respondByLabel } from "@/domain/countdown";
import { formatRupees } from "@/domain/money";
import { Button } from "@/ui/button";
import { Pill } from "@/ui/pill";
import { CallKindIcon } from "../../_calls/call-kind-icon";
import { FanAvatar } from "./fan-avatar";

type RequestCardProps = {
  request: RequestedCall;
  now: Date;
  timeZone: string;
  onViewDetails: () => void;
  onDecline: () => void;
  onAccept: () => void;
};

/** One request under "NEEDS YOUR RESPONSE", as C1 draws Priya's and Rohan's. */
export function RequestCard({ request, now, timeZone, onViewDetails, onDecline, onAccept }: RequestCardProps) {
  const nameId = useId();
  const { fan } = request;

  return (
    <article aria-labelledby={nameId} className="flex flex-col gap-3.5 rounded-card border border-line bg-white p-5">
      <div className="flex gap-3.5">
        <div className="flex min-w-0 flex-1 gap-2">
          <FanAvatar fan={fan} />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex min-h-[22px] flex-wrap items-center gap-x-2 gap-y-1">
              <h3 id={nameId} className="text-15 font-semibold text-ink">
                {fan.name}
              </h3>
              <Pill tone="white" icon={<CallKindIcon kind={request.kind} size={12} className="text-ink-soft" />}>
                {kindLengthLabel(request.kind, request.minutes)}
              </Pill>
            </div>
            <p className="text-13 text-ink-muted">
              @{fan.handle} · {fanHistoryLabel(fan.history)}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <p className="text-15 font-semibold text-ink tabular-nums">{formatRupees(request.price)}</p>
          <Pill tone="amber" icon={<Clock size={11} aria-hidden />}>
            {respondByLabel(request.respondBy, now)}
          </Pill>
        </div>
      </div>

      <div className="flex flex-col items-start gap-2">
        <p className="flex items-center gap-1.5 text-13 font-medium text-ink-soft">
          <Calendar size={14} className="shrink-0 text-ink-muted" aria-hidden />
          {whenLabel(request, timeZone, "card")}
        </p>
        {request.competingRequests > 0 ? (
          <p className="flex min-h-[22px] items-center gap-1.5 rounded-md bg-surface-cool px-2 py-1 text-11 font-medium text-ink-soft">
            <Clock size={11} className="shrink-0" aria-hidden />
            {slotConflictLabel(request.competingRequests, "card")}
          </p>
        ) : null}
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onViewDetails}
          aria-label={`View details of ${fan.name}’s request`}
          className="-m-1 flex items-center gap-1 rounded-md p-1 text-13 font-medium text-ink-soft transition-colors hover:bg-surface-cool"
        >
          View details
          <CaretRight size={12} aria-hidden />
        </button>
        <span className="flex-1" />
        <Button variant="secondary" size="sm" onClick={onDecline} aria-label={`Decline ${fan.name}’s request`}>
          Decline
        </Button>
        <Button variant="primary" size="sm" onClick={onAccept} aria-label={`Accept ${fan.name}’s request`}>
          Accept
        </Button>
      </div>
    </article>
  );
}
