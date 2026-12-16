import Image from "next/image";
import type { Fan } from "@/domain/call";
import { Avatar } from "@/ui/avatar";

/**
 * The 24 px fan avatar on request cards and upcoming rows. C1 draws a photo on a tinted circle, and the
 * seeded photos are composed that way already; a fan without a photo gets the initial as C48 draws it.
 */
export function FanAvatar({ fan }: { fan: Fan }) {
  if (fan.avatarUrl === null) return <Avatar name={fan.name} size={24} variant="person" />;
  return <Image src={fan.avatarUrl} alt="" width={24} height={24} unoptimized className="size-6 shrink-0 rounded-full" />;
}
