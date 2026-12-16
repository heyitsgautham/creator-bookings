"use client";

import { Wallet } from "@phosphor-icons/react/ssr";
import { useId, useState, type FormEvent } from "react";
import { DECLINE_NOTE_MAX, type DeclineReason, type RequestedCall } from "@/domain/call";
import { declineSummaryLabel, firstName } from "@/domain/call-labels";
import { formatRupees } from "@/domain/money";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/checkbox";
import { CloseButton } from "@/ui/close-button";
import { cx } from "@/ui/cx";
import { Modal } from "@/ui/modal";

export type DeclineAnswer = { reason: DeclineReason; note: string; sendBookingLink: boolean };

const REASONS: { value: DeclineReason; label: string }[] = [
  { value: "unavailable", label: "I’m not available then" },
  { value: "not-offered", label: "Not something I offer" },
  { value: "fully-booked", label: "Fully booked this week" },
  { value: "other", label: "Other" },
];

type DeclineModalProps = {
  open: boolean;
  onClose: () => void;
  /** The request last asked about; it stays while the modal animates out. */
  request: RequestedCall | null;
  /** Bumps each time the modal opens, so every decline starts from the defaults C36 draws. */
  session: number;
  timeZone: string;
  /** How far ahead fans can book, from the creator's booking rules. */
  bookAheadDays: number;
  onDecline: (request: RequestedCall, answer: DeclineAnswer) => void;
};

/** C36: why, an optional note, and whether to send the booking link, before the fan is refunded. */
export function DeclineModal({ open, onClose, request, session, timeZone, bookAheadDays, onDecline }: DeclineModalProps) {
  const titleId = useId();
  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} width={560} padding={28}>
      {request ? (
        <DeclineForm
          key={session}
          request={request}
          titleId={titleId}
          timeZone={timeZone}
          bookAheadDays={bookAheadDays}
          onClose={onClose}
          onDecline={onDecline}
        />
      ) : null}
    </Modal>
  );
}

type DeclineFormProps = Omit<DeclineModalProps, "open" | "session" | "request"> & { request: RequestedCall; titleId: string };

function DeclineForm({ request, titleId, timeZone, bookAheadDays, onClose, onDecline }: DeclineFormProps) {
  const ids = { reason: useId(), note: useId(), noteHelp: useId(), link: useId() };
  const [reason, setReason] = useState<DeclineReason>("unavailable");
  const [note, setNote] = useState("");
  const [sendBookingLink, setSendBookingLink] = useState(true);
  const name = firstName(request.fan.name);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onDecline(request, { reason, note: note.trim(), sendBookingLink });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-[18px]">
      <div className="flex items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <h2 id={titleId} className="text-19 font-semibold text-ink">
            Decline {name}’s request?
          </h2>
          <p className="text-13 text-ink-muted">{declineSummaryLabel(request, timeZone)}</p>
        </div>
        <CloseButton onClick={onClose} size={15} />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend id={ids.reason} className="mb-2 text-13 font-semibold text-ink-soft">
          Reason
        </legend>
        <div className="flex flex-wrap items-start gap-2">
          {REASONS.map((option) => (
            <label key={option.value} className="relative">
              <input
                type="radio"
                name="reason"
                value={option.value}
                checked={reason === option.value}
                onChange={() => setReason(option.value)}
                className="peer sr-only"
              />
              <span
                className={cx(
                  "flex items-center rounded-full px-3 text-13 font-medium transition-colors duration-150",
                  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple",
                  reason === option.value
                    ? "h-[31px] bg-ink text-white"
                    : "h-[33px] border border-line bg-white text-ink-soft hover:border-line-strong hover:bg-surface-cool",
                )}
              >
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-1.5">
          <label htmlFor={ids.note} className="text-13 font-semibold text-ink-soft">
            Message for {name}
          </label>
          <span className="text-13 text-ink-faint">(optional)</span>
        </div>
        <p id={ids.noteHelp} className="text-12 leading-[17px] text-ink-muted">
          {name} will see this. A short note on why helps.
        </p>
        <div className="flex flex-col gap-2.5 rounded-button bg-white px-[15.5px] pt-[13.5px] pb-[11.5px] shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow duration-150 focus-within:shadow-[inset_0_0_0_1.5px_var(--color-ink)]">
          <textarea
            id={ids.note}
            value={note}
            onChange={(event) => setNote(event.target.value.slice(0, DECLINE_NOTE_MAX))}
            maxLength={DECLINE_NOTE_MAX}
            rows={2}
            data-autofocus
            aria-describedby={ids.noteHelp}
            placeholder={`e.g. “So sorry ${name}, I’m travelling that day — would love to chat another time!”`}
            className="h-[42px] resize-none bg-transparent text-14 leading-[21px] text-ink caret-ink outline-none placeholder:text-ink-ghost"
          />
          <p className="text-right text-11 text-ink-faint tabular-nums" aria-live="polite">
            {note.length} / {DECLINE_NOTE_MAX}
          </p>
        </div>
      </div>

      <label htmlFor={ids.link} className="flex items-start gap-2.5">
        <Checkbox id={ids.link} size={18} checked={sendBookingLink} onChange={(event) => setSendBookingLink(event.target.checked)} />
        <span className="flex flex-col gap-0.5">
          <span className="text-14 font-medium text-ink">Send my booking link so {name} can pick another time</span>
          <span className="text-12 text-ink-muted">They’ll see your open times for the next {bookAheadDays} days.</span>
        </span>
      </label>

      <p className="flex items-center gap-2 rounded-button bg-surface-cool px-3 py-2.5 text-12 leading-[17px] text-ink-soft">
        <Wallet size={14} className="shrink-0" aria-hidden />
        {name} gets {request.fan.pronoun} {formatRupees(request.price)} back automatically. The slot opens up for others.
      </p>

      <div className="flex flex-wrap items-start justify-end gap-2.5">
        <Button variant="secondary" size="md" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant="danger" size="md">
          Decline request
        </Button>
      </div>
    </form>
  );
}
