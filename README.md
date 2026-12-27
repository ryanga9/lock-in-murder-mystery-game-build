# Lock-in

*Everyone has an alibi. Someone's lying.*

An original social-deduction murder mystery for 5–14 people in one room. Talk
happens out loud; phones deliver each player's character, secret and evidence.
A round takes 15–20 minutes (nearer 25 with a full table of 14). Four cases ship: **The Last Toast at Blackwood Lodge**, **Curtain Down at the Orpheum**, **Last Stop on the Aurora Express** and **Fireworks at Starlight Pier**. The host picks one in the lobby.

Rules as shipped are at `/rules` (source: `src/app/rules/page.tsx`).

## Local setup

```bash
npm install
npm run dev          # http://localhost:3000
```

With no environment variables, rooms are kept in process memory, which is fine
for one local server. To use Redis locally, copy `.env.example` to `.env.local`
and fill in the Upstash REST URL and token.

```bash
npm test             # rules, secret visibility, evidence, voting, case structure
npm run typecheck
npm run lint
npm run build
```

Full game in isolated mobile browsers, one per player (needs Playwright available to Node; set `PLAYERS` to anything from 5 to 14):

```bash
npm run build && npx next start -p 3100 &
BASE_URL=http://localhost:3100 PLAYERS=6 node e2e/full-game.mjs
# also works against production: BASE_URL=https://your-site.vercel.app
```

## Deployment (Vercel)

1. Create/link the project: `vercel link`.
2. Add a Redis store: Vercel dashboard → project → **Storage** → **Upstash for
   Redis** (free plan) → connect to all environments. This sets
   `KV_REST_API_URL` and `KV_REST_API_TOKEN`. (CLI: `vercel integration add
   upstash/upstash-kv --billing-plan free`.)
3. `vercel deploy --prod`.

On Vercel the app refuses to run without those variables rather than fall back
to memory, because memory is not shared between function instances.

`e2e/upstash-shim.mjs` and `e2e/concurrency.mjs` exercise the Redis adapter
against a local `redis-server` and race players across two server instances;
see the comments at the top of each.

## Narrator

One phone can read the game aloud: tap the speaker in the top bar (or the card
in the lobby). It uses the phone's built-in voice through the browser's speech
API, so there are no audio files and nothing to host. Behind the voice it plays a
score synthesised live with the Web Audio API (`src/lib/score.ts`), which fades
out when the voice stops. The lines live in each
scenario's `narration` block and are sent by the server per phase; the reveal
lines are only sent at the reveal.

## Known limits

- Each case has one fixed solution. A group can play each case once.
- A dead phone can't be skipped during Evidence, the Seal or a vote; the table
  waits for that step's timer (90, 40 and 60 seconds). Its first card is sealed
  automatically.
- If the host's phone is silent for three minutes, any player may take over
  hosting. Hosting does not pass back automatically.
- Clients poll every 1.5 s. On the Upstash free plan (500k commands a month at
  the time of writing; check your plan) budget roughly 5,000–15,000 commands
  per game depending on table size.
- Room codes are four letters and unguessable only in the casual sense. A
  stranger who finds a lobby can take a seat (the host can remove them) but can
  never read another player's secrets.

## How it works

| Path | What it is |
| --- | --- |
| `src/game/engine.ts` | The rules as pure functions over one `Room` document. Phase changes and deadlines live in `tick()`, which runs on every request, so no device has to stay online. |
| `src/game/view.ts` | The only place client-visible data is built, per viewer. Roles, hands, sealed cards, picks, votes and the solution never leave the server except through here. |
| `src/game/scenarios/` | Case content. Server-only. |
| `src/server/store.ts` | Room storage with compare-and-set on a version number (Lua script on Upstash Redis). |
| `src/server/rooms.ts` | Load → change → save with retry; session-secret hashing; room codes. |
| `src/app/api/rooms/**` | Create, join, read (polled every 1.5 s), act. |
| `src/components/Room.tsx` | The whole in-room UI. |

A player's identity is a random secret generated in their browser and kept in
`localStorage`; the server stores only its SHA-256. The room code grants nothing
except the right to take an empty seat in the lobby.

## Adding another mystery

1. Copy `src/game/scenarios/orpheum.ts` (the second case, added exactly this way) to a new file and rewrite the content. Give each character a look in `src/components/Portrait.tsx` under the same id.
   The shape is defined in `src/game/scenarios/types.ts`: characters (the first
   `minPlayers` are the core cast), cards, a `deals` table for every supported
   player count, the culprit's private brief, and the `solution` shown at the
   reveal.
2. Register it in `src/game/scenarios/index.ts`.
3. Run `npm test`. `tests/scenario.test.ts` checks every registered case at
   every player count: all core cards are dealt, the culprit holds no proof,
   three lines of proof survive any one burned envelope, and every innocent can
   be cleared by a card in someone else's hand.
4. Rooms currently open the default case (`DEFAULT_SCENARIO_ID`). To let hosts
   choose, pass a scenario id to `createRoom` from `POST /api/rooms` and add a
   picker to the lobby; the engine already reads everything from
   `room.scenarioId`.

A case may have one fixed culprit (as Blackwood does; say so in `spoilerNote`)
or you can register several variants of a case as separate scenarios.
