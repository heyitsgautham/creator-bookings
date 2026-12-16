/** The colour and font pickers on "Here's your website" (3g), in the order drawn. */
export const WEBSITE_COLORS = ["purple", "charcoal", "orange", "red"] as const;
export type WebsiteColor = (typeof WEBSITE_COLORS)[number];

export const WEBSITE_FONTS = ["geist", "figtree", "dm-sans", "urbanist"] as const;
export type WebsiteFont = (typeof WEBSITE_FONTS)[number];

/** Each colour's name and the accent its site's buttons, ring and banner take, as the 3g swatches draw them. */
export const WEBSITE_COLOR_LOOKS: Record<WebsiteColor, { label: string; accent: string }> = {
  purple: { label: "Purple", accent: "#592eff" },
  charcoal: { label: "Charcoal", accent: "#000100" },
  orange: { label: "Orange", accent: "#ff4d00" },
  red: { label: "Red", accent: "#e9281f" },
};

export const WEBSITE_FONT_LABELS: Record<WebsiteFont, string> = {
  geist: "Geist",
  figtree: "Figtree",
  "dm-sans": "DM Sans",
  urbanist: "Urbanist",
};

/** The public address shown in the sidebar and the profile preview. */
export function websiteUrl(username: string): string {
  return `creators.app/${username}`;
}

/** Where fans book calls, a separate short domain the Figma draws on the booking-link pill and card. */
export function bookingPageUrl(username: string): string {
  return `creator.link/${username}`;
}
