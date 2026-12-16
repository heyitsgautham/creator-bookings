"use client";

import { createContext, use, useId, type ReactNode } from "react";
import { cx } from "./cx";
import { moveFocus, Popover, type Placement, type PopoverState } from "./popover";

const ITEM_SELECTOR = '[role="menuitem"]:not([aria-disabled="true"])';

/* "default" is the white menu; "danger" is C49, where the whole menu is the red destructive action. */
const SURFACE = {
  default: "border border-line bg-white shadow-popover",
  danger: "border border-line bg-danger shadow-popover",
} as const;

type MenuTone = keyof typeof SURFACE;

const MenuContext = createContext<{ close: () => void; tone: MenuTone } | null>(null);

type MenuProps = {
  state: PopoverState;
  label: string;
  placement?: Placement;
  offset?: number;
  tone?: MenuTone;
  /** Tailwind width class for the panel, such as w-[200px]. */
  widthClass?: string;
  children: ReactNode;
};

/** A menu of actions: arrow keys move, Enter picks, Escape or Tab closes and focus returns to the trigger. */
export function Menu({ state, label, placement = "bottom-end", offset, tone = "default", widthClass = "w-[200px]", children }: MenuProps) {
  return (
    <Popover
      state={state}
      role="menu"
      label={label}
      placement={placement}
      offset={offset}
      onOpened={(panel) => panel.querySelector<HTMLElement>(ITEM_SELECTOR)?.focus()}
    >
      <div
        onKeyDown={(event) => {
          if (event.key === "Tab") {
            state.close();
            return;
          }
          if (moveFocus(event.currentTarget, ITEM_SELECTOR, event.key)) event.preventDefault();
        }}
        className={cx("flex flex-col gap-0.5 rounded-xl p-1.5", SURFACE[tone], widthClass)}
      >
        <MenuContext value={{ close: state.close, tone }}>{children}</MenuContext>
      </div>
    </Popover>
  );
}

type MenuItemProps = {
  onSelect: () => void;
  icon?: ReactNode;
  /** A trailing note, like a keyboard hint or the current state. */
  hint?: string;
  destructive?: boolean;
  disabled?: boolean;
  children: ReactNode;
};

export function MenuItem({ onSelect, icon, hint, destructive = false, disabled = false, children }: MenuItemProps) {
  const menu = use(MenuContext);
  if (!menu) throw new Error("MenuItem must sit inside a Menu");
  const onDanger = menu.tone === "danger";
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      onClick={() => {
        if (disabled) return;
        menu.close();
        onSelect();
      }}
      className={cx(
        "flex min-h-[35px] w-full items-center gap-2.5 rounded-lg px-2.5 py-[9px] text-left text-13 font-medium outline-none transition-colors",
        onDanger
          ? "text-white hover:bg-white/15 focus-visible:bg-white/15"
          : destructive
            ? "text-danger-strong hover:bg-danger-wash focus-visible:bg-danger-wash"
            : "text-ink-soft hover:bg-surface-cool focus-visible:bg-surface-cool",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">{children}</span>
      {hint ? <span className="shrink-0 text-11 text-ink-faint">{hint}</span> : null}
    </button>
  );
}

/** A labelled run of items, like "Demo states". */
export function MenuGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-0.5">
      <p id={id} className="px-2.5 pt-2 pb-1 text-11 font-semibold tracking-eyebrow text-ink-faint uppercase">
        {label}
      </p>
      {children}
    </div>
  );
}

export function MenuSeparator() {
  return <div role="separator" className="mx-1 my-1 h-px bg-line" />;
}
