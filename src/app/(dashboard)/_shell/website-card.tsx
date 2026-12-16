import { CaretRight } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Avatar } from "@/ui/avatar";

/** "YOUR WEBSITE" in the sidebar: the creator's public address, opening the website preview. */
export function WebsiteCard({ fullName, websiteUrl, avatarUrl }: { fullName: string; websiteUrl: string; avatarUrl: string }) {
  return (
    <Link
      href="/onboarding/website"
      aria-label={`Your website, ${websiteUrl}`}
      className="flex h-14 items-center gap-2.5 rounded-xl border border-line bg-white px-[11px] transition-colors duration-150 hover:border-line-strong"
    >
      <Avatar name={fullName} src={avatarUrl} size={32} variant="account" />
      <span className="min-w-0 flex-1 truncate font-manrope text-13 leading-[17.8px] font-medium text-ink-soft">{websiteUrl}</span>
      <CaretRight size={16} className="shrink-0 text-ink-muted" aria-hidden />
    </Link>
  );
}
