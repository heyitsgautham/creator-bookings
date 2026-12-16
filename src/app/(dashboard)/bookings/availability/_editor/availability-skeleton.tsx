/** The page's frame while the creator's hours load: the same header, tabs and card outlines, without data. */
export function AvailabilitySkeleton() {
  return (
    <div aria-busy className="flex flex-col gap-6 lg:-mt-1">
      <span className="h-[17px] w-[77px] rounded-md bg-surface-cool" />
      <div className="flex flex-col gap-1.5">
        <h1 className="text-24 font-semibold text-ink">Availability &amp; pricing</h1>
        <p className="text-14 text-ink-muted">Set when people can book you, and what your calls cost.</p>
      </div>
      <span className="h-[46px] w-[253px] rounded-xl border border-line" />
      <div className="flex flex-col gap-6 xl:flex-row">
        <div className="h-[599px] min-w-0 flex-1 animate-pulse rounded-card border border-line bg-surface-cool/40 motion-reduce:animate-none" />
        <div className="flex flex-col gap-4 xl:w-[360px]">
          <div className="h-[220px] animate-pulse rounded-card border border-line bg-surface-cool/40 motion-reduce:animate-none" />
          <div className="h-[257px] animate-pulse rounded-card border border-line bg-surface-cool/40 motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
