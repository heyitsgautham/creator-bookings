"use client";

import { Wallet } from "@phosphor-icons/react/ssr";
import { useId } from "react";
import { refundTotal } from "@/domain/booking-board";
import type { UpcomingCall } from "@/domain/call";
import { clockLabel, relativeDayLabel } from "@/domain/call-labels";
import { formatRupees } from "@/domain/money";
import { Button } from "@/ui/button";
import { CloseButton } from "@/ui/close-button";
import { Modal } from "@/ui/modal";

type CancelAllDialogProps = {
  open: boolean;
  onClose: () => void;
  /** The calls that would be cancelled, as they stood when the creator asked. */
  calls: UpcomingCall[];
  now: Date;
  timeZone: string;
  onConfirm: () => void;
};

/**
 * The confirmation C49 leaves out. Cancelling every booked call refunds every fan and can't be taken back,
 * so it names the calls and the money before anything happens.
 */
export function CancelAllDialog({ open, onClose, calls, now, timeZone, onConfirm }: CancelAllDialogProps) {
  const titleId = useId();
  const describedId = useId();
  const count = calls.length;
  const callsLabel = `${count} ${count === 1 ? "call" : "calls"}`;

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} describedBy={describedId} width={440} padding={28}>
      <div className="flex flex-col gap-[18px]">
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
            <h2 id={titleId} className="text-19 font-semibold text-ink">
              Cancel all upcoming calls?
            </h2>
            <p id={describedId} className="text-13 text-ink-muted">
              {callsLabel} · {formatRupees(refundTotal(calls))} goes back to fans
            </p>
          </div>
          <CloseButton onClick={onClose} size={15} />
        </div>

        <ul className="divide-y divide-line rounded-xl border border-line">
          {calls.map((call) => (
            <li key={call.id} className="flex items-center gap-3 px-3.5 py-2.5">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-13 font-semibold text-ink">{call.fan.name}</span>
                <span className="text-12 text-ink-muted">
                  {relativeDayLabel(call.startsAt, now, timeZone)} · {clockLabel(call.startsAt, timeZone)}
                </span>
              </span>
              <span className="shrink-0 text-13 font-medium text-ink tabular-nums">{formatRupees(call.price)}</span>
            </li>
          ))}
        </ul>

        <p className="flex items-center gap-2 rounded-button bg-surface-cool px-3 py-2.5 text-12 leading-[17px] text-ink-soft">
          <Wallet size={14} className="shrink-0" aria-hidden />
          Each fan is refunded automatically. This can’t be undone.
        </p>

        <div className="flex flex-wrap items-start justify-end gap-2.5">
          <Button variant="secondary" size="md" onClick={onClose} data-autofocus>
            Keep calls
          </Button>
          <Button variant="danger" size="md" onClick={onConfirm}>
            Cancel {callsLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
