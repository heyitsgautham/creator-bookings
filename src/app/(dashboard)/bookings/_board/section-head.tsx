import type { ReactNode } from "react";
import { Badge } from "@/ui/pill";

/** "NEEDS YOUR RESPONSE 2" and "UPCOMING 3", with an optional note at the right. */
export function SectionHead({ id, label, count, note }: { id: string; label: string; count: number; note?: ReactNode }) {
  return (
    <div className="flex min-h-[18px] flex-wrap items-center gap-x-2 gap-y-1">
      <h2 id={id} className="text-11 font-semibold tracking-caps text-ink-muted uppercase">
        {label}
      </h2>
      <Badge tone="count" label={`${count} ${count === 1 ? "item" : "items"}`}>
        {count}
      </Badge>
      {note ? <p className="text-12 text-ink-faint sm:ml-auto">{note}</p> : null}
    </div>
  );
}
