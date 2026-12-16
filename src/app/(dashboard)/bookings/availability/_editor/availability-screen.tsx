"use client";

import { ArrowLeft, Calendar, CurrencyCircleDollar, Globe } from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useReducer, useRef, useState } from "react";
import type { Availability } from "@/domain/availability";
import { changeSummary, checkOpenBlock, editAvailability, isDirty, openEditor, valueToSave } from "@/domain/availability-editor";
import { rangeProblemMessage } from "@/domain/day-ranges";
import { availabilityToJson } from "@/domain/availability-schema";
import type { BookedCall } from "@/domain/booked-call";
import type { CallKind, CallLength } from "@/domain/call";
import { priceDraftDirty, priceDraftFrom, readPriceDraft, type PriceDraft, type PriceTable } from "@/domain/pricing";
import { timeZoneChoices } from "@/domain/time-zone-choices";
import type { IsoDate } from "@/domain/zoned-time";
import { Button } from "@/ui/button";
import { Select } from "@/ui/select";
import { Tabs, tabPanelProps, type TabItem } from "@/ui/tabs";
import { useToast } from "@/ui/toast";
import { saveAvailabilityAction, savePricesAction } from "../actions";
import { BookingLinkPill } from "./booking-link-pill";
import { priceFieldId, PricingTab } from "./pricing-tab";
import { BarterCard, BookingRulesCard, UnavailableDaysCard } from "./side-cards";
import { UnsavedChangesModal, type EditorTab, type UnsavedPrompt } from "./unsaved-changes-modal";
import { useLeaveGuard, type LeaveTarget } from "./use-leave-guard";
import { WHOLE_PIXEL_WIDTH } from "./whole-pixel";
import { WeeklyHoursCard } from "./weekly-hours-card";

const PATH = "/bookings/availability";
const TABS_ID = "availability-tabs";
const TAB_ITEMS: readonly TabItem<EditorTab>[] = [
  { value: "availability", label: "Availability", icon: <Calendar size={15} aria-hidden /> },
  { value: "pricing", label: "Pricing", icon: <CurrencyCircleDollar size={15} aria-hidden /> },
];

function parseTab(value: string | null): EditorTab {
  return value === "pricing" ? "pricing" : "availability";
}

const urlFor = (tab: EditorTab) => `${PATH}?tab=${tab}`;

/* Shown when a save never gets an answer, such as a dropped connection; the draft stays as it was. */
const UNREACHED: Record<EditorTab, string> = {
  availability: "Couldn’t save your hours. Check your connection and try again.",
  pricing: "Couldn’t save your prices. Check your connection and try again.",
};

type AvailabilityScreenProps = {
  saved: Availability;
  /** True until the creator's first save creates their availability row; Save stays enabled until then. */
  firstSetup: boolean;
  prices: PriceTable;
  bookedCalls: readonly BookedCall[];
  bookingUrl: string;
  today: IsoDate;
};

/**
 * "Availability & pricing" (C5 to C42). One reducer holds the availability draft and one state the price draft;
 * each is compared with what's saved to know whether there is anything to save or to lose.
 */
export function AvailabilityScreen({ saved, firstSetup, prices, bookedCalls, bookingUrl, today }: AvailabilityScreenProps) {
  const searchParams = useSearchParams();
  const toast = useToast();
  const [tab, setTab] = useState<EditorTab>(() => parseTab(searchParams.get("tab")));
  const [editor, dispatch] = useReducer(editAvailability, saved, openEditor);
  const [hasRow, setHasRow] = useState(!firstSetup);
  const [savedPrices, setSavedPrices] = useState(prices);
  const [priceDraft, setPriceDraft] = useState<PriceDraft>(() => priceDraftFrom(prices));
  const [showPriceErrors, setShowPriceErrors] = useState(false);
  const [saving, setSaving] = useState<EditorTab | null>(null);
  const [prompt, setPrompt] = useState<UnsavedPrompt | null>(null);

  const availabilityDirty = isDirty(editor);
  const blockCheck = checkOpenBlock(editor);
  const pricesDirty = priceDraftDirty(priceDraft, savedPrices);
  const dirtyTab: EditorTab | null = availabilityDirty ? "availability" : pricesDirty ? "pricing" : null;

  const { leave } = useLeaveGuard({
    dirty: dirtyTab !== null,
    currentUrl: urlFor(tab),
    onLeaveAttempt: (target: LeaveTarget) => setPrompt({ reason: "leave", target }),
  });

  const switchTab = (to: EditorTab) => {
    setTab(to);
    window.history.replaceState(null, "", urlFor(to));
  };

  const requestTab = (to: EditorTab) => {
    if (to === tab) return;
    if (dirtyTab === tab) setPrompt({ reason: "switch-tab", to });
    else switchTab(to);
  };

  /* Retry runs the latest save, so it sends the draft as it is when clicked, not as it was when the save failed. */
  const latestSave = useRef<Record<EditorTab, () => Promise<boolean>> | null>(null);

  const showUnreached = (subject: EditorTab) =>
    toast.show({
      tone: "error",
      message: UNREACHED[subject],
      action: { label: "Retry", onAction: () => void latestSave.current?.[subject]() },
    });

  const saveAvailability = async (): Promise<boolean> => {
    const value = valueToSave(editor);
    if (!value.ok) {
      setPrompt(null);
      toast.show({ tone: "neutral", message: `Fix the open hours first. ${rangeProblemMessage(value.problem)}` });
      return false;
    }
    setSaving("availability");
    try {
      const result = await saveAvailabilityAction(availabilityToJson(value.availability));
      if (!result.ok) {
        toast.show({ tone: "neutral", message: result.message });
        return false;
      }
      dispatch({ type: "saved", availability: result.availability });
      setHasRow(true);
      toast.show({ message: "Availability saved · Your booked calls stay as they are" });
      return true;
    } catch {
      showUnreached("availability");
      return false;
    } finally {
      setSaving(null);
    }
  };

  const savePrices = async (): Promise<boolean> => {
    const read = readPriceDraft(priceDraft);
    if (!read.ok) {
      setShowPriceErrors(true);
      setPrompt(null);
      document.getElementById(priceFieldId(read.first.kind, read.first.minutes))?.focus();
      return false;
    }
    setSaving("pricing");
    try {
      const result = await savePricesAction(read.table);
      if (!result.ok) {
        toast.show({ tone: "neutral", message: result.message });
        return false;
      }
      setSavedPrices(result.prices);
      setPriceDraft(priceDraftFrom(result.prices));
      setShowPriceErrors(false);
      toast.show({ message: "Prices saved · New requests use these prices" });
      return true;
    } catch {
      showUnreached("pricing");
      return false;
    } finally {
      setSaving(null);
    }
  };

  useEffect(() => {
    latestSave.current = { availability: saveAvailability, pricing: savePrices };
  });

  const discard = (subject: EditorTab) => {
    if (subject === "availability") {
      dispatch({ type: "discard" });
      return;
    }
    setPriceDraft(priceDraftFrom(savedPrices));
    setShowPriceErrors(false);
  };

  const carryOn = (current: UnsavedPrompt) => {
    setPrompt(null);
    if (current.reason === "leave") leave(current.target);
    else switchTab(current.to);
  };

  const subject = dirtyTab ?? tab;
  const onTab = tab === "availability";
  const canSave = onTab ? availabilityDirty || !hasRow : pricesDirty;
  const savingHere = saving === tab;

  return (
    <div className="flex flex-col gap-6 pb-24 sm:pb-20 lg:-mt-1">
      <Link
        href="/bookings"
        className="-my-1 flex w-fit items-start gap-1.5 rounded-md py-1 text-13 leading-[17px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
      >
        {/* On whole pixels, 2 px below the text's top, as C5 draws it, so the arrow stays sharp. */}
        <ArrowLeft size={14} aria-hidden className="mt-0.5 shrink-0" />
        Bookings
      </Link>

      <header className="flex flex-wrap items-center gap-3">
        <div className="flex min-w-0 flex-1 basis-[320px] flex-col gap-1.5">
          {/* Whole-pixel line heights, as Figma draws them (31.2 px as 31), keep the 55 px header of C5. */}
          <h1 className="text-24 leading-[31px] font-semibold text-ink">Availability &amp; pricing</h1>
          <p className="text-14 leading-[18px] text-ink-muted">Set when people can book you, and what your calls cost.</p>
        </div>
        <div className="flex items-center gap-3">
          {onTab ? (
            <Select
              label="Time zone"
              variant="pill"
              placement="bottom-end"
              value={editor.draft.timeZone}
              options={timeZoneChoices(editor.draft.timeZone).map((choice) => ({ value: choice.zone, label: choice.label }))}
              onChange={(timeZone) => dispatch({ type: "set-time-zone", timeZone })}
              leadingIcon={<Globe size={14} aria-hidden className="shrink-0 text-ink-muted" />}
              listWidthClass="w-[230px]"
            />
          ) : null}
          <Button
            disabled={!canSave}
            loading={savingHere}
            onClick={() => void (onTab ? saveAvailability() : savePrices())}
            className={`${WHOLE_PIXEL_WIDTH} disabled:bg-surface-disabled-warm! disabled:text-ink-ghost!`}
          >
            {savingHere ? "Saving…" : onTab ? "Save availability" : "Save prices"}
          </Button>
        </div>
      </header>

      <div className="w-fit">
        <Tabs label="Availability and pricing" idBase={TABS_ID} items={TAB_ITEMS} value={tab} onChange={requestTab} />
      </div>

      <div {...tabPanelProps(TABS_ID, tab)} className="outline-none">
        {onTab ? (
          <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
            <div className="min-w-0 flex-1">
              <WeeklyHoursCard
                weekly={editor.draft.weekly}
                openBlock={editor.openBlock}
                blockProblem={blockCheck && !blockCheck.ok ? blockCheck.problem : null}
                dispatch={dispatch}
              />
            </div>
            <div className="flex flex-col gap-4 xl:w-[360px] xl:shrink-0">
              <UnavailableDaysCard
                spans={editor.draft.unavailable}
                today={today}
                timeZone={editor.draft.timeZone}
                bookedCalls={bookedCalls}
                dispatch={dispatch}
              />
              <BookingRulesCard rules={editor.draft.rules} dispatch={dispatch} />
              <BarterCard />
            </div>
          </div>
        ) : (
          <PricingTab
            draft={priceDraft}
            saved={savedPrices}
            dirty={pricesDirty}
            showAllErrors={showPriceErrors}
            onChange={(kind: CallKind, minutes: CallLength, text: string) =>
              setPriceDraft((current) => ({ ...current, [kind]: { ...current[kind], [minutes]: text } }))
            }
          />
        )}
      </div>

      <BookingLinkPill bookingUrl={bookingUrl} />

      <UnsavedChangesModal
        prompt={prompt}
        subject={subject}
        changes={subject === "availability" ? changeSummary(editor) : "your prices"}
        saving={saving !== null}
        onStay={() => setPrompt(null)}
        onDiscard={() => {
          if (!prompt) return;
          discard(subject);
          carryOn(prompt);
        }}
        onSave={() => {
          if (!prompt) return;
          const current = prompt;
          void (subject === "availability" ? saveAvailability() : savePrices()).then((saved) => {
            if (saved) carryOn(current);
          });
        }}
      />
    </div>
  );
}
