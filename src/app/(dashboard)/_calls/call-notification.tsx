"use client";

import { usePathname } from "next/navigation";
import { useId, useState } from "react";
import { activeUpcoming } from "@/domain/booking-board";
import type { UpcomingCall } from "@/domain/call";
import { firstName, kindLengthLabel } from "@/domain/call-labels";
import { callNotice, dismissNotice, snoozeNotice, type NoticeKind, type NoticeMemory } from "@/domain/call-notice";
import { startsInLabel } from "@/domain/countdown";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";
import { BUTTON_ICON_SIZE } from "@/ui/button-styles";
import { CloseButton } from "@/ui/close-button";
import { cx } from "@/ui/cx";
import { CallKindIcon } from "./call-kind-icon";
import { LobbyDialog } from "./lobby-dialog";
import { rememberNotice } from "./notice-cookie";
import { useNow } from "./use-now";

/** Bookings shows the same call inline (C48, C50), so the floating card stays off that page. */
const PAGES_WITHOUT_CARD = new Set(["/bookings"]);

/** Availability keeps its Save button top-right, where the card sits, so there the card drops below the header. */
const PAGES_WITH_HEADER_ACTIONS = new Set(["/bookings/availability"]);

type CallNotificationProps = {
  /** The creator's booked calls that have not ended, so the card can follow the clock without a reload. */
  calls: UpcomingCall[];
  memory: NoticeMemory | null;
  serverNow: Date;
  timeZone: string;
};

/** The top-right card from C51 and C51b, on every dashboard page but Bookings. */
export function CallNotification({ calls, memory: savedMemory, serverNow, timeZone }: CallNotificationProps) {
  const now = useNow(serverNow);
  const pathname = usePathname();
  const [memory, setMemory] = useState(savedMemory);
  const [lobbyOpen, setLobbyOpen] = useState(false);

  const next = activeUpcoming(calls, now)[0] ?? null;
  const notice = callNotice({ next, now, memory });
  const visible = notice.kind !== "none" && !PAGES_WITHOUT_CARD.has(pathname);

  const remember = (change: (current: NoticeMemory | null) => NoticeMemory) => {
    const updated = change(memory);
    setMemory(updated);
    rememberNotice(updated);
  };

  return (
    <>
      {visible ? (
        <div className={PAGES_WITH_HEADER_ACTIONS.has(pathname) ? "mt-[190px] lg:mt-28" : undefined}>
          <NoticeCard
            kind={notice.kind}
            call={notice.call}
            now={now}
            onSnooze={() => remember((current) => snoozeNotice(current, notice.call.id, now))}
            onDismiss={() => remember((current) => dismissNotice(current, notice.call.id, notice.kind))}
            onJoin={() => setLobbyOpen(true)}
          />
        </div>
      ) : null}
      <LobbyDialog open={lobbyOpen} onClose={() => setLobbyOpen(false)} call={next} now={now} timeZone={timeZone} />
    </>
  );
}

type NoticeCardProps = {
  kind: NoticeKind;
  call: UpcomingCall;
  now: Date;
  onSnooze: () => void;
  onDismiss: () => void;
  onJoin: () => void;
};

function NoticeCard({ kind, call, now, onSnooze, onDismiss, onJoin }: NoticeCardProps) {
  const titleId = useId();
  const name = firstName(call.fan.name);
  const live = kind === "started";

  return (
    <section
      aria-labelledby={titleId}
      className={cx(
        "flex w-[360px] max-w-full flex-col gap-3 rounded-2xl border border-line bg-white p-4 shadow-notification",
        "transition-[opacity,translate] duration-200 ease-(--ease-out-expo) starting:-translate-y-2 starting:opacity-0",
        "motion-reduce:starting:translate-y-0",
      )}
    >
      <div className="flex items-start gap-3">
        <Avatar name={call.fan.name} size={40} variant="person" />
        <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <p
            className={cx(
              "flex items-center gap-1.5 text-11 leading-[14px] font-semibold tracking-eyebrow uppercase",
              live ? "text-danger-text" : "text-ink-muted",
            )}
          >
            {live ? <span aria-hidden className="size-2 rounded-full bg-danger-strong" /> : null}
            {live ? "Live now" : startsInLabel(call.startsAt, now)}
          </p>
          <h2 id={titleId} className="text-15 leading-5 font-semibold text-ink">
            {live ? `${name} is waiting — your call has started` : `Your call with ${name} is coming up`}
          </h2>
          <p className="text-12 leading-4 text-ink-muted">
            {call.fan.name} · {kindLengthLabel(call.kind, call.minutes)}
          </p>
        </div>
        <span className="mt-0.5 flex">
          <CloseButton onClick={onDismiss} size={13} tone="faint" label="Dismiss call reminder" />
        </span>
      </div>
      <div className="flex items-start gap-2">
        {live ? (
          <Button variant="secondary" size="sm" className="w-40" onClick={onDismiss}>
            Dismiss
          </Button>
        ) : (
          <Button variant="secondary" size="sm" className="w-40" onClick={onSnooze}>
            Remind me in 5 min
          </Button>
        )}
        <Button
          variant={live ? "danger" : "primary"}
          size="sm"
          className="min-w-0 flex-1"
          leadingIcon={<CallKindIcon kind={call.kind} size={BUTTON_ICON_SIZE.sm} />}
          onClick={onJoin}
        >
          {live ? "Join now" : "Open lobby"}
        </Button>
      </div>
    </section>
  );
}
