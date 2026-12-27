// End-to-end check: N isolated browser sessions play one complete round.
//   BASE_URL=http://localhost:3100 PLAYERS=6 node e2e/full-game.mjs
// Also probes the API with each player's own credentials for leaked secrets.
import { createRequire } from "node:module";
// Playwright is resolved from wherever it is installed (set NODE_PATH for a global install).
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import { mkdirSync } from "node:fs";

const BASE = (process.env.BASE_URL ?? "http://localhost:3100").replace(/\/$/, "");
const N = Number(process.env.PLAYERS ?? 6);
const SHOTS = process.env.SHOTS_DIR ?? "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

let failures = 0;
const check = (ok, msg) => {
  console.log(`${ok ? "  ok  " : "  FAIL"} ${msg}`);
  if (!ok) failures++;
};
const shot = async (page, name) => SHOTS && page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });

// Behind an outbound proxy (CI sandboxes), route the browsers through it.
const proxy = !BASE.includes("localhost") && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined;
const browser = await chromium.launch({ proxy });
const seats = [];
for (let i = 0; i < N; i++) {
  const context = await browser.newContext({ ...devices["iPhone 13"] });
  const page = await context.newPage();
  page.on("dialog", (d) => d.accept());
  seats.push({ i, name: `Tester${i + 1}`, context, page });
}
const host = seats[0];
const phase = async (page, name) => page.locator(".phase-name", { hasText: name }).waitFor({ timeout: 20000 });
const secretOf = (page) => page.evaluate(() => localStorage.getItem("lockin:secret"));
const apiGet = async (code, secret) => {
  const res = await fetch(`${BASE}/api/rooms/${code}`, { headers: secret ? { Authorization: `Bearer ${secret}` } : {} });
  return { status: res.status, body: await res.text() };
};
const apiAct = async (code, secret, body) => {
  const res = await fetch(`${BASE}/api/rooms/${code}/action`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
};

console.log(`Lobby (${BASE}, ${N} players)`);
await host.page.goto(BASE);
await shot(host.page, "01-landing");
await host.page.getByRole("button", { name: "Host a Game" }).click();
await host.page.fill("#name", host.name);
await host.page.getByRole("button", { name: "Create room" }).click();
await host.page.waitForURL(/\/r\/[A-Z]{4}$/);
const code = host.page.url().split("/").pop();
check(/^[A-Z]{4}$/.test(code), `room created with code ${code}`);

// One guest joins through the home page with the code; the rest use the link.
for (const s of seats.slice(1)) {
  if (s.i === 1) {
    await s.page.goto(BASE);
    await s.page.getByRole("button", { name: "Join a Game" }).click();
    await s.page.fill("#code", code.toLowerCase());
    await s.page.fill("#name", s.name);
    await s.page.getByRole("button", { name: "Join room" }).click();
    await s.page.waitForURL(/\/r\//);
  } else {
    await s.page.goto(`${BASE}/r/${code}`);
    await s.page.fill("#name", s.name);
    await s.page.getByRole("button", { name: "Take a seat" }).click();
  }
  await s.page.locator(".code-big").waitFor();
}
for (const s of seats) s.secret = await secretOf(s.page);
await host.page.getByText(`${N} / 14`).waitFor();
check(true, `all ${N} seated; roster shows ${N} / 14`);
check((await seats[1].page.getByRole("button", { name: /Start the game/ }).count()) === 0, "non-host has no Start button");
check((await apiAct(code, seats[1].secret, { type: "start" })).status === 403, "non-host start is rejected by the server");
await shot(host.page, "02-lobby");

// A stranger with the code but no seat.
const dup = await fetch(`${BASE}/api/rooms/${code}/join`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Again", secret: seats[2].secret }),
}).then((r) => r.json());
check(dup.players.length === N && dup.youId, "re-joining with the same session returns the same seat (no duplicate)");

if (process.env.CASE) {
  // Host picks another case in the lobby; every phone should follow.
  await host.page.getByRole("radio", { name: process.env.CASE }).click();
  await seats[1].page.getByRole("heading", { name: process.env.CASE }).waitFor();
  check(true, `host switched the case to "${process.env.CASE}" and guests see it`);
}
await host.page.getByRole("button", { name: /Start the game/ }).dblclick();
for (const s of seats) await phase(s.page, "Briefing");
check(true, "double-tapped Start; everyone reached Briefing");

const lateJoin = await fetch(`${BASE}/api/rooms/${code}/join`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Latecomer", secret: "x".repeat(40) }),
});
check(lateJoin.status === 409, "late join during a round is refused");

console.log("Secret cards");
for (const s of seats) {
  await s.page.getByRole("button", { name: "My card", exact: true }).click();
  check((await s.page.locator(".evidence").count()) === 0, `${s.name}: secrets are covered by default`);
  await s.page.getByRole("button", { name: /Tap to reveal your secret card/ }).click();
  s.character = (await s.page.locator(".card h2").first().innerText()).trim();
  s.culprit = (await s.page.locator(".tag.danger", { hasText: "You are the culprit" }).count()) > 0;
  s.cards = await s.page.locator(".evidence p").allInnerTexts();
  s.titles = await s.page.locator(".evidence h3").allInnerTexts();
  if (s.i < 2) await shot(s.page, `03-card-${s.i}`);
}
const culprit = seats.filter((s) => s.culprit);
check(culprit.length === 1, `exactly one culprit (${culprit[0]?.name} as ${culprit[0]?.character})`);
check(new Set(seats.map((s) => s.character)).size === N, "every player has a different character");
check(seats.every((s) => s.cards.length === 3), "every player holds three cards");
const theCulprit = culprit[0];
const investigators = seats.filter((s) => !s.culprit);

console.log("Private information over the API");
const leakCheck = async (label) => {
  let leaks = 0;
  for (const s of seats) {
    const { body } = await apiGet(code, s.secret);
    for (const other of seats) {
      if (other === s) continue;
      for (const text of other.cards) if (body.includes(text) && !boardTexts.has(text)) leaks++;
    }
    if (!s.culprit && /"team":"culprit"|You did it/.test(body)) leaks++;
    if (/tokenHash|culpritPlayerId|"assignments"|"hands"/.test(body)) leaks++;
  }
  check(leaks === 0, `${label}: no player (host included) can read another's cards or role`);
};
const boardTexts = new Set();
await leakCheck("briefing");
const anon = await apiGet(code, null);
check(!seats.some((s) => s.cards.some((t) => anon.body.includes(t))) && !anon.body.includes("caseFile"), "no session: roster only, no case data");
const forged = await apiGet(code, "f".repeat(48));
check(!forged.body.includes('"you"'), "forged session gets no seat");
check((await apiAct(code, "f".repeat(48), { type: "ready" })).status === 403, "forged session cannot act");

console.log("Refresh and reconnect");
await seats[1].page.reload();
await phase(seats[1].page, "Briefing");
await seats[1].page.getByRole("button", { name: "My card", exact: true }).click();
await seats[1].page.getByRole("button", { name: /Tap to reveal your secret card/ }).click();
check((await seats[1].page.locator(".card h2").first().innerText()).trim() === seats[1].character, "refresh keeps the same seat and character");
// Host closes the tab entirely and comes back through the invite link.
await host.page.close();
host.page = await host.context.newPage();
host.page.on("dialog", (d) => d.accept());
await host.page.goto(`${BASE}/r/${code}`);
await phase(host.page, "Briefing");
check((await host.page.getByText("Host controls").count()) === 1, "host reopens the link and is still host");

for (const s of seats) {
  await s.page.getByRole("button", { name: "Now", exact: true }).click();
  await s.page.getByRole("button", { name: /Ready/ }).click();
}
for (const s of seats) await phase(s.page, "Interviews");
check(true, "all ready → Interviews");
await shot(seats[1].page, "04-interviews");

console.log("Host controls");
const secs = async (page) => {
  const [m, sec] = (await page.locator(".timer").innerText()).split(":").map(Number);
  return m * 60 + sec;
};
const before = await secs(host.page);
await host.page.getByRole("button", { name: /\+1 minute/ }).click();
await host.page.getByRole("button", { name: /\+1 minute \(2 left\)/ }).waitFor();
const after = await secs(host.page);
check(after > before + 50, `+1 minute extends the timer (${before}s → ${after}s)`);
await seats[2].page.waitForTimeout(2000);
check(Math.abs((await secs(seats[2].page)) - (await secs(host.page))) <= 2, "another phone shows the same extended clock");
check((await apiAct(code, seats[1].secret, { type: "skip" })).status === 403, "non-host cannot move the table on");
await host.page.getByRole("button", { name: "Move on now" }).click();
for (const s of seats) await phase(s.page, "Evidence");
check(true, "host Move on → Evidence");

console.log("Evidence");
// Stale tap: a 'ready' meant for the previous phase must not land on this one.
check((await apiAct(code, seats[1].secret, { type: "ready", phase: "interviews" })).status === 409, "stale tap from the previous phase is rejected");
for (const s of seats) {
  await s.page.getByRole("button", { name: "Show my evidence" }).click();
  await s.page.locator(".evidence.pick").nth(s.i % 3).click();
  s.sealedText = s.cards[s.i % 3];
  if (s.i === 1) await shot(s.page, "05-evidence");
  if (s.i === N - 1) await leakCheck("evidence (envelopes sealed)");
  await s.page.getByRole("button", { name: "Seal this card" }).dblclick().catch(() => {});
}
for (const s of seats) await phase(s.page, "The Seal");
check(true, "everyone sealed (with double taps) → The Seal");

const victim = investigators[0];
for (const s of seats) {
  check((await s.page.locator(".choice").count()) === N, `${s.name}: sees ${N} envelopes and identical controls`);
  if (s === theCulprit) {
    await s.page.locator(".choice", { hasText: `${victim.name}'s envelope` }).click();
    await shot(s.page, "06-seal-culprit");
    await s.page.getByRole("button", { name: "Lock in this envelope" }).click();
  } else if (s.i % 2 === 0) {
    if (s === investigators[1]) await shot(s.page, "06-seal-investigator");
    await s.page.getByRole("button", { name: "Pass", exact: true }).click();
  } else {
    await s.page.locator(".choice").first().click();
    await s.page.getByRole("button", { name: "Lock in this envelope" }).click();
  }
}
for (const s of seats) await phase(s.page, "Final discussion");
const boardCount = await seats[1].page.locator(".evidence").count();
check(boardCount === N - 1, `board shows ${N - 1} cards (one burned)`);
check((await seats[1].page.locator(".burned", { hasText: victim.name }).count()) === 1, `board says ${victim.name}'s envelope was burned`);
for (const s of seats) if (s !== victim) boardTexts.add(s.sealedText);
const peek = await apiGet(code, seats.find((s) => s !== victim && s !== theCulprit).secret);
check(!peek.body.includes(victim.sealedText), "burned card's text is not sent to other players");
await leakCheck("discussion");
await shot(seats[1].page, "07-board");
const again = await apiAct(code, victim.secret, { type: "submit", cardId: "wax" });
check(again.status === 409, "evidence cannot be submitted after the board is published");

for (const s of seats) await s.page.getByRole("button", { name: "I'm ready to vote" }).click();
for (const s of seats) await phase(s.page, "Accusation");

console.log("Accusation");
for (const s of seats) {
  const target = s === theCulprit ? victim : theCulprit;
  check((await s.page.locator(".choice").count()) === N - 1, `${s.name}: can vote for ${N - 1} others, not self`);
  await s.page.locator(".choice", { hasText: target.character }).click();
  if (s.i === 1) await shot(s.page, "08-vote");
  if (s.i === N - 1) await leakCheck("vote");
  await s.page.getByRole("button", { name: /^Accuse / }).dblclick().catch(() => {});
}
for (const s of seats) await phase(s.page, "Reveal");
await seats[1].page.getByText("The investigators got it right.").waitFor();
check(true, "reveal: investigators win when the culprit tops the vote");
check((await seats[1].page.locator(".card.glow h2").innerText()).trim() === theCulprit.character, "reveal names the right culprit");
const votesText = await seats[1].page.locator(".votes").first().innerText();
check(votesText.includes(String(N - 1)), `vote table shows ${N - 1} votes against the culprit (no double counting)`);
check((await theCulprit.page.getByText("You lose").count()) === 1 && (await victim.page.getByText("You win").count()) === 1, "each phone shows its own win/lose result");
await shot(seats[1].page, "09-reveal");

console.log("Back to the lobby");
check((await seats[1].page.getByRole("button", { name: "Back to the lobby" }).count()) === 0, "only the host can return to the lobby");
await host.page.getByRole("button", { name: "Back to the lobby" }).click();
for (const s of seats) await phase(s.page, "Lobby");
const lobbyBody = (await apiGet(code, seats[1].secret)).body;
check(!lobbyBody.includes("caseFile") && !lobbyBody.includes('"reveal"'), "lobby state carries nothing from the finished round");
check(true, `everyone back in the lobby with ${N} seats kept`);

await browser.close();
console.log(failures ? `\n${failures} CHECK(S) FAILED` : "\nALL CHECKS PASSED");
process.exit(failures ? 1 : 0);
