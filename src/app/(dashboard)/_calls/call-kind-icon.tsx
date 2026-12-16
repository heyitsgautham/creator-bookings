import { Phone, VideoCamera } from "@phosphor-icons/react/ssr";
import type { CallKind } from "@/domain/call";

/** The video camera or phone the Figma draws beside a call, sized and coloured by the caller. */
export function CallKindIcon({ kind, size, className }: { kind: CallKind; size: number; className?: string }) {
  const Icon = kind === "video" ? VideoCamera : Phone;
  return <Icon size={size} className={className} aria-hidden />;
}
