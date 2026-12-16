"use client";

import { ArrowLeft } from "@phosphor-icons/react";
import Image from "next/image";
import type { ReactNode } from "react";

/** The 16 px back arrow at the top left of 3b to 3e, with a 32 px hit area that keeps the 16 px row. */
export function BackButton({ onBack }: { onBack: () => void }) {
  return (
    <div className="flex h-4 items-center">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back"
        className="-m-2 grid size-8 place-items-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-surface-cool active:bg-surface-mist"
      >
        <ArrowLeft size={16} aria-hidden />
      </button>
    </div>
  );
}

/** The left-aligned heading pair on 3b to 3e: Geist 500 18/28 over Geist 16/24. */
export function StepHeading({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h1 id={id} className="text-18 leading-7 font-medium text-ink-soft">
        {title}
      </h1>
      <p className="text-16 break-words text-ink-muted">{children}</p>
    </div>
  );
}

/**
 * The circular brand mark above "Welcome to Creators.app". The Figma fills it with a placeholder pattern. It is
 * preloaded from the head so 3a's first paint already has it.
 */
export function BrandMark() {
  return (
    <Image src="/auth/brand-mark.png" alt="" width={72} height={72} preload className="size-[72px] shrink-0 rounded-full object-cover" />
  );
}

export function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <path fill="#4285F4" d="M19.6 10.23c0-.71-.06-1.39-.18-2.05H10v3.87h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.24c1.89-1.74 2.98-4.3 2.98-7.34Z" />
      <path fill="#34A853" d="M10 20c2.7 0 4.96-.9 6.62-2.43l-3.24-2.51c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H1.07v2.59A10 10 0 0 0 10 20Z" />
      <path fill="#FBBC05" d="M4.41 11.9A6 6 0 0 1 4.1 10c0-.66.11-1.3.31-1.9V5.51H1.07A10 10 0 0 0 0 10c0 1.61.39 3.14 1.07 4.49l3.34-2.59Z" />
      <path fill="#EA4335" d="M10 3.98c1.47 0 2.79.5 3.82 1.5l2.87-2.88C14.95.99 12.7 0 10 0A10 10 0 0 0 1.07 5.51l3.34 2.59C5.2 5.74 7.4 3.98 10 3.98Z" />
    </svg>
  );
}

export function AppleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#000000"
        d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09ZM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
      />
    </svg>
  );
}
