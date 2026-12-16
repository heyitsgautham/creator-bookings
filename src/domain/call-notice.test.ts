import { describe, expect, it } from "vitest";
import { callNotice, dismissNotice, parseNoticeMemory, serializeNoticeMemory, snoozeNotice } from "./call-notice";
import { callId, MINUTE, upcoming } from "./test-support/calls";

const now = new Date("2026-12-16T10:00:00Z");
const at = (ms: number) => new Date(now.getTime() + ms);
const kabir = callId("kabir");

describe("callNotice", () => {
  it("stays quiet until the join window, then says the call is coming up", () => {
    expect(callNotice({ next: upcoming({ id: "kabir", startsAt: at(11 * MINUTE) }), now, memory: null })).toEqual({ kind: "none" });
    expect(callNotice({ next: upcoming({ id: "kabir", startsAt: at(8 * MINUTE) }), now, memory: null }).kind).toBe("coming-up");
  });

  it("says the call has started once it is live, and nothing after it ends", () => {
    expect(callNotice({ next: upcoming({ id: "kabir", startsAt: at(-2 * MINUTE) }), now, memory: null }).kind).toBe("started");
    expect(callNotice({ next: upcoming({ id: "kabir", startsAt: at(-31 * MINUTE) }), now, memory: null })).toEqual({ kind: "none" });
    expect(callNotice({ next: null, now, memory: null })).toEqual({ kind: "none" });
  });

  it("hides a snoozed card for five minutes, then brings it back", () => {
    const next = upcoming({ id: "kabir", startsAt: at(9 * MINUTE) });
    const memory = snoozeNotice(null, kabir, now);
    expect(callNotice({ next, now: at(4 * MINUTE + 59_000), memory })).toEqual({ kind: "none" });
    expect(callNotice({ next, now: at(5 * MINUTE), memory }).kind).toBe("coming-up");
  });

  it("still announces the start when the coming-up card was snoozed or dismissed", () => {
    const next = upcoming({ id: "kabir", startsAt: at(2 * MINUTE) });
    const memory = dismissNotice(snoozeNotice(null, kabir, now), kabir, "coming-up");
    expect(callNotice({ next, now, memory })).toEqual({ kind: "none" });
    expect(callNotice({ next, now: at(3 * MINUTE), memory }).kind).toBe("started");
  });

  it("keeps a dismissed started card away for good", () => {
    const next = upcoming({ id: "kabir", startsAt: at(-2 * MINUTE) });
    expect(callNotice({ next, now, memory: dismissNotice(null, kabir, "started") })).toEqual({ kind: "none" });
  });

  it("ignores memory that belongs to another call", () => {
    const next = upcoming({ id: "ananya", startsAt: at(5 * MINUTE) });
    expect(callNotice({ next, now, memory: dismissNotice(null, kabir, "started") }).kind).toBe("coming-up");
  });
});

describe("dismissNotice and snoozeNotice", () => {
  it("start over for a different call", () => {
    const memory = snoozeNotice(dismissNotice(null, kabir, "started"), callId("ananya"), now);
    expect(memory).toEqual({ callId: callId("ananya"), snoozedUntil: at(5 * MINUTE), dismissed: null });
  });

  it("never lowers what was dismissed", () => {
    expect(dismissNotice(dismissNotice(null, kabir, "started"), kabir, "coming-up").dismissed).toBe("started");
  });
});

describe("notice memory cookie", () => {
  it("round-trips", () => {
    const memory = dismissNotice(snoozeNotice(null, kabir, now), kabir, "coming-up");
    expect(parseNoticeMemory(serializeNoticeMemory(memory))).toEqual(memory);
  });

  it.each([undefined, "", "not json", '{"callId":"../x","snoozedUntil":null,"dismissed":null}', '{"callId":"k","dismissed":"later"}'])(
    "rejects %s",
    (raw) => {
      expect(parseNoticeMemory(raw)).toBeNull();
    },
  );
});
