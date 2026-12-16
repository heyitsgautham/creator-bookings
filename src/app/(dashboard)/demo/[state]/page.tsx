import { ClockCountdown } from "@phosphor-icons/react/ssr";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { DEMO_STATE_IDS, parseDemoState, type DemoState } from "@/domain/demo-state";
import { requireCreator } from "@/server/session";
import { ButtonLink } from "@/ui/button-link";
import { confirmDemoState } from "./actions";
import { ConfirmButton } from "./confirm-button";

export const metadata: Metadata = { title: "Demo state" };

export function generateStaticParams() {
  return DEMO_STATE_IDS.map((state) => ({ state }));
}

const COPY: Record<DemoState, { frames: string; question: string; outcome: string }> = {
  c1: {
    frames: "C1",
    question: "Move Kabir’s call back to 2h 15m from now?",
    outcome: "Bookings shows the next call counting down to its start.",
  },
  c48: {
    frames: "C48 · C51",
    question: "Move Kabir’s call to start in 8 minutes?",
    outcome: "Bookings opens the join window, and other pages show the coming-up card.",
  },
  c50: {
    frames: "C50 · C51B",
    question: "Move Kabir’s call to have started 2 minutes ago?",
    outcome: "Bookings shows the call live with Join now, and other pages show the call-started card.",
  },
};

/**
 * Where the README's demo links land: /demo/c1, /demo/c48 and /demo/c50. Opening the link only asks, and the
 * button moves the creator's seeded Kabir call, so a link on another site can never change anything.
 */
export default function DemoStatePage({ params }: PageProps<"/demo/[state]">) {
  return (
    <Suspense fallback={<ConfirmCard eyebrow="Demo state" title={<span className="invisible">Loading</span>} />}>
      <DemoStateQuestion params={params} />
    </Suspense>
  );
}

async function DemoStateQuestion({ params }: Pick<PageProps<"/demo/[state]">, "params">) {
  const state = parseDemoState((await params).state);
  if (state === null) notFound();
  await requireCreator();
  const copy = COPY[state];

  return (
    <ConfirmCard eyebrow={`Demo state · ${copy.frames}`} title={copy.question}>
      <p className="text-14 leading-[21px] text-ink-muted">
        {copy.outcome} Only your seeded call with Kabir Singh moves. Demo states in the account menu move it again.
      </p>
      <form action={confirmDemoState} className="flex flex-wrap items-center justify-end gap-2.5">
        <input type="hidden" name="state" value={state} />
        <ButtonLink href="/bookings" variant="secondary" size="md">
          Not now
        </ButtonLink>
        <ConfirmButton>Move the call</ConfirmButton>
      </form>
    </ConfirmCard>
  );
}

function ConfirmCard({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section
      aria-labelledby="demo-state-title"
      className="mx-auto flex w-full max-w-[560px] flex-col gap-[18px] rounded-[18px] border border-line bg-white p-6 shadow-popover sm:mt-16 sm:p-7"
    >
      <div className="flex items-start gap-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-cool text-ink-soft">
          <ClockCountdown size={20} aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-11 font-semibold tracking-caps text-ink-muted uppercase">{eyebrow}</p>
          <h1 id="demo-state-title" className="text-19 leading-[24.7px] font-semibold text-ink">
            {title}
          </h1>
        </div>
      </div>
      {children}
    </section>
  );
}
