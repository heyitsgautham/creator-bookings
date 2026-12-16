"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./cx";

export type TabItem<Value extends string> = { value: Value; label: string; icon?: ReactNode };

/** The ids that tie a tab to its panel. Give the panel tabPanelProps(idBase, value). */
export function tabId(idBase: string, value: string): string {
  return `${idBase}-tab-${value}`;
}

export function tabPanelProps(idBase: string, value: string) {
  return { id: `${idBase}-panel-${value}`, role: "tabpanel", "aria-labelledby": tabId(idBase, value), tabIndex: 0 } as const;
}

type TabsProps<Value extends string> = {
  label: string;
  idBase: string;
  items: readonly TabItem<Value>[];
  value: Value;
  /** Called with the tab the creator asked for; the parent decides whether to switch, as C42 asks first. */
  onChange: (value: Value) => void;
};

/** The segmented tabs from C41: the chosen tab is an ink pill inside a stroked track. */
export function Tabs<Value extends string>({ label, idBase, items, value, onChange }: TabsProps<Value>) {
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = items.findIndex((item) => item.value === value);
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % items.length
        : event.key === "ArrowLeft"
          ? (index - 1 + items.length) % items.length
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? items.length - 1
              : -1;
    const target = items[next];
    if (!target) return;
    event.preventDefault();
    onChange(target.value);
    listRef.current?.querySelector<HTMLElement>(`#${CSS.escape(tabId(idBase, target.value))}`)?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="inline-flex gap-1 rounded-xl border border-line bg-white p-1"
    >
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <button
            key={item.value}
            id={tabId(idBase, item.value)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={tabPanelProps(idBase, item.value).id}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.value)}
            className={cx(
              "inline-flex h-9 items-center gap-2 rounded-tab px-[18px] text-14 transition-colors duration-150",
              selected
                ? "bg-ink font-semibold text-white"
                : "font-medium text-ink-muted hover:bg-surface-cool hover:text-ink-soft",
            )}
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
