"use client";

import { useId } from "react";
import type { UpcomingCall } from "@/domain/call";
import { firstName, nextCallMetaLabel } from "@/domain/call-labels";
import { Button } from "@/ui/button";
import { CloseButton } from "@/ui/close-button";
import { Modal } from "@/ui/modal";
import { CallKindIcon } from "./call-kind-icon";

type LobbyDialogProps = {
  open: boolean;
  onClose: () => void;
  /** The call last asked for; it stays while the dialog animates out. */
  call: UpcomingCall | null;
  now: Date;
  timeZone: string;
};

/**
 * Where "Open lobby", "Join call" and "Join now" lead. The Figma draws no video room, so this says so plainly,
 * in the decline modal's language, instead of pretending to connect.
 */
export function LobbyDialog({ open, onClose, call, now, timeZone }: LobbyDialogProps) {
  const titleId = useId();
  const name = call ? firstName(call.fan.name) : "";
  const devices = call?.kind === "voice" ? "mic" : "camera and mic";

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} width={440} padding={28}>
      {call ? (
        <div className="flex flex-col gap-[18px]">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-button bg-surface-cool text-ink-soft">
              <CallKindIcon kind={call.kind} size={18} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <h2 id={titleId} className="text-19 font-semibold text-ink">
                {name}’s lobby
              </h2>
              <p className="text-13 text-ink-muted">{nextCallMetaLabel(call, now, timeZone)}</p>
            </div>
            <CloseButton onClick={onClose} size={15} />
          </div>
          <div className="flex flex-col gap-1.5 rounded-xl bg-surface-cool px-4 py-3.5">
            <p className="text-12 font-semibold text-ink-muted">The video room isn’t part of this demo</p>
            <p className="text-14 leading-[21px] text-ink-soft">
              In the full product you’d check your {devices} here, then talk to {name} the moment the call opens.
            </p>
          </div>
          <div className="flex justify-end">
            <Button variant="primary" size="md" onClick={onClose} data-autofocus>
              Got it
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
