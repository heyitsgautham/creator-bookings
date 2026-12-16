import { CaretRight, Sparkle } from "@phosphor-icons/react/ssr";
import Link from "next/link";

/** The brand-agent card under the next call. "View all" opens Brands & Work, where those conversations live. */
export function AiBanner() {
  return (
    <aside className="flex min-h-[60px] items-center gap-3 rounded-xl border border-line px-4 py-3">
      <Sparkle size={16} className="shrink-0 text-ink" aria-hidden />
      <p className="min-w-0 flex-1 text-13 font-medium text-ink">Your AI agent spoke with 2 brands — Zomato and Lenskart</p>
      <Link
        href="/brands"
        className="-m-1 flex shrink-0 items-center gap-1 rounded-md p-1 text-13 font-semibold text-ink transition-colors hover:bg-surface-cool"
      >
        View all
        <CaretRight size={12} aria-hidden />
      </Link>
    </aside>
  );
}
