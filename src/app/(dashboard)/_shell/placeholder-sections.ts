/** Sidebar pages the Figma never draws. Each shows the grey placeholder from C51. */
export const PLACEHOLDER_SECTIONS = {
  messages: "Messages",
  analytics: "Analytics",
  brands: "Brands & Work",
  "dm-automation": "DM Automation",
  "scheduling-posts": "Scheduling Posts",
  wallet: "Wallet & Earnings",
  learn: "Learn & Earn",
} as const;

export type PlaceholderSection = keyof typeof PLACEHOLDER_SECTIONS;

export function parsePlaceholderSection(value: string): PlaceholderSection | null {
  return Object.hasOwn(PLACEHOLDER_SECTIONS, value) ? (value as PlaceholderSection) : null;
}
