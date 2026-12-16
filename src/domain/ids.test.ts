import { describe, expect, it } from "vitest";
import { parseCallId, parseCreatorId, toCreatorId } from "./ids";

describe("ids", () => {
  it("accepts better-auth creator ids and uuid call ids", () => {
    expect(parseCreatorId("Xk3pW9qLm2Rt8vYz1Ab4Cd6Ef0Gh5Jn7")).toBe("Xk3pW9qLm2Rt8vYz1Ab4Cd6Ef0Gh5Jn7");
    expect(parseCallId("0b8f5a2e-2c4d-4f7a-9d61-7c3e1f0a9b42")).toBe("0b8f5a2e-2c4d-4f7a-9d61-7c3e1f0a9b42");
  });

  it.each(["", "../etc/passwd", "a b", "x".repeat(65)])("rejects the creator id %s", (value) => {
    expect(parseCreatorId(value)).toBeNull();
    expect(() => toCreatorId(value)).toThrow(RangeError);
  });

  it.each([undefined, null, 123, {}, "", "abc", "kabir", "0b8f5a2e2c4d4f7a9d617c3e1f0a9b42", "0b8f5a2e-2c4d-4f7a-9d61-7c3e1f0a9b4"])(
    "rejects the call id %s",
    (value) => {
      expect(parseCallId(value)).toBeNull();
    },
  );
});
