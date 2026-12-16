"use client";

import type { UpcomingCall } from "@/domain/call";
import { firstName, nextCallMetaLabel, opensAtLabel } from "@/domain/call-labels";
import { callPhase } from "@/domain/call-phase";
import { startedAgoLabel, timeUntilLabel } from "@/domain/countdown";
import { Avatar } from "@/ui/avatar";
import { Button } from "@/ui/button";

type NextCallCardProps = { call: UpcomingCall | null; now: Date; timeZone: string; onJoin: (call: UpcomingCall) => void };

const NIGHT_BUTTON =
  "inline-flex h-[33px] w-full items-center justify-center rounded-button px-3.5 text-13 font-semibold transition-[background-color,scale] duration-150";

/** The dark card at the top of the right column: a countdown, then "Join call", then "Join now" once live. */
export function NextCallCard({ call, now, timeZone, onJoin }: NextCallCardProps) {
  if (call === null) {
    return (
      <section aria-label="Next call" className="flex flex-col gap-3.5 rounded-card bg-ink p-5">
        <Chip>Next call</Chip>
        <p className="text-15 font-semibold text-white">Nothing booked yet</p>
        <p className="text-11 text-ink-faint">Requests you accept show up here, with a join button 10 minutes before.</p>
      </section>
    );
  }

  const phase = callPhase(call, now);
  const name = firstName(call.fan.name);
  const live = phase.kind === "live";

  return (
    <section aria-label="Next call" className="flex flex-col gap-3.5 rounded-card bg-ink p-5">
      <div className="flex h-[22px] items-center gap-2">
        <Chip>{live ? "Live now" : "Next call"}</Chip>
        <p className="ml-auto text-12 font-medium text-night-text">
          {live ? startedAgoLabel(call.startsAt, now) : timeUntilLabel(call.startsAt, now)}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Avatar name={call.fan.name} size={40} variant="person" tone="night" />
        <div className="flex min-w-0 flex-col gap-[3px]">
          <p className="text-15 font-semibold text-white">{call.fan.name}</p>
          <p className="text-12 text-night-text">{nextCallMetaLabel(call, now, timeZone)}</p>
        </div>
      </div>
      {phase.kind === "scheduled" || phase.kind === "ended" ? (
        <button type="button" disabled className={`${NIGHT_BUTTON} bg-night-raised text-night-text`}>
          {opensAtLabel(call, timeZone)}
        </button>
      ) : live ? (
        <Button variant="danger" size="sm" fullWidth onClick={() => onJoin(call)}>
          Join now
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => onJoin(call)}
          className={`${NIGHT_BUTTON} bg-white text-ink hover:bg-surface-mist active:scale-[0.98] motion-reduce:active:scale-100`}
        >
          Join call
        </button>
      )}
      <p className="text-11 leading-[14px] text-ink-faint">
        {live
          ? `${name} is waiting for you.`
          : phase.kind === "join-window"
            ? `Check your ${call.kind === "voice" ? "mic" : "camera and mic"} in the lobby before ${name} joins.`
            : "You can join 10 minutes before the call."}
      </p>
    </section>
  );
}

function Chip({ children }: { children: string }) {
  return (
    <span className="inline-flex h-[22px] w-fit items-center rounded-full bg-night-raised px-2.5 text-11 font-medium text-night-text">
      {children}
    </span>
  );
}
