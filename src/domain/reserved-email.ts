import type { Email } from "./contact";

/* RFC 2606 and RFC 6761 reserve these for documentation and testing, so no mail server answers for them. */
const RESERVED_DOMAINS = ["example.com", "example.org", "example.net"];
const RESERVED_TOP_LEVEL = ["test", "invalid", "example", "localhost"];

/** False for an address under a reserved domain, which no inbox can ever receive. */
export function canReceiveMail(email: Email): boolean {
  const domain = email.slice(email.lastIndexOf("@") + 1);
  const topLevel = domain.slice(domain.lastIndexOf(".") + 1);
  if (RESERVED_TOP_LEVEL.includes(topLevel)) return false;
  return !RESERVED_DOMAINS.some((reserved) => domain === reserved || domain.endsWith(`.${reserved}`));
}
