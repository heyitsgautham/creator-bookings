import Link from "next/link";

/** The ink square and wordmark at the top of the sidebar. */
export function Brand() {
  return (
    <Link href="/home" className="flex h-6 w-fit items-center gap-2 rounded-md">
      <span className="size-6 rounded-md bg-ink" aria-hidden />
      <span className="text-16 font-semibold text-ink-soft">Creators.app</span>
    </Link>
  );
}
