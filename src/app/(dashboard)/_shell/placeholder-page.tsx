import type { ReactNode } from "react";

const STAT_CARDS = 4;
const LIST_LINES = [320, 220, 320, 220, 320, 220];

function Bar({ width, height, tone }: { width: number; height: 10 | 22; tone: "strong" | "soft" }) {
  return (
    <span
      className={tone === "strong" ? "block shrink-0 bg-line-sand" : "block shrink-0 bg-line"}
      style={{ width, height, borderRadius: height === 10 ? 5 : 6, maxWidth: "100%" }}
    />
  );
}

/** The grey placeholder dashboard from C51, under a real heading. */
export function PlaceholderPage({ title, subtitle }: { title: ReactNode; subtitle: string }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-24 font-semibold text-ink">{title}</h1>
      <p className="text-14 text-ink-muted">{subtitle}</p>
      <div aria-hidden className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: STAT_CARDS }, (_, index) => (
            <div key={index} className="flex h-[110px] flex-col gap-2.5 rounded-card border border-line bg-white p-5">
              <Bar width={90} height={10} tone="strong" />
              <Bar width={60} height={22} tone="soft" />
            </div>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1].map((card) => (
            <div key={card} className="flex h-[380px] flex-col gap-3 overflow-hidden rounded-card border border-line bg-white p-5">
              {LIST_LINES.map((width, index) => (
                <Bar key={index} width={width} height={10} tone={index === 0 ? "strong" : "soft"} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
