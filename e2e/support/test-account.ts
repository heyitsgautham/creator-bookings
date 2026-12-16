import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { APIRequestContext } from "@playwright/test";
import pg from "pg";
import * as z from "zod";
import { BASE_URL, databaseUrl } from "./env.ts";
import { assertTestEmail, HARNESS_CLIENTS, isTestUser } from "./test-owned.ts";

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
 * An email that already exists is deleted first, with everything it owns, so recipes can reuse one address;
 * only test addresses are allowed. The harness's own sign-up rate limit (5 a minute per IP) is reset first too,
 * since a suite signs up more often than a person.
 */
export async function signUpCreator(request: APIRequestContext, email = uniqueEmail()): Promise<TestCreator> {
  assertTestEmail(email);
  await db().query('delete from "user" where email = $1', [email]);
  await db().query("delete from rate_limit where key = any($1::text[])", [HARNESS_CLIENTS.map((client) => `${client}|/sign-up/email`)]);
  const response = await request.post(`${BASE_URL}/api/auth/sign-up/email`, {
    data: { email, password: PASSWORD, name: "" },
    headers: { Origin: BASE_URL },
  });
  if (!response.ok()) throw new Error(`Sign-up failed with ${response.status()}: ${await response.text()}`);
  const { user } = signUpResponse.parse(await response.json());
  return { id: user.id, email, password: PASSWORD };
}

/**
 * Frees a username for a fixture by deleting the profile that holds it, other than `keep`'s own. Only a test
 * account's profile is deleted; a username a real creator holds stops the run instead.
 */
export async function freeUsername(username: string, keep: string | null): Promise<void> {
  await db().query(
    `delete from profile p using "user" u
     where p.creator_id = u.id and p.username = $1 and p.creator_id is distinct from $2 and ${isTestUser("u")}`,
    [username, keep],
  );
  const held = await db().query("select 1 from profile where username = $1 and creator_id is distinct from $2", [username, keep]);
  if (held.rowCount) throw new Error(`Username ${username} belongs to an account the harness did not make; refusing to free it.`);
}

/**
 * Finishes profile completion with a fixture photo, straight in the database. Screens before Bookings have
 * their own recipes; this shortcut only gets a dashboard recipe past onboarding. A username another test
 * creator holds is released first.
 */
export async function completeProfile(creator: TestCreator, profile: TestProfile): Promise<void> {
  const avatar = await readFile(AVATAR_FIXTURE);
  await freeUsername(profile.username, creator.id);
  await db().query(
    `insert into profile (creator_id, first_name, last_name, username, avatar_webp)
     values ($1, $2, $3, $4, $5)
     on conflict (creator_id) do update set first_name = excluded.first_name, last_name = excluded.last_name,
       username = excluded.username, avatar_webp = excluded.avatar_webp`,
    [creator.id, profile.firstName, profile.lastName, profile.username, avatar],
  );
}

/**
 * Moves the creator's seeded Kabir call through the README demo link: it opens /demo/<state>, then submits its
 * confirm form the way a browser without JavaScript does, as a multipart POST naming the form's server action.
 */
export async function jumpToDemoState(request: APIRequestContext, state: "c1" | "c48" | "c50"): Promise<void> {
  const html = await (await request.get(`${BASE_URL}/demo/${state}`)).text();
  const actionField = /name="(\$ACTION_ID_[0-9a-f]+)"/.exec(html)?.[1];
  if (!actionField) throw new Error(`Demo state ${state} has no confirm form`);
  const response = await request.post(`${BASE_URL}/demo/${state}`, {
    multipart: { [actionField]: "", state },
    headers: { Origin: BASE_URL },
    maxRedirects: 0,
  });
  if (response.status() !== 303) throw new Error(`Demo state ${state} answered ${response.status()}`);
}
