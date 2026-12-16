"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** The sample site is authored 1440 px wide and drawn 791 px wide on 3g. */
const SITE_WIDTH = 1440;
const FIGMA_SCALE = 791 / SITE_WIDTH;
/* The Figma's scrollbar: a 51 px thumb 5 px inside a 9 px track. */
const THUMB = { height: 51, inset: 5 } as const;

/**
 * The browser window around the website preview on 3g: traffic lights, the creator's address, and a scrolling
 * viewport that scales the 1440 px site to whatever width the window has, with the Figma's thin scrollbar.
 */
export function BrowserFrame({ address, children }: { address: string; children: ReactNode }) {
  const viewport = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(FIGMA_SCALE);
  const [thumbTop, setThumbTop] = useState<number>(THUMB.inset);

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setScale(element.clientWidth / SITE_WIDTH));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function onScroll() {
    const element = viewport.current;
    if (!element) return;
    const travel = element.scrollHeight - element.clientHeight;
    const room = element.clientHeight - THUMB.height - THUMB.inset * 2;
    setThumbTop(THUMB.inset + (travel > 0 ? (element.scrollTop / travel) * room : 0));
  }

  return (
    <div className="flex h-[763px] max-h-[60dvh] min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-browser lg:max-h-none">
      <div className="flex h-11 shrink-0 items-center gap-2 bg-surface-stone pl-4">
        <span aria-hidden className="size-2 rounded-full bg-browser-dot" />
        <span aria-hidden className="size-2 rounded-full bg-browser-dot" />
        <span aria-hidden className="size-2 rounded-full bg-browser-dot" />
        <span className="min-w-0 truncate rounded-full bg-white px-3 py-[5px] font-inter text-12 leading-[14.5px] text-ink-subtle">
          {address}
        </span>
      </div>
      <div className="flex min-h-0 flex-1">
        {/* The Figma's page frame is 700 px tall inside 719 px of white, so the site stops 19 px above the edge. */}
        <div
          ref={viewport}
          onScroll={onScroll}
          tabIndex={0}
          role="region"
          aria-label="Website preview"
          className="mb-[19px] min-w-0 flex-1 overflow-x-hidden overflow-y-auto [scrollbar-width:none] focus-visible:outline-offset-[-2px] [&::-webkit-scrollbar]:hidden"
        >
          <div style={{ zoom: scale }}>{children}</div>
        </div>
        <div aria-hidden className="relative w-[9px] shrink-0 rounded-full bg-lofi-block">
          <span className="absolute left-px w-[7px] rounded-full bg-ink-faint" style={{ top: thumbTop, height: THUMB.height }} />
        </div>
      </div>
    </div>
  );
}
