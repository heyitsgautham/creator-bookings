/** The zones the time zone pill offers, labelled the way C5 labels Asia/Kolkata. */
export const TIME_ZONE_CHOICES = [
  { zone: "Asia/Kolkata", label: "Asia/Kolkata (IST)" },
  { zone: "Asia/Dubai", label: "Asia/Dubai (GST)" },
  { zone: "Asia/Singapore", label: "Asia/Singapore (SGT)" },
  { zone: "Europe/London", label: "Europe/London (UK)" },
  { zone: "America/New_York", label: "America/New_York (ET)" },
  { zone: "America/Los_Angeles", label: "America/Los_Angeles (PT)" },
] as const;

/** The choices, plus the creator's stored zone when it is not one of them. */
export function timeZoneChoices(current: string): { zone: string; label: string }[] {
  const known = TIME_ZONE_CHOICES.some((choice) => choice.zone === current);
  return known ? [...TIME_ZONE_CHOICES] : [{ zone: current, label: current }, ...TIME_ZONE_CHOICES];
}
