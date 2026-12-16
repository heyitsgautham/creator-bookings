"use client";

import { Check, X } from "@phosphor-icons/react";
import { useId, type KeyboardEvent } from "react";
import { optionInUse, rangeProblemMessage, type RangeProblem } from "@/domain/day-ranges";
import { formatMinute, timeOptions, type Minute, type TimeRange } from "@/domain/time";
import { Select, type SelectOption } from "@/ui/select";

/* C25 opens its time list 45 px under the field, over the next day's row. */
const LIST_OFFSET = 45;

function options(edge: "start" | "end", others: readonly TimeRange[]): SelectOption<Minute>[] {
  return timeOptions(edge).map((minute) => {
    const inUse = optionInUse({ others, minute });
    return { value: minute, label: formatMinute(minute), disabled: inUse, hint: inUse ? "In use" : undefined };
  });
}

type RangeEditorProps = {
  /** Adding a new block from "+", or changing one the creator clicked. */
  mode: "add" | "edit";
  dayName: string;
  /** The day's other blocks, whose times the dropdowns grey out. */
  others: readonly TimeRange[];
  start: Minute;
  end: Minute;
  problem: RangeProblem | null;
  onStart: (start: Minute) => void;
  onEnd: (end: Minute) => void;
  onKeep: () => void;
  onCancel: () => void;
};

/**
 * The inline block editor from C25: start and end dropdowns in 30-minute steps, ✓ to keep and ✕ to drop.
 * A block that ends before it starts, or runs into another block, is refused with its reason under the row.
 */
export function RangeEditor({ mode, dayName, others, start, end, problem, onStart, onEnd, onKeep, onCancel }: RangeEditorProps) {
  const errorId = useId();

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    // Escape closes an open time list first; only with every list closed does it cancel the block.
    if (event.key === "Escape" && !event.currentTarget.querySelector(":popover-open")) {
      event.preventDefault();
      onCancel();
    }
  };

  return (
    <>
      <div
        role="group"
        aria-label={mode === "add" ? `New hours on ${dayName}` : `Change hours on ${dayName}`}
        aria-describedby={problem ? errorId : undefined}
        onKeyDown={onKeyDown}
        className="flex h-[42px] items-center gap-1.5 rounded-button bg-surface-sand px-1.5"
      >
        <Select
          label="Start time"
          value={start}
          options={options("start", others)}
          onChange={onStart}
          offset={LIST_OFFSET}
          footer="Times already in your hours are greyed out."
        />
        <span aria-hidden className="inline-block w-2 text-13 text-ink-muted">
          –
        </span>
        <Select
          label="End time"
          value={end}
          options={options("end", others)}
          onChange={onEnd}
          offset={LIST_OFFSET}
          footer="Times already in your hours are greyed out."
        />
        <button
          type="button"
          onClick={onKeep}
          aria-disabled={problem !== null}
          aria-label={mode === "add" ? `Add these hours on ${dayName}` : `Save these hours on ${dayName}`}
          className="grid size-7 place-items-center rounded-lg bg-ink text-white transition-colors duration-150 hover:bg-night-raised aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-ink"
        >
          <Check size={14} aria-hidden />
        </button>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="grid size-7 place-items-center rounded-lg border border-line-warm text-ink-muted transition-colors duration-150 hover:bg-white hover:text-ink"
        >
          <X size={11} aria-hidden />
        </button>
      </div>
      {problem ? (
        <p id={errorId} role="alert" className="basis-full text-12 text-error">
          {rangeProblemMessage(problem)}
        </p>
      ) : null}
    </>
  );
}
