<img src="docs/art/thief-sneak.svg" width="720" alt="Ah Huat, the bucket-hatted thief, tiptoes through a hawker centre clutching the last kaya toast, ducks behind the violet NULL stall as a giant WHERE magnifying glass sweeps past, peeks out with shifty eyes, then slips away">

# Kaya Caper: a hawker whodunit you solve with SQL

**Supabase Builder Day Singapore · One-tap join · 64 suspects · One sneaky NULL**

Someone stole the last kaya toast at the hawker centre. 64 suspects. Catch the thief with `WHERE` clauses. **Every tap adds a chip to a real `WHERE`, Postgres runs it, and every face that doesn't match goes poof.** Fewest queries wins.

[**Join the live case ↗**](https://18-139-127-128.sslip.io/arcade/kaya-caper/) · [**Try a solo case ↗**](https://18-139-127-128.sslip.io/arcade/kaya-caper/play/) · [**All games ↗**](https://18-139-127-128.sslip.io/arcade/)

[**How to play ↓**](#how-to-play) · [**The NULL twist ↓**](#the-twist-null-is-not-a-value) · [**Inside the case file ↓**](#inside-the-case-file) · [**Run locally ↓**](#run-locally)

![Kaya Caper: Detective Kopi, the suspect board and the query stall <> 'drinks'](docs/images/banner.jpg)

## How to play

1. **Join in one tap.** You get a detective name and a badge. No email, no password.
2. **Hear a clue.** A witness speaks every few seconds: slippers slapping past the satay grill, a bucket hat bobbing through the queue.
3. **Tap a WHERE.** Pick a column, an operator and a value, then chain with `AND`, `OR` and `NOT`. Run it and the faces that don't match poof off the board.
4. **Cuff the last face.** When one suspect is left, open their dossier and accuse. The handcuffs slam down, and you land on the room leaderboard: fewest queries first, then fastest time.

Leave the landing page open and it plays a whole case by itself, so a screen nobody is touching still explains the game.

![The landing page playing a case by itself: four clues, four queries, the NULL twist, case closed](docs/images/autoplay.gif)

| The board | Your phone, your case |
| --- | --- |
| ![The board mid-game: 8 of 64 suspects left, the query stall <> being built and the live room feed](docs/images/board.png) | ![The board on a phone: clue card, suspect grid and chip tray](docs/images/phone-board.png) |

## The twist: NULL is not a value

Clue 3 says the thief was *NOT at the drinks stall*. Everyone types the obvious query:

```sql
where stall <> 'drinks'                -- Ah Huat's stall sign is blank (NULL): NULL <> 'drinks' is NULL, so WHERE drops the row
where stall is distinct from 'drinks'  -- NULL-safe: Ah Huat stays on the board
```

The thief's stall sign is blank, so his `stall` is `NULL`. `NULL <> 'drinks'` isn't true, it's *unknown*, and `WHERE` only keeps `TRUE`. The thief vanishes without a word, the next clue clears the board, and you get **0 rows**. Then the game stops, explains three-valued logic with a truth table, and unlocks a new chip: `IS DISTINCT FROM`.

![The NULL reveal: Ah Huat slipped through your <>, with a TRUE / FALSE / NULL truth table and the IS DISTINCT FROM chip](docs/images/null-reveal.png)

| Case closed | Hall of Detectives |
| --- | --- |
| ![Win screen: Inspector Kaya Puff caught Ah Huat in 5 queries](docs/images/win.png) | ![Room leaderboard with the live Realtime feed of everyone's queries](docs/images/leaderboard.png) |

## Inside the case file

<!-- Supabase details: edit freely. Schema lives in supabase/migrations/. -->

![Kaya Caper architecture: the phone signs in with Anonymous Auth, sends chips to the kc_query RPC that runs as the SELECT-only kc_detective role, and Realtime broadcasts queries and scores to the room](docs/images/architecture.png)

**Anonymous Auth is the front door.** One tap calls `supabase.auth.signInAnonymously()`. Every player is a real Supabase user with no sign-up form in the way.

**Chips, never free text.** The board sends chips as a JSON tree, not SQL. The `kc_query` RPC compiles them into a `WHERE` from a whitelist of columns and operators, quotes every value on the server, and runs the chain as `kc_detective`, a `NOLOGIN` role that can only `SELECT` from `kc_suspects`.

**The answer stays in the vault.** The culprit lives in `kc_private.culprits`, a schema the detective role can't touch, with RLS on top. `kc_null_hint` reveals the thief only when they slipped through a `NULL`, and `kc_accuse` checks your accusation on the server.

**Realtime is the room.** Every query lands in `kc_queries` and every solve in `kc_solves`, both streamed over Supabase Realtime to the live feed and the `kc_leaderboard` view. Presence counts the detectives on the case.

## Run locally

Requires **Node.js 20.19+** (or 22.12+).

```sh
gh repo clone Collaboration95/kaya-caper
cd kaya-caper
npm install && npm run dev
```

Open the URL Vite prints (**http://localhost:5173** by default). The app talks to the hosted Supabase project out of the box. To use your own, apply [`supabase/migrations/`](supabase/migrations/) and [`supabase/seed.sql`](supabase/seed.sql), insert the culprit row (the last line of the seed file shows how), then set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. If Supabase can't be reached, the board falls back to a local WHERE engine with the same three-valued logic.

Each screen also opens directly from its hash route:

| Screen | Route |
| --- | --- |
| Landing (autoplay) | `/` |
| One-tap join | `#/join` |
| Case briefing | `#/brief` |
| Board | `#/board` |
| Win or lose | `#/result` |
| Leaderboard and live feed | `#/leaderboard` |

<details>
<summary><strong>Repository guide and more screenshots</strong></summary>

| Path | What's there |
| --- | --- |
| [`src/screens/`](src/screens/) | Landing, join, briefing, board, result and leaderboard |
| [`src/components/`](src/components/) | Query builder, suspect grid, clue card, NULL reveal, dossier, accuse overlay, live feed |
| [`src/lib/api.ts`](src/lib/api.ts) | Supabase client: anonymous sign-in, RPCs, Realtime and Presence |
| [`src/sql/engine.ts`](src/sql/engine.ts) | Chip tokens, the WHERE parser and the offline three-valued engine |
| [`supabase/`](supabase/) | Migration (tables, roles, RLS, RPCs, Realtime) and the seeded suspects |
| [`src/data/`](src/data/) | The case, its clues and the 64 seeded suspects |
| [`src/art/`](src/art/) | Detective Kopi, the suspects and the props, all drawn as SVG |
| [`docs/images/`](docs/images/), [`docs/art/`](docs/art/) | README artwork, screenshots and the autoplay GIF |

| Landing | Handcuff slam | NULL reveal on a phone |
| --- | --- | --- |
| ![Landing page at laptop width](docs/images/landing.png) | ![The handcuffs slam onto Ah Huat](docs/images/accuse.png) | ![The NULL reveal on a phone](docs/images/phone-null-reveal.png) |

</details>

---

Kaya Caper is an independent project built for Supabase Builder Day Singapore. Detective Kopi, all 64 suspects and the last kaya toast are drawn in code.
