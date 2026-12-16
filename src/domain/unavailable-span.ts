import { daysBetween, localDateOf, type IsoDate } from "./zoned-time";

/** Days off, both ends included. Only makeSpan builds one, so from is never after to. */
export type UnavailableSpan = { readonly from: IsoDate; readonly to: IsoDate; readonly note: string } & {
  readonly __brand: "UnavailableSpan";
};

export function makeSpan(input: { from: IsoDate; to: IsoDate; note: string }):
  | { ok: true; span: UnavailableSpan }
  | { ok: false; reason: "end-before-start" } {
  if (daysBetween(input.from, input.to) < 0) return { ok: false, reason: "end-before-start" };
  const span = { from: input.from, to: input.to, note: input.note } as UnavailableSpan;
  return { ok: true, span };
}

export function spanDays(span: UnavailableSpan): number {
  return daysBetween(span.from, span.to) + 1;
}

/** The booked calls that fall on the span's days in the creator's zone, for the C27 warning. */
export function callsInSpan<Call extends { startsAt: Date }>(input: {
  span: UnavailableSpan;
  calls: readonly Call[];
  timeZone: string;
}): Call[] {
  return input.calls.filter((call) => {
    const day = localDateOf(call.startsAt, input.timeZone);
    return daysBetween(input.span.from, day) >= 0 && daysBetween(day, input.span.to) >= 0;
  });
}
