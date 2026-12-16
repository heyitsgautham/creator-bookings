import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { buttonClasses, type ButtonStyle } from "./button-styles";

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, "className"> &
  Omit<ButtonStyle, "loading"> & { leadingIcon?: ReactNode; className?: string; children: ReactNode };

/** A link styled as a button, for actions that navigate, such as "Manage availability & Pricing". */
export function ButtonLink({
  variant,
  size,
  typeface,
  shape,
  fullWidth,
  leadingIcon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link {...rest} className={buttonClasses({ variant, size, typeface, shape, fullWidth, className })}>
      {leadingIcon}
      {children}
    </Link>
  );
}
