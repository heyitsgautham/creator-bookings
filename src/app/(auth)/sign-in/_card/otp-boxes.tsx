"use client";

import { useRef, type KeyboardEvent } from "react";
import { enterDigits, eraseDigit, type OtpDigits, type OtpEdit } from "@/domain/otp-digits";
import { cx } from "@/ui/cx";

type OtpBoxesProps = {
  digits: OtpDigits;
  onChange: (digits: OtpDigits) => void;
  invalid: boolean;
  labelledBy: string;
  describedBy?: string;
};

/**
 * The six code boxes on 3e. Typing moves to the next box, Backspace goes back, a pasted or autofilled code
 * fills every box, and the arrow keys move between boxes. Mobile shows the number pad.
 */
export function OtpBoxes({ digits, onChange, invalid, labelledBy, describedBy }: OtpBoxesProps) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  function apply(edit: OtpEdit) {
    onChange(edit.digits);
    const box = boxes.current[edit.focus];
    box?.focus();
    box?.select();
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>, index: number) {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (event.key === "Backspace") {
      event.preventDefault();
      apply(eraseDigit(digits, index));
    } else if (move !== undefined) {
      event.preventDefault();
      apply({ digits, focus: Math.min(Math.max(index + move, 0), digits.length - 1) });
    }
  }

  return (
    <div role="group" aria-labelledby={labelledBy} aria-describedby={describedBy} className="flex justify-between gap-2">
      {digits.map((digit, index) => (
        <input
          // The boxes never reorder, so the index is their identity.
          key={index}
          ref={(element) => {
            boxes.current[index] = element;
          }}
          value={digit}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          autoFocus={index === 0}
          aria-label={`Digit ${index + 1} of ${digits.length}`}
          aria-invalid={invalid || undefined}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const typed = event.target.value;
            // A box that already held a digit and lost its selection reports both; keep the new one.
            const fresh = digit !== "" && typed.length === 2 ? typed.replace(digit, "") : typed;
            apply(enterDigits(digits, index, fresh));
          }}
          onPaste={(event) => {
            event.preventDefault();
            apply(enterDigits(digits, index, event.clipboardData.getData("text")));
          }}
          onKeyDown={(event) => onKeyDown(event, index)}
          className={cx(
            "aspect-square w-full max-w-14 min-w-0 rounded-lg bg-white text-center font-inter text-20 leading-[24.2px] font-medium caret-ink outline-none transition-shadow duration-150",
            invalid
              ? "text-error shadow-[inset_0_0_0_1.5px_var(--color-error)]"
              : "text-ink-field shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus:shadow-[inset_0_0_0_1.5px_var(--color-ink)]",
          )}
        />
      ))}
    </div>
  );
}
