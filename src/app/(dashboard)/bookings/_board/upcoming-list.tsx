"use client";

import { useId } from "react";
import type { UpcomingCall } from "@/domain/call";
import { dateBadge, upcomingMetaLabel } from "@/domain/call-labels";
import { Button } from "@/ui/button";
import { cx } from "@/ui/cx";
import { Menu, MenuItem } from "@/ui/menu";
import { usePopover } from "@/ui/popover";
import { CallKindIcon } from "../../_calls/call-kind-icon";
import { FanAvatar } from "./fan-avatar";
import { PhaseStatus } from "./phase-status";

type UpcomingListProps = {
  calls: UpcomingCall[];
  now: Date;
  timeZone: string;
  onDetails: (call: UpcomingCall) => void;
  onJoin: (call: UpcomingCall) => void;
  onCancelAll: () => void;
};

/** "UPCOMING": the next call shows its countdown or join button, later ones a "Details" button. */
export function UpcomingList({ calls, now, timeZone, onDetails, onJoin, onCancelAll }: UpcomingListProps) {
  if (calls.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-line px-5 py-6 text-center text-13 text-ink-muted">
        No calls booked yet. Requests you accept show up here.
      </p>
    );
  }
  return (
    <ul className="divide-y divide-line rounded-card border border-line">
      {calls.map((call, index) => (
        <UpcomingRow
          key={call.id}
          call={call}
          isNext={index === 0}
          now={now}
          timeZone={timeZone}
          onDetails={() => onDetails(call)}
          onJoin={() => onJoin(call)}
          onCancelAll={onCancelAll}
        />
      ))}
    </ul>
  );
}

type UpcomingRowProps = {
  call: UpcomingCall;
  isNext: boolean;
  now: Date;
  timeZone: string;
  onDetails: () => void;
  onJoin: () => void;
  onCancelAll: () => void;
};

function UpcomingRow({ call, isNext, now, timeZone, onDetails, onJoin, onCancelAll }: UpcomingRowProps) {
  const nameId = useId();
  const badge = dateBadge(call.startsAt, now, timeZone);

  return (
    <li aria-labelledby={nameId} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:flex-nowrap">
      <p
        className={cx(
          "flex size-[54px] shrink-0 flex-col items-center gap-0.5 rounded-button py-2",
          badge.today ? "bg-ink" : "bg-surface-cool",
        )}
      >
        <span className={cx("text-10 font-semibold tracking-date", badge.today ? "text-night-text" : "text-ink-faint")}>
          {badge.label}
        </span>
        <span className={cx("text-18 font-semibold", badge.today ? "text-white" : "text-ink")}>{badge.day}</span>
      </p>
      <div className="flex min-w-0 flex-1 basis-[180px] gap-2">
        <FanAvatar fan={call.fan} />
        <div className="flex min-w-0 flex-col gap-1">
          <h3 id={nameId} className="text-14 font-semibold text-ink">
            {call.fan.name}
          </h3>
          <p className="flex items-start gap-2 text-13 text-ink-muted">
            <CallKindIcon kind={call.kind} size={13} className="mt-0.5 shrink-0 text-ink-muted" />
            {upcomingMetaLabel(call, timeZone)}
          </p>
        </div>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-4">
        {isNext ? (
          <PhaseStatus call={call} now={now} onJoin={onJoin} />
        ) : (
          <Button variant="secondary" size="sm" onClick={onDetails} aria-label={`Details of the call with ${call.fan.name}`}>
            Details
          </Button>
        )}
        <MoreMenu fanName={call.fan.name} onCancelAll={onCancelAll} />
      </div>
    </li>
  );
}

/** The "⋯" on a row. C49 draws its one action, red, as the whole menu. */
function MoreMenu({ fanName, onCancelAll }: { fanName: string; onCancelAll: () => void }) {
  const menu = usePopover();
  return (
    <>
      <button
        type="button"
        {...menu.triggerProps}
        aria-haspopup="menu"
        aria-label={`More actions for the call with ${fanName}`}
        className="grid size-[34px] place-items-center rounded-lg text-16 leading-[20.8px] font-bold text-ink-soft transition-colors hover:bg-surface-cool aria-expanded:bg-surface-cool"
      >
        <span aria-hidden>⋯</span>
      </button>
      <Menu state={menu} label="Call actions" tone="danger" widthClass="w-[200px]">
        <MenuItem onSelect={onCancelAll}>
          <span className="block text-center">Cancel all upcoming calls</span>
        </MenuItem>
      </Menu>
    </>
  );
}
