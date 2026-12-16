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

/** E.164 allows at most 15 digits, so anything longer is a paste gone wrong. */
const MAX_PHONE_DIGITS = 15;

/** "+91 98765 43210", with any digit past the tenth left in the last group for the check to refuse. */
function groupIndianLocal(local: string): string {
  return local.length <= 5 ? `+91 ${local}` : `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

/**
 * The 3a phone field as the creator types into it: "+91 98765 43210". Everything but digits drops out. A leading 0,
 * or 91 before a full number, reads as the trunk or country prefix. A typed "+" keeps the country code the creator
 * types, so "+1 555…" stays as typed and parseIndianPhone refuses it.
 */
export function formatPhoneDraft(input: string): string {
  const digits = input.replace(/\D/g, "").slice(0, MAX_PHONE_DIGITS);
  if (input.trimStart().startsWith("+")) {
    if (digits.length <= 2 || !digits.startsWith("91")) return `+${digits}`;
    return groupIndianLocal(digits.slice(2));
  }
  const local = digits.startsWith("0") ? digits.slice(1) : digits.length > 10 && digits.startsWith("91") ? digits.slice(2) : digits;
  return local === "" ? "" : groupIndianLocal(local);
}

/** Where the caret goes in a formatted value so it still follows the same number of digits after a reformat. */
export function caretAfterDigits(value: string, digits: number): number {
  if (digits <= 0) return 0;
  let seen = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (/\d/.test(value[index] ?? "")) seen += 1;
    if (seen === digits) return index + 1;
  }
  return value.length;
}
