import Image from "next/image";
import { initials } from "@/domain/person";
import { cx } from "./cx";

/*
 * Two avatar families in the Figma. "account" is the creator's own: a #2b2b2b circle with two Manrope
 * initials. "person" is a fan or contact: one Geist initial on a light or dark circle.
 */
type AvatarProps = {
  name: string;
  src?: string | null;
  size: 24 | 32 | 40 | 52;
  variant: "account" | "person";
  tone?: "light" | "night";
  className?: string;
};

const SIZE = { 24: "size-6", 32: "size-8", 40: "size-10", 52: "size-[52px]" } as const;
const PERSON_TEXT = { 24: "text-13", 32: "text-13", 40: "text-15", 52: "text-20 leading-[26px]" } as const;

export function Avatar({ name, src = null, size, variant, tone = "light", className }: AvatarProps) {
  const letters = variant === "account" ? initials(name) : initials(name).slice(0, 1);
  return (
    <span
      className={cx(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-semibold select-none",
        SIZE[size],
        variant === "account"
          ? "bg-avatar font-manrope text-12 leading-[16.4px] tracking-avatar text-white"
          : cx(PERSON_TEXT[size], tone === "night" ? "bg-night-raised text-white" : "bg-surface-cool text-ink-soft"),
        className,
      )}
    >
      {src ? (
        <Image src={src} alt="" fill sizes={`${size}px`} unoptimized className="object-cover" />
      ) : (
        <span aria-hidden>{letters}</span>
      )}
      <span className="sr-only">{name}</span>
    </span>
  );
}
