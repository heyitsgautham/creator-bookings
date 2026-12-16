import Image from "next/image";
import type { ReactNode } from "react";
import { cx } from "@/ui/cx";

/*
 * The blurred landing page behind every sign-in, reset and profile card. The Figma fills these frames with a
 * screenshot of the landing page and veils it: 3a with white at 80% and a 4 px background blur, every later
 * step with white at 50% and an 18.6 px blur. Figma's blur radius is twice CSS's, so the CSS values are halved.
 */
const VEIL = {
  light: "bg-white/80 backdrop-blur-[2px]",
  frosted: "bg-white/50 backdrop-blur-[9.3px]",
} as const;

export type Veil = keyof typeof VEIL;

/*
 * Where the card's top sits in each Figma frame at 960 px tall, kept as an offset from the viewport's centre so
 * an error row grows the card downward instead of moving it. 16 px is the floor on short screens.
 */
const CARD_TOP = {
  "sign-in": "pt-[max(16px,calc(50dvh-306px))]",
  "sign-in-phone": "pt-[max(16px,calc(50dvh-218px))]",
  password: "pt-[max(16px,calc(50dvh-229px))]",
  "create-password": "pt-[max(16px,calc(50dvh-213px))]",
  otp: "pt-[max(16px,calc(50dvh-193px))]",
  profile: "pt-[max(16px,calc(50dvh-258px))]",
} as const;

export type CardTop = keyof typeof CARD_TOP;

export function AuthScene({ veil, top, children }: { veil: Veil; top: CardTop; children: ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh">
      <div aria-hidden className="fixed inset-0 bg-white">
        {/* Preloaded from the head, so the page never paints its card over a bare white backdrop. */}
        <Image src="/auth/landing-backdrop.png" alt="" fill preload sizes="100vw" className="object-cover object-center" />
        <div className={cx("absolute inset-0 transition-[background-color,backdrop-filter] duration-300 ease-out", VEIL[veil])} />
      </div>
      <main className={cx("relative flex min-h-dvh flex-col items-center px-4 pb-4", CARD_TOP[top])}>{children}</main>
    </div>
  );
}

/** The white auth card from 3a to 3e: 560 wide, 24 px corners, a 1 px inside stroke and a soft shadow. */
export function AuthCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cx("w-full max-w-[560px] rounded-3xl border border-line bg-white shadow-card", className)}>
      {children}
    </section>
  );
}
