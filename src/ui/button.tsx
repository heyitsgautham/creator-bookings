"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { buttonClasses, type ButtonStyle } from "./button-styles";

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> &
  ButtonStyle & {
    /** An icon element drawn before the label, sized with BUTTON_ICON_SIZE. */
    leadingIcon?: ReactNode;
    className?: string;
    children: ReactNode;
  };

/**
 * One button for every Figma button. While loading it stays focusable and announces itself as busy,
 * but ignores clicks, so a double click never submits twice.
 */
export function Button({
  variant,
  size,
  typeface,
  shape,
  fullWidth,
  loading = false,
  leadingIcon,
  className,
  type = "button",
  onClick,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      aria-busy={loading || undefined}
      aria-disabled={loading || rest["aria-disabled"]}
      onClick={(event) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={buttonClasses({ variant, size, typeface, shape, fullWidth, loading, className })}
    >
      {leadingIcon}
      {children}
    </button>
  );
}
