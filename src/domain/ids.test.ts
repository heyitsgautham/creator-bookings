import { describe, expect, it } from "vitest";
import { parseCallId, parseCreatorId, toCreatorId } from "./ids";

describe("ids", () => {
  it("accepts better-auth and uuid ids", () => {
    expect(parseCreatorId("Xk3pW9qLm2Rt8vYz1Ab4Cd6Ef0Gh5Jn7")).toBe("Xk3pW9qLm2Rt8vYz1Ab4Cd6Ef0Gh5Jn7");
    expect(parseCallId("0b8f5a2e-2c4d-4f7a-9d61-7c3e1f0a9b42")).toBe("0b8f5a2e-2c4d-4f7a-9d61-7c3e1f0a9b42");
  });

  it.each(["", "../etc/passwd", "a b", "x".repeat(65)])("rejects %s", (value) => {
    expect(parseCreatorId(value)).toBeNull();
    expect(() => toCreatorId(value)).toThrow(RangeError);
  });
});
