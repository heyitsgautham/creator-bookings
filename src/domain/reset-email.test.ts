import { describe, expect, it } from "vitest";
import { resetEmail } from "./reset-email";

const url = "https://creator-bookings.vercel.app/api/auth/reset-password/abc123?callbackURL=%2Freset-password";

describe("resetEmail", () => {
  it("links the exact URL the server built, without encoding it again", () => {
    const href = resetEmail(url).html.match(/href="([^"]+)"/)?.[1];
    expect(href).toBe(url);
    expect(resetEmail(url).html).not.toContain("%252F");
  });

  it("escapes characters that would break the attribute", () => {
    const href = resetEmail(`${url}&x="y"`).html.match(/href="([^"]+)"/)?.[1];
    expect(href).toBe(`${url}&amp;x=&quot;y&quot;`);
  });

  it("puts the raw link in the plain-text body", () => {
    expect(resetEmail(url).text).toContain(url);
  });
});
