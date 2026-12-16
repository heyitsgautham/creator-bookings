"use client";

import { Warning } from "@phosphor-icons/react";
import { useRef } from "react";
import { cx } from "@/ui/cx";

export type PhotoProblem = "missing" | "too-large" | "wrong-type";

const PROBLEM_COPY: Record<PhotoProblem, string> = {
  missing: "A profile photo is required",
  "too-large": "This file is too large. Please use a PNG or JPG under 5MB.",
  "wrong-type": "This file isn't a PNG or JPG. Please use a PNG or JPG under 5MB.",
};

/* The Figma draws the missing-photo warning red and the file warnings in ink. */
const PROBLEM_ICON: Record<PhotoProblem, string> = {
  missing: "text-danger",
  "too-large": "text-ink-soft",
  "wrong-type": "text-ink-soft",
};

/** The empty-avatar person from 3f, drawn on its 45 px grid with the Figma's 3.75 px stroke. */
function PersonGlyph() {
  return (
    <svg width="45" height="45" viewBox="0 0 45 45" fill="none" aria-hidden className="text-lofi-icon">
      <circle cx="22.5" cy="13.2" r="7.4" stroke="currentColor" strokeWidth="3.75" />
      <path
        d="M8.9 39.1V34.8c0-4.3 3.5-7.9 7.9-7.9h11.4c4.4 0 7.9 3.6 7.9 7.9v4.3H8.9Z"
        stroke="currentColor"
        strokeWidth="3.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type AvatarPickerProps = {
  /** The saved photo's URL, or null before one is saved. */
  photo: string | null;
  problem: PhotoProblem | null;
  problemId: string;
  onFile: (file: File) => void;
};

/**
 * The 90 px avatar on 3f. Empty, it shows the person and a "+" badge; with a photo, the photo and "Replace Photo".
 * A missing, oversized or wrong file rings it red and explains below.
 */
export function AvatarPicker({ photo, problem, problemId, onFile }: AvatarPickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const choose = () => input.current?.click();

  return (
    <div className="flex flex-col items-center gap-6">
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      {photo === null ? (
        <button
          type="button"
          onClick={choose}
          aria-label="Add a profile photo"
          aria-describedby={problem === null ? undefined : problemId}
          className="group relative size-[90px] rounded-full"
        >
          <span
            className={cx(
              "grid size-full place-items-center rounded-full bg-lofi-block transition-[filter] duration-150 group-hover:brightness-95",
              problem !== null && "shadow-[inset_0_0_0_2px_var(--color-danger)]",
            )}
          >
            <PersonGlyph />
          </span>
          <span
            aria-hidden
            className="absolute top-[68px] left-[68px] grid size-[22px] place-items-center rounded-full bg-ink-soft font-inter text-14 leading-none font-bold text-white"
          >
            +
          </span>
        </button>
      ) : (
        <div className="flex flex-col items-center gap-1.5">
          <button type="button" onClick={choose} aria-label="Replace your profile photo" className="size-[90px] rounded-full">
            {/* A blob: URL from this browser, which next/image cannot optimise. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" width={85} height={85} className="size-[85px] rounded-full object-cover" />
          </button>
          <button
            type="button"
            onClick={choose}
            tabIndex={-1}
            className="font-inter text-13 leading-[15.7px] font-medium text-ink-muted underline underline-offset-3 transition-colors hover:text-ink-soft"
          >
            Replace Photo
          </button>
        </div>
      )}
      {problem === null ? null : (
        <p id={problemId} role="alert" className="flex items-start gap-1.5 text-center font-inter text-12 leading-[14.5px] text-photo-error">
          <Warning size={16} className={cx("shrink-0", PROBLEM_ICON[problem])} aria-hidden />
          {PROBLEM_COPY[problem]}
        </p>
      )}
    </div>
  );
}
