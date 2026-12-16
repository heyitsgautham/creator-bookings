import { formatIndianPhone, type IndianPhone } from "@/domain/contact";

/*
 * better-auth needs an email on every user. A creator who signs up by phone gets a placeholder under the
 * reserved .invalid domain, which can never receive mail or collide with a real address.
 */

const PLACEHOLDER_DOMAIN = "phone.creators.invalid";

export function placeholderEmailFor(phone: IndianPhone): string {
  return `${phone.replace("+", "")}@${PLACEHOLDER_DOMAIN}`;
}

/** True for an address in the placeholder domain, which only phone sign-in may hold. */
export function isPhonePlaceholderEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(`@${PLACEHOLDER_DOMAIN}`);
}

/** The contact line under the creator's name: their email, or their phone if they signed up by phone. */
export function contactLabel(user: { email: string; phone: IndianPhone | null }): string {
  if (user.phone !== null && user.email === placeholderEmailFor(user.phone)) return formatIndianPhone(user.phone);
  return user.email;
}
