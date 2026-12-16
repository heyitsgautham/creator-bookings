import {
  BookOpen,
  Calendar,
  ChartBar,
  ChatCircleDots,
  Handshake,
  House,
  Images,
  Lightning,
  Wallet,
  type Icon,
} from "@phosphor-icons/react";

export type NavItem = { href: `/${string}`; label: string; icon: Icon; badge?: number };
export type NavGroup = { label: string; items: NavItem[] };

/** The sidebar from C1, in the order and wording drawn. */
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "OVERVIEW",
    items: [
      { href: "/home", label: "Home", icon: House },
      { href: "/bookings", label: "Bookings", icon: Calendar },
      { href: "/messages", label: "Messages", icon: ChatCircleDots },
      { href: "/analytics", label: "Analytics", icon: ChartBar },
    ],
  },
  {
    label: "MAIN",
    items: [
      { href: "/brands", label: "Brands & Work", icon: Handshake, badge: 3 },
      { href: "/dm-automation", label: "DM Automation", icon: Lightning },
      { href: "/scheduling-posts", label: "Scheduling Posts", icon: Images },
    ],
  },
  {
    label: "MORE",
    items: [
      { href: "/wallet", label: "Wallet & Earnings", icon: Wallet },
      { href: "/learn", label: "Learn & Earn", icon: BookOpen },
    ],
  },
];
