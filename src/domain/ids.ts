import * as z from "zod";

/** A signed-in creator's user id. Only the session and database reads produce one. */
export type CreatorId = string & { readonly __brand: "CreatorId" };
/** A call's primary key, which Postgres generates as a uuid. */
export type CallId = string & { readonly __brand: "CallId" };

/** better-auth's ids are random strings, not uuids. */
const CREATOR_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** For ids that arrive from outside, such as a URL segment. */
export function parseCreatorId(value: string): CreatorId | null {
  return CREATOR_ID_PATTERN.test(value) ? (value as CreatorId) : null;
}

/** The call id a server action accepts. Anything but a uuid fails here, before it can reach a query. */
export const callIdSchema = z.uuid().transform((value) => value as CallId);

/** For call ids that arrive from outside, such as a cookie or a stored row. */
export function parseCallId(value: unknown): CallId | null {
  const parsed = callIdSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** For ids the server already trusts, such as the session's user id. Throws on anything malformed. */
export function toCreatorId(value: string): CreatorId {
  const id = parseCreatorId(value);
  if (id === null) throw new RangeError(`Malformed creator id: "${value}"`);
  return id;
}
