import type { Page } from "@playwright/test";
import pg from "pg";
import { databaseUrl } from "./env.ts";
import { completeProfile, jumpToDemoState, signUpCreator, type TestCreator } from "./test-account.ts";

/*
 * Fixtures for the Bookings specs and recipes. A creator past onboarding gets the sign-up seed (Priya and Rohan
 * asking, Kabir, Ananya and Meera booked), and setUpBookings saves hours so Bookings shows C1 rather than C0.
 */

/** One short-lived connection per query, so nothing keeps the harness process alive afterwards. */
async function query<Row extends pg.QueryResultRow>(sql: string, values: unknown[]): Promise<Row[]> {
  const client = new pg.Client({ connectionString: databaseUrl() });
  await client.connect();
  try {
    return (await client.query<Row>(sql, values)).rows;
  } finally {
    await client.end();
  }
}

const WEEKLY = {
  mon: { enabled: true, ranges: [{ start: 600, end: 780 }, { start: 900, end: 1080 }] },
  tue: { enabled: true, ranges: [{ start: 600, end: 1080 }] },
  wed: { enabled: true, ranges: [{ start: 600, end: 1080 }] },
  thu: { enabled: true, ranges: [{ start: 660, end: 1080 }] },
  fri: { enabled: true, ranges: [{ start: 600, end: 960 }] },
  sat: { enabled: true, ranges: [{ start: 660, end: 840 }] },
  sun: { enabled: false },
};

/** Saves availability straight in the database, as the editor's first save would. */
export async function setUpBookings(creatorId: string): Promise<void> {
  await query(
    `insert into availability (creator_id, time_zone, weekly, unavailable, break_minutes, notice_hours, book_ahead_days)
     values ($1, 'Asia/Kolkata', $2, '[]', 15, 24, 30)
     on conflict (creator_id) do nothing`,
    [creatorId, JSON.stringify(WEEKLY)],
  );
}

/**
 * Aanya as the Figma names her, signed in on this page, with hours saved and Kabir's call 2h 15m away. Her own
 * address keeps parallel suites that use aanya@example.com from deleting this account mid-run.
 */
export async function bookingsAanya(page: Page, options: { setUp: boolean } = { setUp: true }): Promise<TestCreator> {
  const creator = await signUpCreator(page.request, "aanya.bookings@example.com");
  await completeProfile(creator, { firstName: "Aanya", lastName: "Kapoor", username: "aanya" });
  if (options.setUp) await setUpBookings(creator.id);
  await jumpToDemoState(page.request, "c1");
  return creator;
}

/** A throwaway creator for behaviour specs, with a username nobody else uses. */
export async function bookingsCreator(page: Page): Promise<TestCreator> {
  const creator = await signUpCreator(page.request);
  await completeProfile(creator, { firstName: "Meher", lastName: "Joshi", username: `bk${creator.id.slice(0, 8).toLowerCase()}` });
  await setUpBookings(creator.id);
  await jumpToDemoState(page.request, "c1");
  return creator;
}

export type SeededCall = {
  status: "requested" | "upcoming" | "declined" | "cancelled";
  declineReason: string | null;
  declineNote: string | null;
  sendBookingLink: boolean | null;
  refunded: boolean;
  startsAt: Date;
};

/** One of the creator's seeded calls, by its seed key: priya, rohan, kabir, ananya, meera, arjun or sana. */
export async function seededCall(creatorId: string, seedKey: string): Promise<SeededCall> {
  const rows = await query<{
    status: SeededCall["status"];
    decline_reason: string | null;
    decline_note: string | null;
    send_booking_link: boolean | null;
    refunded_at: Date | null;
    starts_at: Date;
  }>(
    "select status, decline_reason, decline_note, send_booking_link, refunded_at, starts_at from call where creator_id = $1 and seed_key = $2",
    [creatorId, seedKey],
  );
  const row = rows[0];
  if (!row) throw new Error(`No seeded call ${seedKey} for ${creatorId}`);
  return {
    status: row.status,
    declineReason: row.decline_reason,
    declineNote: row.decline_note,
    sendBookingLink: row.send_booking_link,
    refunded: row.refunded_at !== null,
    startsAt: row.starts_at,
  };
}

/** Moves the declined call's refund back in time, to test the undo window. */
export async function ageRefund(creatorId: string, seedKey: string, minutes: number): Promise<void> {
  await query(
    "update call set refunded_at = refunded_at - make_interval(mins => $3) where creator_id = $1 and seed_key = $2",
    [creatorId, seedKey, minutes],
  );
}

/** The database id of one of the creator's seeded calls. */
export async function seededCallId(creatorId: string, seedKey: string): Promise<string> {
  const rows = await query<{ id: string }>("select id from call where creator_id = $1 and seed_key = $2", [creatorId, seedKey]);
  const row = rows[0];
  if (!row) throw new Error(`No seeded call ${seedKey} for ${creatorId}`);
  return row.id;
}

/** The status of the creator's call with a fan, for calls the seed did not create, such as test requests. */
export async function callStatusByFan(creatorId: string, fanName: string): Promise<SeededCall["status"]> {
  const rows = await query<{ status: SeededCall["status"] }>(
    "select status from call where creator_id = $1 and fan_name = $2",
    [creatorId, fanName],
  );
  const row = rows[0];
  if (!row || rows.length > 1) throw new Error(`Expected one call with ${fanName} for ${creatorId}, found ${rows.length}`);
  return row.status;
}

/**
 * Sends test requests from the Pricing tab, as a creator would. Each lands in the creator's next open slot, so
 * two in a row ask for the same time, which is the "1 other request for this time" case.
 */
export async function sendTestRequests(page: Page, count: number): Promise<void> {
  await page.goto("/bookings/availability?tab=pricing");
  for (let sent = 0; sent < count; sent += 1) {
    const answered = page.waitForResponse((response) => response.request().method() === "POST");
    await page.getByRole("button", { name: "Send test request" }).click();
    await answered;
    await page.getByRole("status").getByText("Test request sent").waitFor();
  }
}
