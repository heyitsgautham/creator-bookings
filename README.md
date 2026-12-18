# Creators.app

The login and booking flows from the Creators.app Figma file, built as a full-stack app.

Live at **https://creator-bookings.vercel.app**

## Try it in two minutes

1. Open the live app, click **Join as a Creator**, and sign up with any email and a password like `Creator#2026`.
   A new phone number works too, and its sign-in code shows on screen (see [Demo delivery](#demo-delivery)).
2. Complete your profile.
   The username check, the photo crop and every upload error are real.
3. Pick a colour and font for your website, then continue to Bookings.
4. Bookings opens on the first-time intro.
   Click **Set up bookings**, click **Save availability**, then go back to **Bookings** to see the board with seeded fan requests.
5. Accept, decline (with refund and **Undo**), view details, or cancel all upcoming calls.
   Of two requests for the same time, only the first one you accept gets the slot.
   Every action persists.

### The timed call states

Kabir's call starts 2h 15m after you first save availability, so the join window and live states would take hours to reach.
While signed in, open one of these links and press **Move the call**, or use **Demo states** in the account menu at the bottom of the sidebar.
The link itself only asks, so a link on another site can't move anything.
Each one moves your own seeded booking's start time and nothing else.

To use the menu, click your name card at the bottom of the sidebar.

<img src="docs/demo-states-menu.png" alt="The account menu open above the sidebar's name card, with Demo states: Next call in 2h 15m, Call starts in 8 min, Call started 2 min ago" width="290">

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
| Profile, crop, website preview | 9 | 0.15% to 1.51% |
| Bookings and notifications | 10 | 0.50% to 3.06%, except C32, C36 and C49 at 9.5% to 11.9% |
| Availability and pricing | 9 | 1.02% to 5.09% |

What remains is dynamic data (names, dates and times come from your own account), plus a few places where the Figma contradicts itself.

| Where the Figma disagrees | What this build does |
|---|---|
| Bookings has two layouts: stat cards (C1, C48 to C50) or Brands/Fans tabs with a right rail (C23, C32, C36) | Uses the C1 layout. The side panel and decline modal match C23 and C36. Adding every extra from C23, C32 and C36 was built and measured: the summed mismatch over all ten Bookings frames rose from 44.4 to 69.2, because the rail tiles push C1, C48 and C50 about 8 points each. So the extras were left out, which is most of the C32, C36 and C49 mismatch. |
| Availability is titled "Availability" in eight frames and "Availability & pricing" with tabs in C41 and C42 | Uses the tabs, because the Bookings button says "Manage availability & Pricing" and C42 needs a Pricing tab. Everything below the tabs matches the eight frames, and the tab row is most of the availability mismatch. |
| The Pricing tab is never drawn | Designed here in the same language, with a price per call type and length |
| 3a Filled draws the card 49 px lower than 3a | Keeps one card position for every 3a state |
| The sidebar says "Karina Dang" and the greeting says "Aanya" | Shows the signed-in creator's own name and photo |

## Demo delivery

There is no SMS provider, so the app shows a phone sign-in code on screen, but only to the browser that should get it.
Reset links go by email through Resend, and show on screen only for an address no inbox can receive.

| Message | Shown in the browser that asked | Sent anywhere |
|---|---|---|
| Code for a number with no account yet | Yes | No |
| Code for a number that has an account | Only in the browser that created that account | No |
| Reset link for a reserved address | Yes | No |
| Reset link for any other address | No | Yes, by email |

Reserved addresses are those under example.com, example.org or example.net, or under the .test, .invalid, .example or .localhost top-level domains.
No mail server answers for them, so the browser is the only place their link can go.

The browser that creates a phone account gets a signed, httpOnly cookie with that account's id, which lasts 400 days and survives sign-out.
Any other browser that asks for that number's code gets the same "code sent" answer as a real send, with no code, and the server stores no code for it.
So with no SMS provider, clearing that browser's cookies locks the phone account.

The codes are still real.
The server stores only an HMAC of each code, expires it after 5 minutes, allows 5 attempts and rate-limits sends.

The trade-off left is that anyone who knows a reserved address can reset that account's password from any browser.
Production would set `DEMO_DELIVERY=off`, which turns every toast off.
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
| `pnpm test` | Unit tests for the domain logic and the test harness |
| `pnpm e2e` | Every flow end to end, at desktop and phone sizes |
| `FIGMA_TOKEN=<token> pnpm visual:fetch [filter]` | Exports the Figma frames into `figma-frames/`, which git ignores, using your own Figma personal access token |
| `pnpm visual [filter]` | Pixel diff against the frames in `figma-frames/`, or in `TRUTH_DIR` when set |
| `pnpm typecheck`, `pnpm lint` | Static checks |

`pnpm e2e` and `pnpm visual` delete and rewrite test accounts, so they refuse a `DATABASE_URL` that isn't on this machine unless `E2E_ALLOW_REMOTE_DB=1` is set.
Even then they only remove accounts at example.com or resend.dev, the Figma phone's account, and the rate limits their own requests created.
