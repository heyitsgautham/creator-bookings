import { describe, expect, it } from "vitest";
import { AVATAR_LIMITS, checkAvatarFile, isWebp } from "./avatar-file";

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const GIF = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50]);

describe("checkAvatarFile", () => {
  it("accepts a PNG or JPG up to 5 MB, by its bytes", () => {
    expect(checkAvatarFile({ head: PNG, size: 1024 })).toEqual({ ok: true, type: "png" });
    expect(checkAvatarFile({ head: JPEG, size: AVATAR_LIMITS.originalMaxBytes })).toEqual({ ok: true, type: "jpeg" });
  });

  it("refuses a file over 5 MB", () => {
    expect(checkAvatarFile({ head: PNG, size: AVATAR_LIMITS.originalMaxBytes + 1 })).toEqual({ ok: false, reason: "too-large" });
  });

  it("refuses anything that is not a PNG or JPG, whatever its name says", () => {
    expect(checkAvatarFile({ head: GIF, size: 1024 })).toEqual({ ok: false, reason: "wrong-type" });
    expect(checkAvatarFile({ head: WEBP, size: 1024 })).toEqual({ ok: false, reason: "wrong-type" });
    expect(checkAvatarFile({ head: new Uint8Array(), size: 0 })).toEqual({ ok: false, reason: "wrong-type" });
  });

  it("names size first when a file is both too large and the wrong type", () => {
    expect(checkAvatarFile({ head: GIF, size: AVATAR_LIMITS.originalMaxBytes * 2 })).toEqual({ ok: false, reason: "too-large" });
  });
});

describe("isWebp", () => {
  it("recognises the RIFF WEBP header", () => {
    expect(isWebp(WEBP)).toBe(true);
  });

  it("refuses other images", () => {
    expect(isWebp(PNG)).toBe(false);
    expect(isWebp(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x41, 0x56, 0x49, 0x20]))).toBe(false);
  });
});
