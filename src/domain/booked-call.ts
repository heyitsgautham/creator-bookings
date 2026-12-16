import type { CallKind } from "./call";

/** A confirmed call the C27 modal warns about when new days off would cover it. */
export type BookedCall = { id: string; name: string; kind: CallKind; startsAt: Date };
