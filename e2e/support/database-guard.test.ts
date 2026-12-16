import { describe, expect, it } from "vitest";
import { checkTestDatabase } from "./database-guard.ts";

describe("checkTestDatabase", () => {
  it.each([
    "postgres://gk:secret@localhost:5432/creator_bookings",
    "postgresql://localhost/creator_bookings",
    "postgres://127.0.0.1:5432/creator_bookings",
    "postgres://[::1]:5432/creator_bookings",
    "postgres:///creator_bookings",
    "postgres:///creator_bookings?host=/tmp",
    "postgres://%2Fvar%2Frun%2Fpostgresql/creator_bookings",
  ])("allows the local database %s", (url) => {
    expect(checkTestDatabase(url, undefined)).toEqual({ ok: true });
  });

  it.each([
    "postgres://gk:secret@ep-cool-name.ap-southeast-1.aws.neon.tech/neondb?sslmode=require",
    "postgres://db.internal:5432/creator_bookings",
    "postgres://localhost.evil.example:5432/creator_bookings",
    "postgres:///creator_bookings?host=db.example.com",
  ])("refuses the remote database %s without the opt-in", (url) => {
    const check = checkTestDatabase(url, undefined);
    expect(check.ok).toBe(false);
    expect(JSON.stringify(check)).not.toContain("secret");
    expect(checkTestDatabase(url, "0").ok).toBe(false);
  });

  it("allows a remote database when E2E_ALLOW_REMOTE_DB is 1", () => {
    expect(checkTestDatabase("postgres://db.internal:5432/creator_bookings", "1")).toEqual({ ok: true });
  });

  it("refuses a value that isn't a URL, without echoing it", () => {
    const check = checkTestDatabase("not a url with secret", undefined);
    expect(check.ok).toBe(false);
    expect(JSON.stringify(check)).not.toContain("secret");
  });
});
