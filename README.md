# Creators.app

The login and booking flows from the Creators.app Figma file, built as a full-stack app.

Live at **https://creator-bookings.vercel.app**

## Try it in two minutes

1. Open the live app, click **Join as a Creator**, and sign up with any email and a password like `Creator#2026`.
   A phone number works too, and its sign-in code shows on screen (see [Demo delivery](#demo-delivery)).
2. Complete your profile.
   The username check, the photo crop and every upload error are real.
3. Pick a colour and font for your website, then continue to Bookings.
4. Bookings opens on the first-time intro.
   Click **Set up bookings**, click **Save availability**, then go back to **Bookings** to see the board with seeded fan requests.
5. Accept, decline (with refund and **Undo**), view details, or cancel all upcoming calls.
   Every action persists.

### The timed call states

Kabir's call starts 2h 15m after you first save availability, so the join window and live states would take hours to reach.
While signed in, open these links, or use **Demo states** in the account menu at the bottom of the sidebar.
Each one moves your own seeded booking's start time and nothing else.

| Link | State | Figma frames |
|---|---|---|
| [/demo/c1](https://creator-bookings.vercel.app/demo/c1) | Next call in 2h 15m | C1 |
| [/demo/c48](https://creator-bookings.vercel.app/demo/c48) | Call starts in 8 min | C48, C51 |
| [/demo/c50](https://creator-bookings.vercel.app/demo/c50) | Call started 2 min ago | C50, C51b |

The any-page cards (C51, C51b) show on every dashboard page except Bookings, so open **Home** after a jump.

## How closely it matches the Figma

Every one of the 45 designed states has a Playwright recipe that drives the real app into that state.
`pnpm visual` screenshots it at 1440 px and pixel-diffs it against the frame exported from Figma.

| Area | Frames | Mismatch |
|---|---:|---|
| Landing, sign in, OTP, reset | 17 | 0.11% to 0.59%, except 3a Filled at 4.2% |
| Profile, crop, website preview | 9 | 0.15% to 1.64% |
| Bookings and notifications | 10 | 0.50% to 3.06%, except C32, C36 and C49 at 9.5% to 11.9% |
| Availability and pricing | 9 | 1.28% to 5.46% |

What remains is dynamic data (names, dates and times come from your own account), plus a few places where the Figma contradicts itself.

| Where the Figma disagrees | What this build does |
|---|---|
| Bookings has two layouts: stat cards (C1, C48 to C50) or Brands/Fans tabs with a right rail (C23, C36) | Uses the C1 layout. The side panel and decline modal match C23 and C36. This is most of the C32, C36 and C49 mismatch. |
| Availability is titled "Availability" in eight frames and "Availability & pricing" with tabs in C41 and C42 | Uses the tabs, because the Bookings button says "Manage availability & Pricing" and C42 needs a Pricing tab. Everything below the tabs matches the eight frames, and the tab row is most of the availability mismatch. |
| The Pricing tab is never drawn | Designed here in the same language, with a price per call type and length |
| 3a Filled draws the card 49 px lower than 3a | Keeps one card position for every 3a state |
| The sidebar says "Karina Dang" and the greeting says "Aanya" | Shows the signed-in creator's own name and photo |

## Demo delivery

There is no SMS provider, so phone sign-in codes appear in an on-screen toast.
The codes are still real: the server stores only an HMAC of each code, expires it after 5 minutes, allows 5 attempts and rate-limits sends.
Password reset links are emailed for real through Resend, and also shown in a toast so you can test with any address.

The trade-off is that anyone who knows a demo account's email or phone number can sign in to it.
Production would set `DEMO_DELIVERY=off`, which turns the toasts off.
Phone codes would then need an SMS provider behind the same `deliver()` function in `src/server/outbox.ts`.

Apple sign-in needs a paid Apple developer account, so that button says it isn't available.

## Stack

| Layer | Choice |
|---|---|
| App | Next.js 16 App Router, React 19, strict TypeScript |
| Styling | Tailwind 4, with tokens taken from the Figma specs in `src/app/globals.css` |
| Auth | better-auth: email and password, Google, and a small custom phone OTP plugin |
| Data | Postgres (Neon in production) through Drizzle, with check constraints on the app's own tables |
| Validation | zod at every server action and route |
| Email | Resend |
| Tests | Vitest for pure logic, Playwright for end-to-end flows and the visual diff |

## How the code is organised

```
src/
  domain/   pure functions and types: call phases, countdown labels, hours, pricing, passwords, usernames
  server/   the only code that touches the database: auth, queries, seeding, the outbox
  ui/       one primitive per repeated Figma component
  app/      routes, with each screen's components next to its page
e2e/        Playwright specs, plus a visual recipe for every frame
```

- Business rules live in `src/domain` as pure functions, each with tests written first.
- Every server action parses its input with zod and takes the creator id from the session, never from the client, and every query filters by it.
- States are discriminated unions, so a declined call can't lack a refund time and an enabled day can't have zero hours.
- Ids are branded types, so a `CallId` can't be passed where a `CreatorId` is expected.

## Run it locally

Needs Node 22.18 or newer, pnpm and Postgres.

```bash
pnpm install
createdb creator_bookings
cp .env.example .env.local   # then fill in the values
pnpm db:migrate
pnpm dev
```

| Command | What it runs |
|---|---|
| `pnpm test` | Unit tests for the domain logic |
| `pnpm e2e` | Every flow end to end, at desktop and phone sizes |
| `pnpm visual [filter]` | Pixel diff against the Figma frames, which it reads from `../creator-bookings-truth/frames` or `TRUTH_DIR` |
| `pnpm typecheck`, `pnpm lint` | Static checks |
