"use client";

import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { useRef, useState, type KeyboardEvent } from "react";
import {
  calendarDayState,
  compareMonths,
  monthGrid,
  monthOf,
  monthTitle,
  shiftMonth,
  type CalendarDay,
  type DaySelection,
  type YearMonth,
} from "@/domain/calendar-month";
import { existingSpansHint, formatDayLabel } from "@/domain/span-format";
import type { UnavailableSpan } from "@/domain/unavailable-span";
import { addDays, type IsoDate } from "@/domain/zoned-time";
import { cx } from "@/ui/cx";

const WEEKDAY_HEADS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
/** How far ahead days off can be set. */
const MONTHS_AHEAD = 12;

const CELL: Record<CalendarDay, string> = {
  past: "text-ink-dim cursor-not-allowed",
  unavailable: "text-ink-faint cursor-not-allowed",
  free: "text-ink hover:bg-surface-cool rounded-lg",
  single: "bg-ink font-semibold text-white rounded-lg",
  start: "bg-ink font-semibold text-white rounded-l-lg",
  inside: "bg-line font-semibold text-ink",
  end: "bg-ink font-semibold text-white rounded-r-lg",
};

const KEY_STEP: Partial<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

type MonthCalendarProps = {
  today: IsoDate;
  selection: DaySelection;
  spans: readonly UnavailableSpan[];
  onPick: (day: IsoDate) => void;
};

/**
 * The C27 month calendar. Past days and days already off can't be picked. The grid is one tab stop:
 * arrow keys move between days and across months, Enter or Space picks.
 */
export function MonthCalendar({ today, selection, spans, onPick }: MonthCalendarProps) {
  const first = monthOf(today);
  const last = shiftMonth(first, MONTHS_AHEAD);
  const [month, setMonth] = useState<YearMonth>(() => (selection.kind === "picked" ? monthOf(selection.from) : first));
  const [focusDay, setFocusDay] = useState<IsoDate>(selection.kind === "picked" ? selection.from : today);
  const gridRef = useRef<HTMLDivElement>(null);
  const weeks = monthGrid(month);

  const moveFocus = (day: IsoDate) => {
    const target = monthOf(day);
    if (compareMonths(target, first) < 0 || compareMonths(target, last) > 0) return;
    setFocusDay(day);
    setMonth(target);
    requestAnimationFrame(() => gridRef.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus());
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_STEP[event.key];
    if (step === undefined) return;
    event.preventDefault();
    moveFocus(addDays(focusDay, step));
  };

  const showMonth = (delta: number) => {
    const next = shiftMonth(month, delta);
    setMonth(next);
    setFocusDay(next.year === first.year && next.month === first.month ? today : (monthGrid(next).flat().find((day) => day !== null) ?? today));
  };

  const focusInMonth = compareMonths(monthOf(focusDay), month) === 0;
  const hint = existingSpansHint(
    spans.filter((span) => compareMonths(monthOf(span.from), month) <= 0 && compareMonths(monthOf(span.to), month) >= 0),
  );

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-line-warm p-4">
      <div className="flex h-[18px] items-center">
        <button
          type="button"
          onClick={() => showMonth(-1)}
          disabled={compareMonths(month, first) <= 0}
          aria-label="Previous month"
          className="-m-2 grid place-items-center rounded-md p-2 text-ink-soft transition-colors hover:bg-surface-cool disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <CaretLeft size={14} aria-hidden />
        </button>
        <h3 aria-live="polite" className="flex-1 text-center text-14 font-semibold text-ink">
          {monthTitle(month)}
        </h3>
        <button
          type="button"
          onClick={() => showMonth(1)}
          disabled={compareMonths(month, last) >= 0}
          aria-label="Next month"
          className="-m-2 grid place-items-center rounded-md p-2 text-ink-soft transition-colors hover:bg-surface-cool disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
        >
          <CaretRight size={14} aria-hidden />
        </button>
      </div>
      <div ref={gridRef} role="grid" aria-label={monthTitle(month)} onKeyDown={onKeyDown} className="flex flex-col gap-1.5">
        <div role="row" className="grid h-6 grid-cols-7">
          {WEEKDAY_HEADS.map((head) => (
            <span key={head} role="columnheader" className="grid place-items-center text-11 font-medium text-ink-faint">
              {head}
            </span>
          ))}
        </div>
        {weeks.map((week, index) => (
          <div key={index} role="row" className="grid h-9 grid-cols-7">
            {week.map((day, column) => {
              if (day === null) return <span key={column} role="gridcell" />;
              const state = calendarDayState({ day, today, selection, spans });
              const blocked = state === "past" || state === "unavailable";
              const picked = state !== "free" && !blocked;
              const tabbable = focusInMonth ? day === focusDay : day === weeks.flat().find((cell) => cell !== null);
              return (
                <span key={day} role="gridcell" aria-selected={picked} className="grid">
                  <button
                    type="button"
                    data-day={day}
                    tabIndex={tabbable ? 0 : -1}
                    aria-disabled={blocked || undefined}
                    aria-label={`${formatDayLabel(day)}${state === "unavailable" ? ", already unavailable" : ""}`}
                    onFocus={() => setFocusDay(day)}
                    onClick={() => {
                      if (!blocked) onPick(day);
                    }}
                    className={cx(
                      "text-13 transition-colors duration-150 focus-visible:relative focus-visible:z-10",
                      CELL[state],
                    )}
                  >
                    {Number(day.slice(8))}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
      {hint ? <p className="text-11 text-ink-faint">{hint}</p> : null}
    </div>
  );
}
