import { cx } from "./cx";

export type ButtonVariant = "primary" | "purple" | "secondary" | "danger" | "danger-outline" | "ghost" | "social";
/** lg is the 48 px auth and profile CTA, md the 40 px page action, sm the 33 px card action, icon the 34 px square. */
export type ButtonSize = "lg" | "md" | "sm" | "icon";

export type ButtonStyle = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** The profile card sets its buttons in Inter 500; everything else is Geist 600. */
  typeface?: "geist" | "inter";
  shape?: "rounded" | "pill";
  fullWidth?: boolean;
  loading?: boolean;
};

const BORDERED: ReadonlySet<ButtonVariant> = new Set(["secondary", "danger-outline", "social"]);

/* Figma sizes outline buttons 2 px taller than filled ones, because their inside stroke counts toward layout. */
const HEIGHT: Record<ButtonSize, { filled: string; bordered: string }> = {
  lg: { filled: "h-12", bordered: "h-12" },
  md: { filled: "h-10", bordered: "h-[42px]" },
  sm: { filled: "h-[33px]", bordered: "h-[35px]" },
  icon: { filled: "size-[34px]", bordered: "size-[34px]" },
};

const SIZE: Record<ButtonSize, string> = {
  lg: "px-6 text-16 rounded-lg",
  md: "px-[18px] text-14 rounded-button",
  sm: "px-[14px] text-13 rounded-button",
  icon: "text-16 rounded-lg",
};

/** The icon size each button size draws, for the leadingIcon element. */
export const BUTTON_ICON_SIZE: Record<ButtonSize, number> = { lg: 20, md: 16, sm: 14, icon: 16 };

const VARIANT: Record<ButtonVariant, string> = {
  primary:
    "bg-ink text-white hover:bg-night-raised active:bg-ink-soft disabled:bg-surface-disabled disabled:text-ink-disabled",
  purple:
    "bg-purple text-white hover:bg-purple-hover active:bg-purple-pressed disabled:bg-surface-disabled disabled:text-ink-disabled",
  secondary:
    "border border-line bg-white text-ink hover:border-line-strong hover:bg-surface-cool active:bg-surface-mist disabled:opacity-50",
  danger:
    "bg-danger-strong text-white hover:bg-danger-strong-hover active:bg-danger-strong-pressed disabled:bg-surface-disabled disabled:text-ink-disabled",
  "danger-outline":
    "border border-danger-strong bg-white text-danger-strong hover:bg-danger-wash active:bg-danger-wash disabled:opacity-50",
  ghost: "text-ink-soft hover:bg-surface-cool active:bg-surface-mist disabled:opacity-50",
  social:
    "border border-line bg-surface-warm text-ink-soft hover:border-line-strong hover:bg-surface-sand active:bg-surface-mist disabled:opacity-50",
};

/* C40 draws a saving primary button as #353241 with its label swapped, and no spinner. */
const LOADING: Record<ButtonVariant, string> = {
  primary: "bg-ink-soft text-white",
  purple: "bg-purple-pressed text-white",
  secondary: "border border-line bg-surface-cool text-ink",
  danger: "bg-danger-strong-pressed text-white",
  "danger-outline": "border border-danger-strong bg-danger-wash text-danger-strong",
  ghost: "bg-surface-cool text-ink-soft",
  social: "border border-line bg-surface-sand text-ink-soft",
};

export function buttonClasses(style: ButtonStyle & { className?: string }): string {
  const variant = style.variant ?? "primary";
  const size = style.size ?? "md";
  const height = HEIGHT[size][BORDERED.has(variant) ? "bordered" : "filled"];
  return cx(
    "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap",
    "transition-[background-color,border-color,color,scale] duration-150 ease-out",
    "active:scale-[0.98] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:active:scale-100",
    style.typeface === "inter" ? "font-inter font-medium" : "font-sans font-semibold",
    height,
    SIZE[size],
    style.shape === "pill" && "rounded-full",
    style.fullWidth && "w-full",
    style.loading ? cx(LOADING[variant], "cursor-progress active:scale-100") : VARIANT[variant],
    style.className,
  );
}
