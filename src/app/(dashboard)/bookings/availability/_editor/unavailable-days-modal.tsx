"use client";

import { Calendar, Warning } from "@phosphor-icons/react";
import { useId, useState } from "react";
import type { BookedCall } from "@/domain/booked-call";
import { inSpan, pickDay, type DaySelection } from "@/domain/calendar-month";
import { bookedCallLine, selectionSummary } from "@/domain/span-format";
import { callsInSpan, makeSpan, type UnavailableSpan } from "@/domain/unavailable-span";
import { daysBetween, type IsoDate } from "@/domain/zoned-time";
import { Button } from "@/ui/button";
import { CloseButton } from "@/ui/close-button";
import { Modal } from "@/ui/modal";
import { MonthCalendar } from "./month-calendar";

const NOTE_MAX = 60;

type UnavailableDaysModalProps = {
  open: boolean;
  onClose: () => void;
  today: IsoDate;
  timeZone: string;
  /** Days already off in the draft, which can't be picked again. */
  spans: readonly UnavailableSpan[];
  bookedCalls: readonly BookedCall[];
  onAdd: (span: UnavailableSpan) => void;
};

/** C27: pick one day or a range, add an optional note, and see any booked calls that fall inside. */
export function UnavailableDaysModal({ open, onClose, today, timeZone, spans, bookedCalls, onAdd }: UnavailableDaysModalProps) {
  const titleId = useId();
  const noteId = useId();
  const [selection, setSelection] = useState<DaySelection>({ kind: "none" });
  const [note, setNote] = useState("");

  const picked = selection.kind === "picked" ? makeSpan({ from: selection.from, to: selection.to, note: note.trim() }) : null;
  const span = picked?.ok ? picked.span : null;
  const affected = span ? callsInSpan({ span, calls: bookedCalls, timeZone }) : [];
  const isBlocked = (day: IsoDate) => daysBetween(day, today) > 0 || spans.some((existing) => inSpan(day, existing));

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} width={560} padding={28} placement="top">
      <div className="flex flex-col gap-[18px]">
        <div className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 id={titleId} className="text-20 leading-[26px] font-semibold text-ink">
              Add unavailable days
            </h2>
            <p className="text-13 text-ink-muted">Pick the days you’re not available. No one can book you on these days.</p>
          </div>
          <CloseButton onClick={onClose} size={15} />
        </div>

        <MonthCalendar
          today={today}
          selection={selection}
          spans={spans}
          onPick={(day) => setSelection((current) => pickDay({ selection: current, day, isBlocked }))}
        />

        <div className="flex items-center gap-2 rounded-button bg-surface-sand px-3 py-2.5" aria-live="polite">
          <Calendar size={14} aria-hidden className="shrink-0 text-ink-soft" />
          {selection.kind === "picked" ? (
            <p className="text-13 font-semibold text-ink">{selectionSummary(selection)}</p>
          ) : (
            <p className="text-13 font-medium text-ink-muted">Pick a day, or a first and a last day.</p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={noteId} className="text-12 font-semibold text-ink-soft">
            Note for yourself (optional)
          </label>
          <input
            id={noteId}
            value={note}
            maxLength={NOTE_MAX}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Travelling"
            className="h-10 rounded-button bg-white px-[13px] text-14 text-ink shadow-[inset_0_0_0_1px_var(--color-line-warm)] outline-none transition-shadow duration-150 placeholder:text-ink-faint hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus:shadow-[inset_0_0_0_1.5px_var(--color-ink)]"
          />
        </div>

        {affected.length > 0 ? (
          <div role="status" className="flex flex-col gap-2.5 rounded-xl bg-amber-wash px-4 py-3.5">
            <p className="flex items-center gap-2 text-13 font-semibold text-amber">
              <Warning size={14} aria-hidden className="shrink-0" />
              {affected.length === 1 ? "1 booked call falls on these days" : `${affected.length} booked calls fall on these days`}
            </p>
            <ul className="flex flex-col gap-2.5">
              {affected.map((call) => (
                <li key={call.id} className="flex flex-wrap items-center gap-x-2">
                  <span className="text-13 font-semibold text-ink">{call.name}</span>
                  <span className="text-12 text-ink-muted">{bookedCallLine(call, timeZone)}</span>
                </li>
              ))}
            </ul>
            <p className="text-13 leading-[19px] text-amber">
              These calls stay booked. If you can’t make one, cancel it from Upcoming — they’ll get your booking link to pick
              another time.
            </p>
          </div>
        ) : null}

        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={span === null}
            onClick={() => {
              if (!span) return;
              onAdd(span);
              onClose();
            }}
          >
            Add unavailable days
          </Button>
        </div>
      </div>
    </Modal>
  );
}
