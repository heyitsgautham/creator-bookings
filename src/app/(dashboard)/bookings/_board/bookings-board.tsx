"use client";

import { CaretRight } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { activeUpcoming, openRequests } from "@/domain/booking-board";
import { UNDO_DECLINE_MS, type RequestedCall, type UpcomingCall } from "@/domain/call";
import { firstName } from "@/domain/call-labels";
import { formatRupees } from "@/domain/money";
import { useToast } from "@/ui/toast";
import { LobbyDialog } from "../../_calls/lobby-dialog";
import { useNow } from "../../_calls/use-now";
import { acceptRequestAction, cancelAllUpcomingAction, declineRequestAction, undoDeclineAction } from "../actions";
import { AiBanner } from "./ai-banner";
import { CallDetailsPanel } from "./call-details-panel";
import { CancelAllDialog } from "./cancel-all-dialog";
import { DeclineModal, type DeclineAnswer } from "./decline-modal";
import { NextCallCard } from "./next-call-card";
import { refusalToast } from "./refusal-toast";
import { RequestCard } from "./request-card";
import { SectionHead } from "./section-head";
import { UpcomingList } from "./upcoming-list";
import { useDialog } from "./use-dialog";

const PAST_CALLS_PATH = "/bookings/past";

/** The calls the board works on: open requests and booked calls, as the server last read them. */
type BoardCall = RequestedCall | UpcomingCall;

type Change =
  | { kind: "accept"; request: RequestedCall }
  | { kind: "remove"; id: RequestedCall["id"] }
  | { kind: "restore"; request: RequestedCall }
  | { kind: "cancel"; ids: ReadonlySet<UpcomingCall["id"]> };

function booked(request: RequestedCall): UpcomingCall {
  const { id, fan, kind, minutes, price, startsAt, note } = request;
  return { status: "upcoming", id, fan, kind, minutes, price, startsAt, note };
}

/** What the page shows while an answer is on its way to the server. */
function applyChange(calls: BoardCall[], change: Change): BoardCall[] {
  switch (change.kind) {
    case "accept":
      return calls.map((call) => (call.id === change.request.id ? booked(change.request) : call));
    case "remove":
      return calls.filter((call) => call.id !== change.id);
    case "restore":
      return calls.some((call) => call.id === change.request.id) ? calls : [...calls, change.request];
    case "cancel":
      return calls.filter((call) => !change.ids.has(call.id));
    default: {
      const _exhaustive: never = change;
      return _exhaustive;
    }
  }
}

const OFFLINE = "Couldn’t reach Creators.app. Check your connection and try again.";

/** The decline toast leaves a little before the server stops honouring Undo, so a last-second click still lands. */
const UNDO_TOAST_MS = UNDO_DECLINE_MS - 5_000;

type BookingsBoardProps = { calls: BoardCall[]; serverNow: Date; timeZone: string; bookAheadDays: number };

/** C1's body: requests and upcoming calls on the left, the next call on the right, and every dialog they open. */
export function BookingsBoard({ calls, serverNow, timeZone, bookAheadDays }: BookingsBoardProps) {
  const now = useNow(serverNow);
  const toast = useToast();
  const [, startTransition] = useTransition();
  const [shown, change] = useOptimistic(calls, applyChange);

  const requests = openRequests(shown, now);
  const upcoming = activeUpcoming(shown, now);

  const details = useDialog<BoardCall>();
  const decline = useDialog<RequestedCall>();
  const lobby = useDialog<UpcomingCall>();
  const cancelAll = useDialog<UpcomingCall[]>();

  const accept = (request: RequestedCall) => {
    details.close();
    startTransition(async () => {
      change({ kind: "accept", request });
      try {
        const result = await acceptRequestAction({ callId: request.id });
        toast.show(
          result.ok
            ? { tone: "success", message: `Request accepted · ${firstName(result.fanName)}’s call is booked` }
            : refusalToast(result, new Date(), timeZone),
        );
      } catch {
        toast.show({ tone: "neutral", message: OFFLINE });
      }
    });
  };

  const undo = (request: RequestedCall) =>
    startTransition(async () => {
      change({ kind: "restore", request });
      try {
        const result = await undoDeclineAction({ callId: request.id });
        toast.show(
          result.ok
            ? { tone: "neutral", message: `${firstName(request.fan.name)}’s request is back` }
            : result.reason === "too-late"
              ? { tone: "neutral", message: "Too late to undo. The refund has gone through." }
              : refusalToast(result, new Date(), timeZone),
        );
      } catch {
        toast.show({ tone: "neutral", message: OFFLINE });
      }
    });

  const confirmDecline = (request: RequestedCall, answer: DeclineAnswer) => {
    decline.close();
    startTransition(async () => {
      change({ kind: "remove", id: request.id });
      try {
        const result = await declineRequestAction({ callId: request.id, ...answer });
        if (!result.ok) {
          toast.show(refusalToast(result, new Date(), timeZone));
          return;
        }
        toast.show({
          tone: "success-bright",
          message: `Request declined · ${firstName(result.fanName)} is refunded ${formatRupees(result.refund)}`,
          action: { label: "Undo", onAction: () => undo(request) },
          durationMs: UNDO_TOAST_MS,
        });
      } catch {
        toast.show({ tone: "neutral", message: OFFLINE });
      }
    });
  };

  const confirmCancelAll = () => {
    const doomed = cancelAll.subject ?? [];
    cancelAll.close();
    startTransition(async () => {
      change({ kind: "cancel", ids: new Set(doomed.map((call) => call.id)) });
      try {
        const result = await cancelAllUpcomingAction();
        toast.show({
          tone: "success",
          message:
            result.cancelled === 0
              ? "No upcoming calls to cancel"
              : `${result.cancelled} ${result.cancelled === 1 ? "call" : "calls"} cancelled · ${formatRupees(result.refunded)} refunded`,
        });
      } catch {
        toast.show({ tone: "neutral", message: OFFLINE });
      }
    });
  };

  const openDecline = (request: RequestedCall) => {
    details.close();
    decline.show(request);
  };

  const detailsCall = details.subject ? (shown.find((call) => call.id === details.subject?.id) ?? details.subject) : null;

  return (
    <div className="flex flex-col gap-6 xl:flex-row">
      <div className="flex min-w-0 flex-1 flex-col gap-6 max-xl:order-2">
        <div className="flex h-[18px] items-center justify-end">
          <Link
            href={PAST_CALLS_PATH}
            className="-m-1 flex items-center gap-1 rounded-md p-1 text-14 font-medium text-ink-soft transition-colors hover:bg-surface-cool"
          >
            Past calls
            <CaretRight size={12} aria-hidden />
          </Link>
        </div>

        <section aria-labelledby="needs-response" className="flex flex-col gap-3">
          <SectionHead
            id="needs-response"
            label="Needs your response"
            count={requests.length}
            note="Unanswered requests expire after 48h, or 2h before the call"
          />
          {requests.length === 0 ? (
            <p className="rounded-card border border-dashed border-line px-5 py-6 text-center text-13 text-ink-muted">
              You’re all caught up. New requests show up here.
            </p>
          ) : (
            requests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                now={now}
                timeZone={timeZone}
                onViewDetails={() => details.show(request)}
                onDecline={() => openDecline(request)}
                onAccept={() => accept(request)}
              />
            ))
          )}
        </section>

        <section aria-labelledby="upcoming" className="flex flex-col gap-3">
          <SectionHead id="upcoming" label="Upcoming" count={upcoming.length} />
          <UpcomingList
            calls={upcoming}
            now={now}
            timeZone={timeZone}
            onDetails={details.show}
            onJoin={lobby.show}
            onCancelAll={() => cancelAll.show(upcoming)}
          />
        </section>
      </div>

      <div className="flex flex-col gap-4 max-xl:order-1 xl:w-[340px] xl:shrink-0">
        <NextCallCard call={upcoming[0] ?? null} now={now} timeZone={timeZone} onJoin={lobby.show} />
        <AiBanner />
      </div>

      <CallDetailsPanel
        open={details.open}
        onClose={details.close}
        call={detailsCall}
        now={now}
        timeZone={timeZone}
        onDecline={openDecline}
        onAccept={accept}
      />
      <DeclineModal
        open={decline.open}
        onClose={decline.close}
        request={decline.subject}
        session={decline.session}
        timeZone={timeZone}
        bookAheadDays={bookAheadDays}
        onDecline={confirmDecline}
      />
      <CancelAllDialog
        open={cancelAll.open}
        onClose={cancelAll.close}
        calls={cancelAll.subject ?? []}
        now={now}
        timeZone={timeZone}
        onConfirm={confirmCancelAll}
      />
      <LobbyDialog open={lobby.open} onClose={lobby.close} call={lobby.subject} now={now} timeZone={timeZone} />
    </div>
  );
}
