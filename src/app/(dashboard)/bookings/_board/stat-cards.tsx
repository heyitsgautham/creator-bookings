import { Broadcast, TrendUp } from "@phosphor-icons/react/ssr";

/*
 * The four totals C1 draws above the lists. They count live streams and calls across features this demo does
 * not build, so they show the Figma's figures as drawn rather than a partial count that would read as wrong.
 */
const STATS = ["Total live streams", "Total video calls", "Total audio calls", "Total bookings"] as const;

export function StatCards() {
  return (
    <section aria-label="Totals" className="flex flex-col gap-6 lg:max-w-[1093px]">
      <ul className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4">
        {STATS.map((label) => (
          <li
            key={label}
            className="flex w-[255px] shrink-0 snap-start flex-col gap-5 rounded-[7px] border border-line-soft bg-white px-2.5 pt-2.5 pb-4 sm:w-auto lg:h-[134px] lg:pb-0"
          >
            <div className="flex min-h-16 gap-[5px] rounded-sm bg-surface-stat p-1.5">
              <span className="grid size-[19px] shrink-0 place-items-center rounded-sm bg-surface-stat-icon">
                <Broadcast size={15} weight="light" className="text-stat-icon" aria-hidden />
              </span>
              <p className="flex min-w-0 flex-col gap-[3px]">
                <span className="text-[15px] leading-[21px] text-stat-label">{label}</span>
                <span className="text-18 leading-5 font-semibold text-black">1,000</span>
              </p>
            </div>
            <p className="flex items-center gap-1 text-16 leading-[22.4px]">
              <span className="grid size-[21px] shrink-0 place-items-center">
                <TrendUp size={17} weight="light" className="text-trend" aria-hidden />
              </span>
              <span>
                <span className="font-medium text-trend">+12</span> <span className="text-stat-muted">from last week</span>
              </span>
            </p>
          </li>
        ))}
      </ul>
      <hr className="-mt-px border-line-soft" />
    </section>
  );
}
