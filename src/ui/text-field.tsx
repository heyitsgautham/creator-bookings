"use client";

import { Eye, EyeSlash } from "@phosphor-icons/react";
import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";
import { FieldError } from "./field-error";

type Typeface = "geist" | "inter";

/* The space between label, box and error differs per frame: 24 on 3a, 8 on 3b, 12 on 3c, 6 on 3f. */
const GAP = { 6: "gap-1.5", 8: "gap-2", 12: "gap-3", 24: "gap-6" } as const;

const LABEL: Record<Typeface, string> = {
  geist: "font-sans text-16 font-semibold text-ink-soft",
  inter: "font-inter text-13 leading-4 font-medium text-ink-muted",
};

export type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "id" | "size"> & {
  /** Always names the input. Shown above the box unless labelHidden, where a heading already says it. */
  label: string;
  labelHidden?: boolean;
  /** Sits at the right of the label row, like "Use Mobile Number" on 3a. */
  labelAccessory?: ReactNode;
  typeface?: Typeface;
  gap?: keyof typeof GAP;
  error?: string | null;
  /** Inside the box at the right, like the password eye. */
  trailing?: ReactNode;
  /** Below the error, like the username suggestion chips. */
  footer?: ReactNode;
  className?: string;
};

/**
 * The Figma Textfield: 56 px tall, a 1 px inside stroke that turns 1.5 px ink on focus and 1.5 px red on error.
 * The stroke is an inset shadow so the text never shifts when it thickens.
 */
export function TextField({
  label,
  labelHidden = false,
  labelAccessory,
  typeface = "geist",
  gap = 8,
  error = null,
  trailing,
  footer,
  className,
  ...input
}: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const invalid = error !== null && error !== "";

  return (
    <div className={cx("flex flex-col", GAP[gap], className)}>
      {labelHidden ? null : (
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={id} className={LABEL[typeface]}>
            {label}
          </label>
          {labelAccessory}
        </div>
      )}
      <div
        className={cx(
          "flex h-14 items-center gap-3 rounded-lg bg-white px-4 transition-shadow duration-150",
          invalid
            ? "shadow-[inset_0_0_0_1.5px_var(--color-error)]"
            : "shadow-[inset_0_0_0_1px_var(--color-line)] hover:shadow-[inset_0_0_0_1px_var(--color-line-strong)] focus-within:shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:focus-within:shadow-[inset_0_0_0_1.5px_var(--color-ink)]",
          input.disabled && "bg-surface-cool opacity-60",
        )}
      >
        <input
          {...input}
          id={id}
          aria-label={labelHidden ? label : undefined}
          aria-invalid={invalid || undefined}
          aria-describedby={cx(invalid && errorId, input["aria-describedby"]) || undefined}
          className={cx(
            "h-full min-w-0 flex-1 bg-transparent text-16 text-ink-soft outline-none placeholder:text-ink-subtle",
            "disabled:cursor-not-allowed",
            typeface === "inter" ? "font-inter" : "font-sans",
          )}
        />
        {trailing}
      </div>
      {invalid ? <FieldError id={errorId}>{error}</FieldError> : null}
      {footer}
    </div>
  );
}

/** A TextField with the eye toggle from 3b and 3c. */
export function PasswordField(props: Omit<TextFieldProps, "type" | "trailing">) {
  const [visible, setVisible] = useState(false);
  const ToggleIcon = visible ? EyeSlash : Eye;
  return (
    <TextField
      {...props}
      type={visible ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((shown) => !shown)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="-m-2 grid size-9 shrink-0 place-items-center rounded-md text-ink-soft transition-colors hover:bg-surface-cool"
        >
          <ToggleIcon size={20} aria-hidden />
        </button>
      }
    />
  );
}

/** The grey bar holding the email already entered, with "Edit" to go back (3b, 3c). */
export function EmailBar({ email, onEdit }: { email: string; onEdit: () => void }) {
  return (
    <div className="flex h-14 items-center justify-between gap-3 rounded-lg bg-surface-stone px-4">
      <span className="min-w-0 truncate text-16 text-ink-soft">{email}</span>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit email ${email}`}
        className="-mx-2 shrink-0 rounded-md px-2 text-16 font-semibold text-ink underline-offset-4 transition-colors hover:underline"
      >
        Edit
      </button>
    </div>
  );
}
