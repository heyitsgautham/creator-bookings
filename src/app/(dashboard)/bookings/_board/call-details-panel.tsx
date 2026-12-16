"use client";

import { Calendar, Clock, Wallet } from "@phosphor-icons/react/ssr";
import { useId, type ReactNode } from "react";
import type { RequestedCall, UpcomingCall } from "@/domain/call";
import { callTypeLabel, fanHistoryLabel, fanSinceLabel, firstName, slotConflictLabel, whenLabel } from "@/domain/call-labels";
import { respondByLabel } from "@/domain/countdown";
import { formatRupees } from "@/domain/money";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { CloseButton } from "@/ui/close-button";
import { Pill } from "@/ui/pill";
import { SidePanel } from "@/ui/side-panel";
import { CallKindIcon } from "../../_calls/call-kind-icon";

type CallDetailsPanelProps = {
  open: boolean;
  onClose: () => void;
  /** The call last opened; it stays while the panel slides out. */
  call: RequestedCall | UpcomingCall | null;
  now: Date;
  timeZone: string;
  onDecline: (request: RequestedCall) => void;
  onAccept: (request: RequestedCall) => void;
};

/** "View details" on a request (C23), and "Details" on a booked call, which drops the answer buttons. */
export function CallDetailsPanel({ open, onClose, call, now, timeZone, onDecline, onAccept }: CallDetailsPanelProps) {
  const titleId = useId();
  return (
    <SidePanel open={open} onClose={onClose} labelledBy={titleId}>
      {call ? <PanelBody call={call} titleId={titleId} now={now} timeZone={timeZone} onClose={onClose} onDecline={onDecline} onAccept={onAccept} /> : null}
    </SidePanel>
  );
}

function PanelBody({
  call,
  titleId,
  now,
  timeZone,
  onClose,
  onDecline,
  onAccept,
}: Omit<CallDetailsPanelProps, "open" | "call"> & { call: RequestedCall | UpcomingCall; titleId: string }) {
  const { fan } = call;
  const name = firstName(fan.name);
  const request = call.status === "requested" ? call : null;

  return (
    <>
      <div className="flex items-start gap-3.5">
        <Avatar name={fan.name} size={52} variant="person" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id={titleId} className="text-19 font-semibold text-ink">
            {fan.name}
          </h2>
          <p className="text-13 text-ink-muted">
            @{fan.handle} · {fanSinceLabel(fan.since, timeZone)}
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Pill tone="neutral">{fanHistoryLabel(fan.history)}</Pill>
            {request ? (
              <Pill tone="amber" icon={<Clock size={11} aria-hidden />}>
                {respondByLabel(request.respondBy, now)}
              </Pill>
            ) : null}
          </div>
        </div>
        {/* C23's ✕ is a 12 px glyph whose right edge sits 3 px past the content edge. */}
        <span className="-mr-[3px] mt-px flex">
          <CloseButton onClick={onClose} label="Close details" size={20} />
        </span>
      </div>

      <hr className="border-line" />

      <dl className="flex flex-col gap-3.5">
        <DetailRow icon={<CallKindIcon kind={call.kind} size={15} />} term="Call">
          {callTypeLabel(call.kind, call.minutes)}
        </DetailRow>
        <DetailRow
          icon={<Calendar size={15} aria-hidden />}
          term="When"
          note={request && request.competingRequests > 0 ? slotConflictLabel(request.competingRequests, "panel") : null}
        >
          {whenLabel(call, timeZone, "panel")}
        </DetailRow>
        <DetailRow
          icon={<Wallet size={15} aria-hidden />}
          term="Payment"
          note={request ? `Held safely until you accept. Refunded to ${name} automatically if you decline.` : `Paid when ${name} booked.`}
        >
          {formatRupees(call.price)} paid
        </DetailRow>
      </dl>

      {call.note ? (
        <section className="flex flex-col gap-1.5 rounded-xl bg-surface-cool px-4 py-3.5">
          <h3 className="text-12 font-semibold text-ink-muted">Message from {name}</h3>
          <p className="text-14 leading-[21px] text-ink-soft">“{call.note}”</p>
        </section>
      ) : null}

      {request ? (
        <div className="mt-auto flex items-center justify-end gap-2.5 border-t border-line pt-4">
          <Button variant="danger-outline" size="md" onClick={() => onDecline(request)}>
            Decline
          </Button>
          <Button variant="primary" size="md" onClick={() => onAccept(request)}>
            Accept
          </Button>
        </div>
      ) : null}
    </>
  );
}

function DetailRow({ icon, term, note = null, children }: { icon: ReactNode; term: string; note?: string | null; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface-cool text-ink-soft">{icon}</span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <dt className="text-12 text-ink-muted">{term}</dt>
        <dd className="text-14 font-semibold text-ink">{children}</dd>
        {note ? <dd className="text-12 leading-[17px] text-ink-faint">{note}</dd> : null}
      </div>
    </div>
  );
}
