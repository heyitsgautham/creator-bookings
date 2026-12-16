"use client";

import { useId } from "react";
import {
  WEBSITE_COLOR_LOOKS,
  WEBSITE_COLORS,
  WEBSITE_FONT_LABELS,
  WEBSITE_FONTS,
  type WebsiteColor,
  type WebsiteFont,
} from "@/domain/website";
import { cx } from "@/ui/cx";

/** Each website font as a Tailwind family, with the line height the Figma sets its "Aa" sample in. */
export const FONT_CLASS: Record<WebsiteFont, { family: string; sample: string }> = {
  geist: { family: "font-sans", sample: "leading-[23.4px]" },
  figtree: { family: "font-figtree", sample: "leading-[22px]" },
  "dm-sans": { family: "font-dm-sans", sample: "leading-[23.4px]" },
  urbanist: { family: "font-urbanist", sample: "leading-[22px]" },
};

type LookPickerProps = {
  color: WebsiteColor;
  font: WebsiteFont;
  onColor: (color: WebsiteColor) => void;
  onFont: (font: WebsiteFont) => void;
  className?: string;
};

/** "Make it yours" on 3g: four colour swatches and four fonts, each a native radio group. */
export function LookPicker({ color, font, onColor, onFont, className }: LookPickerProps) {
  const headingId = useId();
  const colorLabelId = useId();
  const fontLabelId = useId();
  const groupName = useId();

  return (
    <section aria-labelledby={headingId} className={cx("flex flex-col gap-6 rounded-2xl border border-line bg-white p-7 shadow-raised", className)}>
      <h2 id={headingId} className="font-inter text-20 leading-[24.2px] font-bold text-ink-soft">
        Make it yours
      </h2>
      <p className="font-inter text-13 leading-[15.7px] text-ink-muted">Pick a look for your site. You can change this anytime.</p>

      <p id={colorLabelId} className="font-inter text-13 leading-[15.7px] font-medium text-ink-muted">
        Color
      </p>
      <div role="radiogroup" aria-labelledby={colorLabelId} className="flex gap-4">
        {WEBSITE_COLORS.map((option) => {
          const look = WEBSITE_COLOR_LOOKS[option];
          const selected = option === color;
          return (
            <label key={option} className="group flex w-12 flex-col items-center gap-1.5">
              <input
                type="radio"
                name={`${groupName}-color`}
                value={option}
                checked={selected}
                onChange={() => onColor(option)}
                className="peer sr-only"
              />
              <span
                className={cx(
                  "grid size-12 place-items-center rounded-full transition-shadow duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-purple",
                  selected ? "shadow-[inset_0_0_0_2px_var(--color-ink-field)]" : "group-hover:shadow-[inset_0_0_0_2px_var(--color-line)]",
                )}
              >
                <span className="size-9 rounded-full" style={{ backgroundColor: look.accent }} />
              </span>
              <span className="font-inter text-11 leading-[13.3px] text-ink-subtle">{look.label}</span>
            </label>
          );
        })}
      </div>

      <p id={fontLabelId} className="font-inter text-13 leading-[15.7px] font-medium text-ink-muted">
        Font
      </p>
      <div role="radiogroup" aria-labelledby={fontLabelId} className="flex flex-col gap-2.5">
        {WEBSITE_FONTS.map((option) => {
          const selected = option === font;
          return (
            <label
              key={option}
              className={cx(
                "flex items-center gap-3 rounded-[10px] bg-surface-stone px-3.5 py-2.5 transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-purple",
                selected ? "border-[1.5px] border-ink-field" : "border border-line hover:border-line-strong",
              )}
            >
              <input
                type="radio"
                name={`${groupName}-font`}
                value={option}
                checked={selected}
                onChange={() => onFont(option)}
                className="sr-only"
              />
              <span aria-hidden className={cx("text-18 text-ink-soft", FONT_CLASS[option].family, FONT_CLASS[option].sample)}>
                Aa
              </span>
              <span className="font-inter text-13 leading-[15.7px] text-ink-soft">{WEBSITE_FONT_LABELS[option]}</span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
