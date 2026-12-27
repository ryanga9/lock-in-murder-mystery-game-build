import { test } from "node:test";
import assert from "node:assert/strict";
import { join, newRoom, setScenario, start, tick, GameError } from "../src/game/engine";
import { viewFor } from "../src/game/view";
import { getScenario } from "../src/game/scenarios";
import { T0, seeded } from "./helpers";

const s = getScenario("orpheum");

function room(n: number) {
  const r = newRoom("TEST", "blackwood", T0);
  for (let i = 0; i < n; i++) join(r, { id: `p${i}`, name: `Player ${i}`, tokenHash: `hash-${i}` }, T0);
  return r;
}

test("host can switch the case in the lobby; nobody else can, and not mid-round", () => {
  const r = room(5);
  assert.throws(() => setScenario(r, "p1", "orpheum"), GameError);
  assert.throws(() => setScenario(r, "p0", "nope"), GameError);
  setScenario(r, "p0", "orpheum");
  assert.equal(viewFor(r, "p1", T0).scenario.title, s.title);
  start(r, "p0", T0, seeded(3));
  assert.throws(() => setScenario(r, "p0", "blackwood"), GameError);
  assert.equal(r.scenarioId, "orpheum");
});

for (const s of [getScenario("orpheum"), getScenario("aurora"), getScenario("starlight")]) {
for (const n of [5, 9, 14]) {
  test(`${s.id} @${n}: before the reveal no view carries the solution or another player's secrets`, () => {
    const r = room(n);
    setScenario(r, "p0", s.id);
    start(r, "p0", T0, seeded(n));
    tick(r, T0);
    const game = r.game!;
    const solution = [s.solution.headline, s.solution.motive, s.solution.method, s.solution.epilogue, s.culpritBrief.truth];
    for (const viewer of r.players) {
      const body = JSON.stringify(viewFor(r, viewer.id, T0));
      for (const text of solution) {
        const mine = game.assignments[viewer.id] === s.solution.culpritId && text === s.culpritBrief.truth;
        if (!mine) assert.ok(!body.includes(text), "solution text leaked");
      }
      for (const other of r.players.filter((p) => p.id !== viewer.id)) {
        for (const card of game.hands[other.id]) assert.ok(!body.includes(s.cards[card].text), `${card} leaked`);
        const c = s.characters.find((x) => x.id === game.assignments[other.id])!;
        assert.ok(!body.includes(c.secret), "secret leaked");
      }
    }
  });
}

test(`${s.id}: proof and clearing cards exist, and public text never names the culprit`, () => {
  for (const line of [...s.solution.proof, ...s.solution.cleared]) for (const id of line.cardIds) assert.ok(s.cards[id], id);
  const publicText = [...s.opening, s.keyQuestion, s.teaser, ...s.timeline.map((t) => t.text)].join(" ");
  const culprit = s.characters.find((c) => c.id === s.solution.culpritId)!;
  for (const part of culprit.name.split(" ")) assert.ok(!publicText.includes(part), part);
});
}
