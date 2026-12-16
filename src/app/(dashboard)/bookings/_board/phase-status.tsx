"use client";

import { Clock } from "@phosphor-icons/react/ssr";
import type { UpcomingCall } from "@/domain/call";
import { callPhase } from "@/domain/call-phase";
import { startsInLabel } from "@/domain/countdown";
import { Button } from "@/ui/button";
import { BUTTON_ICON_SIZE } from "@/ui/button-styles";
import { Pill } from "@/ui/pill";
import { CallKindIcon } from "../../_calls/call-kind-icon";

type PhaseStatusProps = { call: UpcomingCall; now: Date; onJoin: () => void };

/** The next call's right side on its row: a countdown (C1), the join window (C48) or live (C50). */
export function PhaseStatus({ call, now, onJoin }: PhaseStatusProps) {
  const phase = callPhase(call, now);
  const joinIcon = <CallKindIcon kind={call.kind} size={BUTTON_ICON_SIZE.sm} />;
  switch (phase.kind) {
    case "scheduled":
      return (
        <Pill tone="white" size="md" icon={<Clock size={12} className="text-ink-soft" aria-hidden />}>
          {startsInLabel(call.startsAt, now)}
        </Pill>
      );
    case "join-window":
      return (
        <>
          <Pill tone="green" size="md" icon={<Clock size={12} aria-hidden />}>
            {startsInLabel(call.startsAt, now)}
          </Pill>
          <Button variant="primary" size="sm" leadingIcon={joinIcon} onClick={onJoin} aria-label={`Join the call with ${call.fan.name}`}>
            Join
          </Button>
        </>
      );
    case "live":
      return (
        <>
          <Pill tone="red" size="md" icon={<span aria-hidden className="size-1.5 rounded-full bg-danger-strong" />}>
            Live
          </Pill>
          <Button variant="danger" size="sm" leadingIcon={joinIcon} onClick={onJoin} aria-label={`Join the call with ${call.fan.name} now`}>
            Join now
          </Button>
        </>
      );
    case "ended":
      return null;
    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}
