/** A trimmed, lowercased email address. */
export type Email = string & { readonly __brand: "Email" };

/** An Indian mobile number in E.164 form, "+919876543210". */
export type IndianPhone = string & { readonly __brand: "IndianPhone" };

export function parseEmail(input: string): Email | null {
  const email = input.trim().toLowerCase();
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email) ? (email as Email) : null;
}

/** Accepts the ways people type a mobile number: spaces, dashes, +91, 91 or a leading 0. */
export function parseIndianPhone(input: string): IndianPhone | null {
  const compact = input.replace(/[\s\-()]/g, "");
  const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(compact);
  return match ? (`+91${match[1]}` as IndianPhone) : null;
}

/** "+91 98765 43210". */
export function formatIndianPhone(phone: IndianPhone): string {
  const local = phone.slice(3);
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}
