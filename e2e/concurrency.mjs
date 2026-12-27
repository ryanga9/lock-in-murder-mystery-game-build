// Races eight players across two server instances that share one store.
//   A=http://localhost:3101 B=http://localhost:3102 node e2e/concurrency.mjs
const A = process.env.A ?? "http://localhost:3101";
const B = process.env.B ?? A;
const base = (i) => (i % 2 ? B : A);
let failures = 0;
const check = (ok, msg) => (console.log(`${ok ? "  ok  " : "  FAIL"} ${msg}`), ok || failures++);
const post = async (url, body, secret) => {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(secret ? { Authorization: `Bearer ${secret}` } : {}) },
    body: JSON.stringify(body),
  });
  return { status: r.status, json: await r.json() };
};
const secrets = Array.from({ length: 9 }, (_, i) => `secret-${i}-${"x".repeat(30)}`);
const created = await post(`${A}/api/rooms`, { name: "P0", secret: secrets[0] });
const code = created.json.code;
const act = (i, body) => post(`${base(i)}/api/rooms/${code}/action`, body, secrets[i]);
const state = async (i) => (await fetch(`${base(i)}/api/rooms/${code}`, { headers: { Authorization: `Bearer ${secrets[i]}` } })).json();

// Eight guests race for seven seats, each sending the join twice.
const joins = await Promise.all(
  [1, 2, 3, 4, 5, 6, 7, 8].flatMap((i) => [0, 1].map(() => post(`${base(i)}/api/rooms/${code}/join`, { name: `P${i}`, secret: secrets[i] }))),
);
let s = await state(0);
check(s.players.length === 8, `8 seats after 16 racing joins from 9 people (got ${s.players.length})`);
check(new Set(s.players.map((p) => p.name)).size === 8, "no duplicate seats");
check(joins.filter((j) => j.status === 409).length === 2, "the ninth person was refused twice, nobody else was");
const seated = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => s.players.some((p) => p.name === `P${i}`));

await Promise.all([act(0, { type: "start" }), act(0, { type: "start" }), act(0, { type: "start" })]);
const views = await Promise.all(seated.map(state));
check(views.every((v) => v.phase === "briefing" && v.round === 1), "three racing Starts began exactly one round");
check(views.filter((v) => v.you.team === "culprit").length === 1, "one culprit; both instances agree on the deal");
check(new Set(views.map((v) => v.you.characterId)).size === 8, "eight distinct characters");

const all = (fn) => Promise.all(seated.flatMap((i, k) => [fn(i, k), fn(i, k)]));
let r = await all((i) => act(i, { type: "ready", phase: "briefing" }));
check(r.every((x) => x.status === 200 || x.status === 409) && (await state(0)).phase === "interviews", "16 racing Ready taps → Interviews (once)");
await all((i) => act(i, { type: "ready", phase: "interviews" }));
check((await state(seated[1])).phase === "evidence", "→ Evidence");
r = await all((i, k) => act(i, { type: "submit", phase: "evidence", cardId: views[k].you.hand[0].id }));
check(r.every((x) => x.status === 200 || x.status === 409), "racing duplicate submissions all answered cleanly");
s = await state(seated[2]);
check(s.phase === "seal" && s.envelopes.length === 8, "→ Seal with exactly 8 envelopes");
await all((i) => act(i, { type: "seal", phase: "seal", targetId: null }));
s = await state(seated[3]);
check(s.phase === "discussion" && s.board.entries.length === 8 && s.board.burnedPlayerId === null, "→ board has 8 cards, none burned");
await all((i) => act(i, { type: "ready", phase: "discussion" }));
const culprit = seated[views.findIndex((v) => v.you.team === "culprit")];
const culpritId = views.find((v) => v.you.team === "culprit").youId;
const otherId = views.find((v) => v.you.team !== "culprit").youId;
await all((i) => act(i, { type: "vote", phase: "vote", targetId: i === culprit ? otherId : culpritId }));
s = await state(seated[4]);
check(s.phase === "reveal" && Object.keys(s.reveal.votes).length === 8, "→ Reveal with exactly 8 votes counted");
check(s.reveal.outcome === "investigators" && s.reveal.accusedId === culpritId, "result is consistent");
console.log(failures ? `\n${failures} FAILED` : "\nALL CHECKS PASSED");
process.exit(failures ? 1 : 0);
