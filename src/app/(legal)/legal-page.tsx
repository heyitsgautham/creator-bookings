import Link from "next/link";

/** Plain policy page in the app's type and colours. Google's OAuth consent screen links here. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-[640px] px-4 py-16 font-sans text-ink-soft sm:px-6">
      <Link href="/" className="text-14 text-ink-muted underline-offset-4 hover:underline">
        Creators.app
      </Link>
      <h1 className="mt-6 text-[28px] leading-9 font-semibold text-ink">{title}</h1>
      <div className="mt-6 flex flex-col gap-4 text-16 leading-6">{children}</div>
    </main>
  );
}
