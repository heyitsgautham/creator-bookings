import { describe, expect, it } from "vitest";
import { bookingPageUrl, websiteUrl } from "./website";

describe("public addresses", () => {
  it("puts the website on creators.app, as the sidebar pill draws it", () => {
    expect(websiteUrl("aanya")).toBe("creators.app/aanya");
  });

  it("puts the booking page on creator.link, as the Availability pill and the booking-link card draw it", () => {
    expect(bookingPageUrl("aisha")).toBe("creator.link/aisha");
  });
});
