"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/ui/pill";
import { cx } from "@/ui/cx";
import { NAV_GROUPS } from "./nav";

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="flex flex-col gap-0.5">
          <p className="pt-1 pb-1.5 pl-2.5 text-12 leading-4 text-ink-subtle">{group.label}</p>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              const ItemIcon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cx(
                      "flex items-center justify-between gap-2.5 rounded-lg px-2.5 transition-colors duration-150",
                      active
                        ? "h-11 border border-line bg-white"
                        : "h-[42px] hover:bg-white/70 active:bg-white",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <ItemIcon size={16} className="shrink-0 text-ink-muted" aria-hidden />
                      <span className="truncate text-16 text-ink-soft">{item.label}</span>
                    </span>
                    {item.badge ? (
                      <Badge tone="alert" label={`${item.badge} new`}>
                        {item.badge}
                      </Badge>
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
