import type { PastCall } from "@/domain/booking-board";
import type { DeclineReason } from "@/domain/call";
import { callDayLabel, clockRangeLabel, dateBadge, kindLengthLabel } from "@/domain/call-labels";
import { formatRupees } from "@/domain/money";
import { Pill, type PillTone } from "@/ui/pill";
import { CallKindIcon } from "../../_calls/call-kind-icon";
import { FanAvatar } from "../_board/fan-avatar";

const DECLINE_REASON: Record<DeclineReason, string> = {
  unavailable: "I’m not available then",
  "not-offered": "Not something I offer",
  "fully-booked": "Fully booked this week",
  other: "Other",
};

function outcome(entry: PastCall): { tone: PillTone; label: string; detail: string | null } {
  switch (entry.outcome) {
    case "completed":
      return { tone: "neutral", label: "Completed", detail: null };
    case "expired":
      return { tone: "amber", label: "Expired", detail: "Not answered in time. The fan was refunded." };
    case "declined":
      return {
        tone: "red",
        label: "Declined · refunded",
        detail: `You declined: ${DECLINE_REASON[entry.call.reason]}${entry.call.declineNote ? ` · “${entry.call.declineNote}”` : ""}`,
      };
    case "cancelled":
      return { tone: "red", label: "Cancelled · refunded", detail: null };
    default: {
      const _exhaustive: never = entry;
      return _exhaustive;
    }
  }
}

/** The past calls list, in the same rows as "UPCOMING". */
export function PastCallList({ entries, now, timeZone }: { entries: PastCall[]; now: Date; timeZone: string }) {
  if (entries.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-line px-5 py-8 text-center text-13 text-ink-muted xl:max-w-[736px]">
        No past calls yet. Finished, declined and cancelled calls show up here.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-line rounded-card border border-line xl:max-w-[736px]">
      {entries.map((entry) => {
        const { call } = entry;
        const shown = outcome(entry);
        const badge = dateBadge(call.startsAt, now, timeZone);
        return (
          <li key={call.id} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:flex-nowrap">
            <p className="flex size-[54px] shrink-0 flex-col items-center gap-0.5 rounded-button bg-surface-cool py-2">
              <span className="text-10 font-semibold tracking-date text-ink-faint">{badge.label}</span>
              <span className="text-18 font-semibold text-ink">{badge.day}</span>
            </p>
            <div className="flex min-w-0 flex-1 basis-[180px] gap-2">
              <FanAvatar fan={call.fan} />
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="text-14 font-semibold text-ink">{call.fan.name}</h2>
                <p className="flex items-start gap-2 text-13 text-ink-muted">
                  <CallKindIcon kind={call.kind} size={13} className="mt-0.5 shrink-0" />
                  {callDayLabel(call.startsAt, timeZone)} · {clockRangeLabel(call, timeZone)} · {kindLengthLabel(call.kind, call.minutes)} ·{" "}
                  {formatRupees(call.price)}
                </p>
                {shown.detail ? <p className="text-12 text-ink-faint">{shown.detail}</p> : null}
              </div>
            </div>
            <span className="ml-auto">
              <Pill tone={shown.tone} size="md">
                {shown.label}
              </Pill>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
