/** A lowercase handle that passed checkUsername, as in creators.app/aanya. */
export type Username = string & { readonly __brand: "Username" };

export const USERNAME_LENGTH = { min: 3, max: 30 } as const;

/** What the field keeps as the creator types: lowercase letters, digits, dots and underscores. */
export function normaliseUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9._]/g, "");
}

export type UsernameCheck =
  | { ok: true; username: Username }
  | { ok: false; reason: "too-short" | "too-long" | "invalid" };

export function checkUsername(input: string): UsernameCheck {
  const candidate = normaliseUsername(input);
  if (candidate.length < USERNAME_LENGTH.min) return { ok: false, reason: "too-short" };
  if (candidate.length > USERNAME_LENGTH.max) return { ok: false, reason: "too-long" };
  if (!/^[a-z0-9]/.test(candidate) || candidate.endsWith(".") || candidate.includes("..")) {
    return { ok: false, reason: "invalid" };
  }
  return { ok: true, username: candidate as Username };
}

/** Alternatives to show when a username is taken, best first. The server drops any that are taken too. */
export function usernameSuggestions(name: { firstName: string; lastName: string }): Username[] {
  const first = normaliseUsername(name.firstName).replace(/[._]/g, "");
  const last = normaliseUsername(name.lastName).replace(/[._]/g, "");
  const initial = last.slice(0, 1);
  const candidates = [
    `${first}.${last}`,
    `${first}_${initial}`,
    `its${first}`,
    `${first}${last}`,
    `${first}.${initial}`,
    `${first}_${last}`,
    `the${first}`,
    `hey${first}`,
  ];
  const valid = candidates.flatMap((candidate) => {
    const check = checkUsername(candidate);
    return check.ok ? [check.username] : [];
  });
  return [...new Set(valid)];
}
