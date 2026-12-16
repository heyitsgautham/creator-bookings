import { Check } from "@phosphor-icons/react/ssr";
import type { InputHTMLAttributes } from "react";
import { cx } from "./cx";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size" | "className"> & {
  /** 20 on the weekly hours rows, 18 in popovers and the decline modal. */
  size?: 18 | 20;
};

/**
 * A native checkbox drawn as the Figma box: ink with a white check when on, a sand stroke when off.
 * Wrap it in a label with its text so the whole row toggles it.
 */
export function Checkbox({ size = 20, ...input }: CheckboxProps) {
  return (
    <span className="relative inline-grid shrink-0 place-items-center">
      <input
        {...input}
        type="checkbox"
        className={cx(
          "peer appearance-none rounded-checkbox bg-white transition-[background-color,box-shadow] duration-150",
          size === 20
            ? "size-5 shadow-[inset_0_0_0_1.5px_var(--color-line-sand)]"
            : "size-[18px] shadow-[inset_0_0_0_1px_var(--color-line-sand)]",
          "hover:shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]",
          "checked:bg-ink checked:shadow-none checked:hover:bg-night-raised",
          "disabled:cursor-not-allowed disabled:opacity-50",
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
