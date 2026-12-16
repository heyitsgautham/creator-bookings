"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { UpcomingCall } from "@/domain/call";
import { dateBadge, upcomingMetaLabel } from "@/domain/call-labels";
import type { CallId } from "@/domain/ids";
import { Button } from "@/ui/button";
import { cx } from "@/ui/cx";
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

/**
 * "UPCOMING": the next call shows its countdown or join button, later ones a "Details" button. Every row's "⋯"
 * opens C49's menu, which C49 draws centred under the list rather than under the button.
 */
export function UpcomingList({ calls, now, timeZone, onDetails, onJoin, onCancelAll }: UpcomingListProps) {
  const menuId = useId();
  const [menu, setMenu] = useState<{ openFor: CallId; trigger: HTMLButtonElement } | null>(null);
  const closeMenu = useCallback((returnFocus: boolean) => {
    setMenu((current) => {
      if (returnFocus) current?.trigger.focus();
      return null;
    });
  }, []);

  if (calls.length === 0) {
    return (
      <p className="rounded-card border border-dashed border-line px-5 py-6 text-center text-13 text-ink-muted">
        No calls booked yet. Requests you accept show up here.
      </p>
    );
  }
  return (
    <>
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
            more={{
              fanName: call.fan.name,
              menuId,
              expanded: menu?.openFor === call.id,
              onToggle: (trigger) =>
                setMenu((current) => (current?.openFor === call.id ? null : { openFor: call.id, trigger })),
            }}
          />
        ))}
      </ul>
      {menu ? <CallsMenu id={menuId} trigger={menu.trigger} onClose={closeMenu} onCancelAll={onCancelAll} /> : null}
    </>
  );
}

type UpcomingRowProps = {
  call: UpcomingCall;
  isNext: boolean;
  now: Date;
  timeZone: string;
  onDetails: () => void;
  onJoin: () => void;
  more: MoreButtonProps;
};

function UpcomingRow({ call, isNext, now, timeZone, onDetails, onJoin, more }: UpcomingRowProps) {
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
        <MoreButton {...more} />
      </div>
    </li>
  );
}

type MoreButtonProps = {
  fanName: string;
  menuId: string;
  expanded: boolean;
  onToggle: (trigger: HTMLButtonElement) => void;
};

/** The "⋯" on a row. Every row opens the same list menu, so C49 marks none of them as the open one. */
function MoreButton({ fanName, menuId, expanded, onToggle }: MoreButtonProps) {
  return (
    <button
      type="button"
      aria-haspopup="menu"
      aria-expanded={expanded}
      aria-controls={expanded ? menuId : undefined}
      aria-label={`More actions for the call with ${fanName}`}
      onClick={(event) => onToggle(event.currentTarget)}
      className="grid size-[34px] place-items-center rounded-lg text-16 leading-[20.8px] font-bold text-ink-soft transition-colors hover:bg-surface-cool"
    >
      <span aria-hidden>⋯</span>
    </button>
  );
}

type CallsMenuProps = {
  id: string;
  trigger: HTMLButtonElement;
  onClose: (returnFocus: boolean) => void;
  onCancelAll: () => void;
};

/**
 * C49's red menu, 45 px under the list and 19 px right of the column's centre on wide screens, centred on narrow
 * ones. Its one item asks before anything is cancelled. Escape returns focus to the "⋯"; a click elsewhere or Tab
 * closes it.
 */
function CallsMenu({ id, trigger, onClose, onCancelAll }: CallsMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (ref.current?.contains(event.target) || trigger.contains(event.target)) return;
      onClose(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [trigger, onClose]);

  return (
    <div
      ref={ref}
      id={id}
      role="menu"
      aria-label="Upcoming calls"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose(true);
        } else if (event.key === "Tab") {
          onClose(false);
        }
      }}
      className="mt-[33px] w-[200px] self-center rounded-xl border border-line bg-danger p-1.5 xl:ml-[287px] xl:self-start"
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onClose(false);
          onCancelAll();
        }}
        className="flex h-[35px] w-full items-center justify-center rounded-lg text-13 font-medium text-white outline-none transition-colors hover:bg-white/15 focus-visible:bg-white/15 active:bg-black/10"
      >
        Cancel all upcoming calls
      </button>
    </div>
  );
}
