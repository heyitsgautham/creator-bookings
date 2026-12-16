import { Check } from "@phosphor-icons/react/ssr";
import type { InputHTMLAttributes } from "react";
import { cx } from "./cx";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "className"> & {
  /** 20 on the weekly hours rows, 18 in popovers and the decline modal. */
  size?: 18 | 20;
};

/**
 * A native checkbox drawn as the Figma box: ink with a white check when on, a sand stroke when off.
 * The input itself is a transparent 24 px square over the smaller drawn box, so it is easy to hit on a phone
 * while the box keeps its drawn size and its place in the layout.
 * Wrap it in a label with its text so the whole row toggles it.
 */
export function Checkbox({ size = 20, ...input }: CheckboxProps) {
  return (
    <span className={cx("relative inline-grid shrink-0 place-items-center", size === 20 ? "size-5" : "size-[18px]")}>
      <input
        {...input}
        type="checkbox"
        className={cx(
          "peer absolute appearance-none rounded-checkbox outline-none disabled:cursor-not-allowed",
          size === 20 ? "-inset-0.5" : "-inset-[3px]",
        )}
      />
      <span
        aria-hidden
        className={cx(
          "pointer-events-none size-full rounded-checkbox bg-white transition-[background-color,box-shadow] duration-150",
          size === 20 ? "shadow-[inset_0_0_0_1.5px_var(--color-line-sand)]" : "shadow-[inset_0_0_0_1px_var(--color-line-sand)]",
          "peer-hover:shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]",
          "peer-checked:bg-ink peer-checked:shadow-none peer-checked:peer-hover:bg-night-raised",
          "peer-disabled:opacity-50",
          "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple",
        )}
      />
      <Check
        size={size === 20 ? 13 : 12}
        className="pointer-events-none absolute hidden text-white peer-checked:block"
        aria-hidden
      />
    </span>
  );
}
