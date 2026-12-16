"use client";

import { CaretDown, Check } from "@phosphor-icons/react";
import type { KeyboardEvent, ReactNode } from "react";
import { cx } from "./cx";
import { moveFocus, Popover, usePopover, type Placement } from "./popover";

const OPTION_SELECTOR = '[role="option"]:not([aria-disabled="true"])';

export type SelectOption<Value extends string | number> = {
  value: Value;
  label: string;
  disabled?: boolean;
  /** A note on a disabled option, like "In use" in the C25 time list. */
  hint?: string;
};

/*
 * "outline" is the C25 time field, which turns ink while open. Its stroke counts toward its size, as in C25, so
 * the 1 px stroke adds a pixel each side and the open field's 1.5 px stroke half a pixel more.
 * "soft" is the C5 booking-rule select. "pill" is the C5 time zone picker, which also takes a leading icon.
 */
const TRIGGER = {
  outline:
    "gap-1.5 rounded-lg px-[11px] text-ink bg-white py-2 aria-expanded:px-[11.5px] aria-expanded:py-[8.5px] shadow-[inset_0_0_0_1px_var(--color-line-warm)] hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)] aria-expanded:shadow-[inset_0_0_0_1.5px_var(--color-ink)] aria-expanded:hover:shadow-[inset_0_0_0_1.5px_var(--color-ink)]",
  soft: "gap-1.5 rounded-lg px-2.5 text-ink bg-surface-cool py-[7px] hover:bg-surface-mist aria-expanded:bg-surface-mist",
  pill: "gap-2 rounded-button border border-line px-3.5 py-2.5 text-ink-soft bg-white hover:border-line-strong aria-expanded:border-line-strong",
} as const;

const CARET_SIZE: Record<keyof typeof TRIGGER, number> = { outline: 11, soft: 11, pill: 12 };

const CONTEXT_ROWS = 2;

/** Scrolls a long list so the chosen option opens with two options above it, as the C25 time list does. */
function showWithContext(option: HTMLElement) {
  const list = option.parentElement;
  if (!list || list.scrollHeight <= list.clientHeight) return;
  const rowGap = parseFloat(getComputedStyle(list).rowGap) || 0;
  list.scrollTop = option.offsetTop - list.offsetTop - CONTEXT_ROWS * (option.offsetHeight + rowGap);
}

type SelectProps<Value extends string | number> = {
  /** Names the trigger and the list for screen readers. */
  label: string;
  value: Value;
  options: readonly SelectOption<Value>[];
  onChange: (value: Value) => void;
  variant?: keyof typeof TRIGGER;
  placement?: Placement;
  offset?: number;
  /** Text under the options, like "Times already in your hours are greyed out." */
  footer?: ReactNode;
  /** Tailwind width class for the list, such as w-[190px]. */
  listWidthClass?: string;
  /** Drawn before the value, like the globe on the time zone pill. */
  leadingIcon?: ReactNode;
};

/** A dropdown of options with listbox semantics: arrow keys move, Enter or Space picks, Escape closes. */
export function Select<Value extends string | number>({
  label,
  value,
  options,
  onChange,
  variant = "outline",
  placement = "bottom-start",
  offset = 6,
  footer,
  listWidthClass = "w-[190px]",
  leadingIcon,
}: SelectProps<Value>) {
  const popover = usePopover();
  const selected = options.find((option) => option.value === value);

  const openWithKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    document.getElementById(popover.id)?.showPopover();
  };

  return (
    <>
      <button
        type="button"
        {...popover.triggerProps}
        aria-haspopup="listbox"
        aria-label={`${label}: ${selected?.label ?? "none"}`}
        onKeyDown={openWithKeys}
        className={cx(
          "inline-flex items-center text-13 font-medium transition-[background-color,box-shadow] duration-150",
          // Figma rounds a hugging box up to a whole pixel; calc-size() does the same where browsers know it.
          "[width:calc-size(fit-content,round(up,size,1px))]",
          TRIGGER[variant],
        )}
      >
        {leadingIcon}
        {selected?.label ?? "Choose"}
        <CaretDown size={CARET_SIZE[variant]} aria-hidden className="shrink-0 text-ink-faint" />
      </button>
      <Popover
        state={popover}
        role="listbox"
        label={label}
        placement={placement}
        offset={offset}
        onOpened={(panel) => {
          const option =
            panel.querySelector<HTMLElement>('[aria-selected="true"]') ?? panel.querySelector<HTMLElement>(OPTION_SELECTOR);
          option?.focus({ preventScroll: true });
          if (option) showWithContext(option);
        }}
      >
        <div
          onKeyDown={(event) => {
            if (event.key === "Tab") {
              popover.close();
              return;
            }
            if (moveFocus(event.currentTarget, OPTION_SELECTOR, event.key)) event.preventDefault();
          }}
          className={cx(
            "flex flex-col gap-0.5 rounded-button border border-line-warm bg-white px-1.5 pt-1.5 pb-2.5 shadow-popover",
            listWidthClass,
          )}
        >
          <div className="flex max-h-[196px] flex-col gap-0.5 overflow-y-auto overscroll-contain">
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  onClick={() => {
                    if (option.disabled) return;
                    onChange(option.value);
                    popover.close();
                  }}
                  className={cx(
                    "flex min-h-[31px] w-full shrink-0 items-center rounded-md px-2.5 py-[7px] text-left text-13 outline-none transition-colors",
                    option.disabled
                      ? "cursor-not-allowed text-ink-dim"
                      : isSelected
                        ? "bg-surface-sand font-semibold text-ink"
                        : "text-ink hover:bg-surface-cool focus-visible:bg-surface-cool",
                  )}
                >
                  <span className="min-w-0 flex-1">{option.label}</span>
                  {isSelected ? <Check size={12} aria-hidden className="shrink-0" /> : null}
                  {option.disabled && option.hint ? <span className="text-10 font-medium">{option.hint}</span> : null}
                </button>
              );
            })}
          </div>
          {footer ? (
            <>
              <div className="h-px shrink-0 bg-line-warm" />
              <div className="text-11 leading-[14px] text-ink-faint">{footer}</div>
            </>
          ) : null}
        </div>
      </Popover>
    </>
  );
}
