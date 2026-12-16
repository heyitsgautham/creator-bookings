"use client";

import { Shield, X } from "@phosphor-icons/react";
import { Fragment, type Dispatch } from "react";
import type { EditorAction, OpenBlock } from "@/domain/availability-editor";
import { suggestRange, withoutRange, type RangeProblem } from "@/domain/day-ranges";
import { formatTimeRange, type TimeRange } from "@/domain/time";
import { WEEKDAY_NAMES, WEEKDAYS, type Weekday, type WeeklyHours } from "@/domain/weekly-hours";
import { Checkbox } from "@/ui/checkbox";
import { cx } from "@/ui/cx";
import { CopyHours } from "./copy-hours";
import { RangeEditor } from "./range-editor";
import { WHOLE_PIXEL_WIDTH } from "./whole-pixel";

type WeeklyHoursCardProps = {
  weekly: WeeklyHours;
  openBlock: OpenBlock | null;
  /** Why the open block can't be kept yet, if it can't. */
  blockProblem: RangeProblem | null;
  dispatch: Dispatch<EditorAction>;
};

/** The C5 "Weekly hours" card: a row per day with its blocks, "+", and Copy. */
export function WeeklyHoursCard({ weekly, openBlock, blockProblem, dispatch }: WeeklyHoursCardProps) {
  return (
    <section aria-labelledby="weekly-hours-title" className="flex flex-col gap-[18px] rounded-card border border-line bg-white p-4 sm:p-6">
      <div className="flex flex-col gap-1">
        <h2 id="weekly-hours-title" className="text-16 leading-[21px] font-semibold text-ink">
          Weekly hours
        </h2>
        <p className="text-13 leading-[18px] text-ink-muted">
          Set when you’re free. Fans and brands book from these hours — you approve every request. Brand calls follow your
          AI agent’s hours while it’s on.
        </p>
      </div>
      <div className="flex flex-col">
        {WEEKDAYS.map((day, index) => (
          <Fragment key={day}>
            {index > 0 ? <div aria-hidden className="h-px bg-line" /> : null}
            <DayRow
              day={day}
              weekly={weekly}
              openBlock={openBlock?.day === day ? openBlock : null}
              blockProblem={blockProblem}
              dispatch={dispatch}
            />
          </Fragment>
        ))}
      </div>
      <div className="flex gap-2.5 rounded-button bg-surface-cool px-3.5 py-3">
        <Shield size={14} aria-hidden className="shrink-0 text-ink-soft" />
        <p className="text-12 leading-[18px] text-ink-soft">
          Changes to your hours only apply to new bookings — calls already booked won’t change. Every request needs your
          approval, and unanswered requests expire after 48h or 2h before the call.
        </p>
      </div>
    </section>
  );
}

type DayRowProps = {
  day: Weekday;
  weekly: WeeklyHours;
  /** The block open on this day, if any. */
  openBlock: OpenBlock | null;
  blockProblem: RangeProblem | null;
  dispatch: Dispatch<EditorAction>;
};

function sameRange(a: TimeRange, b: TimeRange | null): boolean {
  return b !== null && a.start === b.start && a.end === b.end;
}

function DayRow({ day, weekly, openBlock, blockProblem, dispatch }: DayRowProps) {
  const hours = weekly[day];
  const dayName = WEEKDAY_NAMES[day];
  const ranges = hours.enabled ? hours.ranges : [];

  const editor = (block: OpenBlock) => (
    <RangeEditor
      mode={block.replacing ? "edit" : "add"}
      dayName={dayName}
      others={block.replacing ? withoutRange(ranges, block.replacing) : ranges}
      start={block.start}
      end={block.end}
      problem={blockProblem}
      onStart={(start) => dispatch({ type: "set-block-start", start })}
      onEnd={(end) => dispatch({ type: "set-block-end", end })}
      onKeep={() => dispatch({ type: "commit-block" })}
      onCancel={() => dispatch({ type: "cancel-block" })}
    />
  );

  return (
    <div className="grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 py-3 md:flex md:gap-4">
      <label className="contents md:flex md:items-center md:gap-4">
        <Checkbox size={20} checked={hours.enabled} onChange={() => dispatch({ type: "toggle-day", day })} />
        <span className={cx("text-14 md:w-[100px] md:shrink-0", hours.enabled ? "font-semibold text-ink" : "font-medium text-ink-faint")}>
          {dayName}
        </span>
      </label>
      <div className="col-span-3 col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-2 pl-9 md:flex-1 md:pl-0">
        {hours.enabled ? (
          <>
            {ranges.map((range) =>
              openBlock && sameRange(range, openBlock.replacing) ? (
                <Fragment key={`${range.start}-${range.end}`}>{editor(openBlock)}</Fragment>
              ) : (
                <TimeBlock
                  key={`${range.start}-${range.end}`}
                  range={range}
                  dayName={dayName}
                  onEdit={() => dispatch({ type: "open-block", day, block: range })}
                  onRemove={() => dispatch({ type: "remove-range", day, range })}
                />
              ),
            )}
            {openBlock && openBlock.replacing === null ? editor(openBlock) : null}
            {openBlock ? null : (
              <button
                type="button"
                disabled={suggestRange(ranges) === null}
                onClick={() => dispatch({ type: "open-block", day, block: null })}
                aria-label={`Add hours on ${dayName}`}
                className="grid size-[30px] place-items-center rounded-lg border border-line text-16 leading-[21px] font-medium text-ink-soft transition-colors duration-150 hover:border-line-strong hover:bg-surface-cool disabled:cursor-not-allowed disabled:opacity-40"
              >
                {/* C5 draws a text "+" in Geist Medium, not an icon. */}
                <span aria-hidden>+</span>
              </button>
            )}
          </>
        ) : (
          <span className="text-13 text-ink-faint">Unavailable</span>
        )}
      </div>
      <div className="col-start-3 row-start-1 flex justify-self-end">
        <CopyHours weekly={weekly} day={day} onCopy={(to) => dispatch({ type: "copy-hours", from: day, to })} />
      </div>
    </div>
  );
}

/** One saved block: click it to change the times, or the corner ✕ to remove it. */
function TimeBlock({ range, dayName, onEdit, onRemove }: { range: TimeRange; dayName: string; onEdit: () => void; onRemove: () => void }) {
  const label = formatTimeRange(range);
  return (
    <div className="group relative">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Change ${label} on ${dayName}`}
        className={cx(
          "h-[33px] rounded-lg border border-line-sand bg-white px-3 text-13 font-medium whitespace-nowrap text-ink transition-colors duration-150 hover:border-line-strong",
          WHOLE_PIXEL_WIDTH,
        )}
      >
        {label}
      </button>
      {/* A 24 px button around the drawn 18 px knob, centred where C5 draws the knob, so it is easy to hit. */}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} on ${dayName}`}
        className="group/remove absolute -top-[9px] -right-[9px] grid size-6 place-items-center rounded-full opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      >
        <span className="grid size-[18px] place-items-center rounded-full border border-line-sand bg-white text-ink-muted shadow-knob transition-colors duration-150 group-hover/remove:bg-ink group-hover/remove:text-white">
          <X size={9} weight="bold" aria-hidden />
        </span>
      </button>
    </div>
  );
}
