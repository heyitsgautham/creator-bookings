/** A signed-in creator's user id. Only the session and database reads produce one. */
export type CreatorId = string & { readonly __brand: "CreatorId" };
export type CallId = string & { readonly __brand: "CallId" };

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** For ids that arrive from outside, such as a URL segment. */
export function parseCreatorId(value: string): CreatorId | null {
  return ID_PATTERN.test(value) ? (value as CreatorId) : null;
}

export function parseCallId(value: string): CallId | null {
  return ID_PATTERN.test(value) ? (value as CallId) : null;
}

/** For ids the server already trusts, such as the session's user id. Throws on anything malformed. */
export function toCreatorId(value: string): CreatorId {
  const id = parseCreatorId(value);
  if (id === null) throw new RangeError(`Malformed creator id: "${value}"`);
  return id;
}
