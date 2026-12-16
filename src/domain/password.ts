export type PasswordCheck =
  | { ok: true }
  | { ok: false; reason: "too-short" | "missing-letter" | "missing-number" | "missing-symbol" };

export const MIN_PASSWORD_LENGTH = 8;

/** The sign-up rule: 8+ characters with a letter, a number and a symbol. */
export function checkPassword(password: string): PasswordCheck {
  if ([...password].length < MIN_PASSWORD_LENGTH) return { ok: false, reason: "too-short" };
  if (!/\p{L}/u.test(password)) return { ok: false, reason: "missing-letter" };
  if (!/\p{N}/u.test(password)) return { ok: false, reason: "missing-number" };
  if (!/[^\p{L}\p{N}]/u.test(password)) return { ok: false, reason: "missing-symbol" };
  return { ok: true };
}
