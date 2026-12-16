import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { APIRequestContext } from "@playwright/test";
import pg from "pg";
import * as z from "zod";
import { BASE_URL, databaseUrl } from "./env.ts";

export type TestCreator = { id: string; email: string; password: string };
export type TestProfile = { firstName: string; lastName: string; username: string };

const PASSWORD = "Creat0rs!demo";
const signUpResponse = z.object({ user: z.object({ id: z.string() }) });
const AVATAR_FIXTURE = new URL("../fixtures/avatar.webp", import.meta.url);

let pool: pg.Pool | undefined;
function db(): pg.Pool {
  pool ??= new pg.Pool({ connectionString: databaseUrl(), max: 2 });
  return pool;
}

export async function closeTestDb(): Promise<void> {
  await pool?.end();
  pool = undefined;
}

/** A unique address for a throwaway creator. */
export function uniqueEmail(label = "creator"): string {
  return `${label}+${randomUUID().slice(0, 8)}@example.com`;
}

/**
 * Signs a fresh creator up through the real better-auth endpoint, which also runs the sign-up seed.
 * The request context keeps the session cookie, so a page from the same browser context is signed in.
 * An email that already exists is deleted first, with everything it owns, so recipes can reuse one address.
 * The sign-up rate limit (5 a minute per IP) is reset first too, since a suite signs up more often than a person.
 */
export async function signUpCreator(request: APIRequestContext, email = uniqueEmail()): Promise<TestCreator> {
  await db().query('delete from "user" where email = $1', [email]);
  await db().query("delete from rate_limit where key like '%|/sign-up/email'");
  const response = await request.post(`${BASE_URL}/api/auth/sign-up/email`, {
    data: { email, password: PASSWORD, name: "" },
    headers: { Origin: BASE_URL },
  });
  if (!response.ok()) throw new Error(`Sign-up failed with ${response.status()}: ${await response.text()}`);
  const { user } = signUpResponse.parse(await response.json());
  return { id: user.id, email, password: PASSWORD };
}

/**
 * Finishes profile completion with a fixture photo, straight in the database. Screens before Bookings have
 * their own recipes; this shortcut only gets a dashboard recipe past onboarding. A username another test
 * creator holds is released first.
 */
export async function completeProfile(creator: TestCreator, profile: TestProfile): Promise<void> {
  const avatar = await readFile(AVATAR_FIXTURE);
  await db().query("delete from profile where username = $1 and creator_id <> $2", [profile.username, creator.id]);
  await db().query(
    `insert into profile (creator_id, first_name, last_name, username, avatar_webp)
     values ($1, $2, $3, $4, $5)
     on conflict (creator_id) do update set first_name = excluded.first_name, last_name = excluded.last_name,
       username = excluded.username, avatar_webp = excluded.avatar_webp`,
    [creator.id, profile.firstName, profile.lastName, profile.username, avatar],
  );
}

/** Moves the creator's seeded Kabir call through the real demo route, as the README links do. */
export async function jumpToDemoState(request: APIRequestContext, state: "c1" | "c48" | "c50"): Promise<void> {
  const response = await request.get(`${BASE_URL}/demo/${state}`, { maxRedirects: 0 });
  if (response.status() !== 307) throw new Error(`Demo state ${state} answered ${response.status()}`);
}
