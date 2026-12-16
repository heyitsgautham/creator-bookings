"use client";

import { Check } from "@phosphor-icons/react";
import { useState } from "react";
import { copyButtonLabel, copyTargets, defaultCopySelection, shortDayList, type CopyEffect } from "@/domain/copy-targets";
import { formatTimeRange } from "@/domain/time";
import { WEEKDAY_NAMES, type Weekday, type WeeklyHours } from "@/domain/weekly-hours";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/checkbox";
import { cx } from "@/ui/cx";
import { Popover, usePopover } from "@/ui/popover";
import { WHOLE_PIXEL_WIDTH } from "./whole-pixel";

/* C26 hangs the popover 40 px under the Copy link, right edges aligned. */
const POPOVER_OFFSET = 40;

const HINT: Record<CopyEffect, string | null> = {
  same: "Same hours",
  "turns-on": "Turns it on",
  "turns-off": "Turns it off",
  replaces: null,
};

function hoursSummary(weekly: WeeklyHours, day: Weekday): string {
  const hours = weekly[day];
  return hours.enabled ? hours.ranges.map(formatTimeRange).join(", ") : "Unavailable";
}

/** "Copy" at the end of a day row, and the C26 popover that copies the day's hours onto other days. */
export function CopyHours({
  weekly,
  day,
  onCopy,
}: {
  weekly: WeeklyHours;
  day: Weekday;
  onCopy: (to: Weekday[]) => void;
}) {
  const popover = usePopover();
  const [picked, setPicked] = useState<ReadonlySet<Weekday>>(new Set());
  const dayName = WEEKDAY_NAMES[day];
  const targets = copyTargets({ weekly, from: day });
  const same = targets.filter((target) => target.effect === "same").map((target) => target.day);
  const chosen = targets.filter((target) => target.effect !== "same" && picked.has(target.day)).map((target) => target.day);

  const toggle = (target: Weekday) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(target)) next.delete(target);
      else next.add(target);
      return next;
    });

  return (
    <>
      <button
        type="button"
        {...popover.triggerProps}
        aria-haspopup="dialog"
        aria-label={`Copy ${dayName}’s hours`}
        onClick={() => setPicked(new Set(defaultCopySelection({ weekly, from: day })))}
        className={cx(
          "-my-2 shrink-0 rounded-md py-2 text-12 transition-colors duration-150 hover:text-ink",
          popover.open ? "font-semibold text-ink" : "font-medium text-ink-faint",
        )}
      >
        Copy
      </button>
      <Popover
        state={popover}
        placement="bottom-end"
        offset={POPOVER_OFFSET}
        label={`Copy ${dayName}’s hours`}
        onOpened={(panel) => panel.querySelector<HTMLElement>("input:not(:disabled)")?.focus()}
      >
        <div className="flex w-[280px] flex-col gap-2.5 rounded-xl border border-line-warm bg-white p-4 shadow-popover-strong">
          {/* Whole-pixel line heights, as Figma draws them, keep every row where C26 puts it. */}
          <p className="text-14 leading-[18px] font-semibold text-ink">Copy {dayName}’s hours to</p>
          <p className="text-12 leading-4 text-ink-muted">{hoursSummary(weekly, day)}</p>
          {same.length > 0 ? (
            <p className="rounded-lg bg-surface-sand px-2.5 py-2 text-12 leading-4 text-ink-soft">
              {shortDayList(same)} already {same.length === 1 ? "has" : "have"} these hours — nothing to copy there.
            </p>
          ) : null}
          <ul className="flex flex-col gap-2.5">
            {targets.map((target) => {
              const hint = HINT[target.effect];
              const isSame = target.effect === "same";
              return (
                <li key={target.day}>
                  <label className={cx("flex h-[26px] items-center gap-2.5", isSame && "cursor-default")}>
                    {isSame ? (
                      <span
                        aria-hidden
                        className="grid size-[18px] shrink-0 place-items-center rounded-checkbox bg-surface-sand text-ink-dim shadow-[inset_0_0_0_1px_var(--color-line-sand)]"
                      >
                        <Check size={12} />
                      </span>
                    ) : (
                      <Checkbox size={18} checked={picked.has(target.day)} onChange={() => toggle(target.day)} />
                    )}
                    <span className={cx("min-w-0 flex-1 text-13 font-medium", isSame ? "text-ink-faint" : "text-ink-soft")}>
                      {WEEKDAY_NAMES[target.day]}
                    </span>
                    {hint ? <span className={cx("text-11 leading-[14px] font-medium text-ink-faint", WHOLE_PIXEL_WIDTH)}>{hint}</span> : null}
                  </label>
                </li>
              );
            })}
          </ul>
          <p className="text-11 leading-[14px] text-ink-faint">Replaces the hours on the days you pick.</p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={popover.close} className={WHOLE_PIXEL_WIDTH}>
              Cancel
            </Button>
            <Button
              size="sm"
              className={WHOLE_PIXEL_WIDTH}
              disabled={chosen.length === 0}
              onClick={() => {
                onCopy(chosen);
                popover.close();
              }}
            >
              {copyButtonLabel(chosen)}
            </Button>
          </div>
        </div>
      </Popover>
    </>
  );
}
