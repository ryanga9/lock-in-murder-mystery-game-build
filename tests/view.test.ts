import { test } from "node:test";
import assert from "node:assert/strict";
import { culpritPlayerId, sealPick, submit, tick, vote } from "../src/game/engine";
import { viewFor } from "../src/game/view";
import { getScenario } from "../src/game/scenarios";
import type { Room } from "../src/game/types";
import { T0, expire, ids, started } from "./helpers";

const scenario = getScenario("blackwood");

/** Strings that must never appear in a view unless that viewer is entitled to them. */
function secretsOf(room: Room, pid: string): string[] {
  const game = room.game!;
  const c = scenario.characters.find((x) => x.id === game.assignments[pid])!;
  const cards = game.hands[pid].map((id) => scenario.cards[id].text);
  if (c.id === scenario.solution.culpritId) {
    return [...cards, scenario.culpritBrief.truth, scenario.culpritBrief.dangers];
  }
  return [...cards, c.truth, c.secret];
}

const solutionStrings = [
  scenario.solution.headline,
  scenario.solution.motive,
  scenario.solution.method,
  scenario.solution.epilogue,
  scenario.culpritBrief.truth,
  ...scenario.solution.proof.map((p) => p.text),
];

/** Drive a round, calling `check` in every phase before the reveal. */
function playThrough(room: Room, check: (room: Room) => void) {
  const culprit = culpritPlayerId(room);
  const others = ids(room).filter((id) => id !== culprit);
  check(room); // briefing
  expire(room);
  check(room); // interviews
  expire(room);
  for (const id of ids(room)) submit(room, id, room.game!.hands[id][0]);
  check(room); // evidence, all sealed
  tick(room, room.deadline! - 1);
  for (const id of ids(room)) sealPick(room, id, id === culprit ? others[0] : others[1]);
  check(room); // seal, all picked
  tick(room, room.deadline! - 1);
  check(room); // discussion
  expire(room);
  for (const id of ids(room)) vote(room, id, id === culprit ? others[0] : culprit);
  check(room); // vote, all cast
}

test("someone without a seat sees the roster and nothing about the case", () => {
  const room = started(6);
  playThrough(room, (r) => {
    for (const viewer of [null, "not-a-player"]) {
      const view = viewFor(r, viewer, T0);
      assert.equal(view.youId, null);
      assert.equal(view.you, undefined);
      assert.equal(view.caseFile, undefined);
      assert.equal(view.board, undefined);
      assert.equal(view.reveal, undefined);
      assert.ok(view.players.every((p) => p.characterId === null && p.done === false));
      const json = JSON.stringify(view);
      for (const pid of ids(r)) for (const s of secretsOf(r, pid)) assert.ok(!json.includes(s));
    }
  });
});

for (const n of [5, 8, 11, 14]) {
  test(`@${n}: before the reveal no player's view contains another player's secrets`, () => {
    const room = started(n);
    playThrough(room, (r) => {
      const published = new Set(r.game!.board?.entries.map((e) => scenario.cards[e.cardId].text) ?? []);
      for (const viewer of ids(r)) {
        const json = JSON.stringify(viewFor(r, viewer, T0));
        for (const other of ids(r)) {
          if (other === viewer) continue;
          for (const s of secretsOf(r, other)) {
            if (published.has(s)) continue; // on the Evidence Board: public by design
            assert.ok(!json.includes(s), `${viewer} can see ${other}'s "${s.slice(0, 40)}…" in ${r.phase}`);
          }
        }
      }
    });
  });

  test(`@${n}: before the reveal no view contains the solution or names a culprit`, () => {
    const room = started(n);
    const culprit = culpritPlayerId(room);
    playThrough(room, (r) => {
      for (const viewer of ids(r)) {
        const view = viewFor(r, viewer, T0);
        assert.equal(view.reveal, undefined);
        const json = JSON.stringify(view);
        if (viewer !== culprit) {
          assert.equal(view.you!.team, "investigator");
          assert.equal(view.you!.dangers, null);
          for (const s of solutionStrings) assert.ok(!json.includes(s));
          assert.ok(!json.includes('"culprit"'));
        }
        assert.ok(!json.includes("tokenHash") && !json.includes("hash-"));
      }
    });
  });
}

test("the host gets no more than any other player", () => {
  const room = started(6);
  const host = room.hostId;
  playThrough(room, (r) => {
    const hostView = viewFor(r, host, T0);
    const otherView = viewFor(r, ids(r).find((id) => id !== host)!, T0);
    assert.deepEqual(Object.keys(hostView).sort(), Object.keys(otherView).sort());
    assert.deepEqual(Object.keys(hostView.you!).sort(), Object.keys(otherView.you!).sort());
  });
});

test("everyone's view has the same shape during the Seal step, culprit included", () => {
  const room = started(6);
  const culprit = culpritPlayerId(room);
  expire(room);
  expire(room);
  for (const id of ids(room)) submit(room, id, room.game!.hands[id][0]);
  tick(room, room.deadline! - 1);
  assert.equal(room.phase, "seal");
  const shape = (pid: string) => {
    const v = viewFor(room, pid, T0);
    return [Object.keys(v).sort(), Object.keys(v.you!).sort(), v.envelopes, v.players.map((p) => p.done)];
  };
  const inv = ids(room).find((id) => id !== culprit)!;
  assert.deepEqual(shape(culprit), shape(inv));
  // After picking, the public "done" flags don't distinguish burn from headline.
  sealPick(room, culprit, inv);
  sealPick(room, inv, culprit);
  const a = viewFor(room, ids(room).find((id) => id !== culprit && id !== inv)!, T0);
  assert.equal(a.players.find((p) => p.id === culprit)!.done, true);
  assert.equal(a.players.find((p) => p.id === inv)!.done, true);
  assert.ok(!JSON.stringify(a).includes("sealPicks"));
});

test("other players' sealed cards, picks and votes stay hidden until the reveal", () => {
  const room = started(5);
  const culprit = culpritPlayerId(room);
  const [a, b] = ids(room).filter((id) => id !== culprit);
  expire(room);
  expire(room);
  submit(room, a, room.game!.hands[a][2]);
  const sealedText = scenario.cards[room.game!.hands[a][2]].text;
  assert.ok(!JSON.stringify(viewFor(room, b, T0)).includes(sealedText));
  assert.equal(viewFor(room, a, T0).you!.submission, room.game!.hands[a][2]);
  assert.equal(viewFor(room, b, T0).you!.submission, undefined);
  expire(room);
  expire(room);
  expire(room);
  vote(room, a, culprit);
  const bView = viewFor(room, b, T0);
  assert.equal(bView.you!.vote, null);
  assert.ok(!("votes" in bView));
  assert.equal(bView.players.find((p) => p.id === a)!.done, true);
});

test("a burned card stays off the board and out of every other view until the reveal", () => {
  const room = started(5);
  const culprit = culpritPlayerId(room);
  const [victim, witness] = ids(room).filter((id) => id !== culprit);
  expire(room);
  expire(room);
  for (const id of ids(room)) submit(room, id, room.game!.hands[id][0]);
  tick(room, room.deadline! - 1);
  sealPick(room, culprit, victim);
  expire(room);
  const burnedText = scenario.cards[room.game!.hands[victim][0]].text;
  const view = viewFor(room, witness, T0);
  assert.equal(view.board!.burnedPlayerId, victim);
  assert.equal(view.board!.entries.length, 4);
  assert.ok(!JSON.stringify(view).includes(burnedText));
  expire(room);
  expire(room);
  assert.equal(room.phase, "reveal");
  assert.equal(viewFor(room, witness, T0).reveal!.burnedCard!.text, burnedText);
});

test("the reveal shows the culprit, the proof and every vote to seated players only", () => {
  const room = started(7);
  playThrough(room, () => {});
  tick(room, room.deadline! - 1);
  assert.equal(room.phase, "reveal");
  const culprit = culpritPlayerId(room);
  const view = viewFor(room, ids(room)[1], T0);
  assert.equal(view.reveal!.culpritPlayerId, culprit);
  assert.equal(view.reveal!.outcome, "investigators");
  assert.equal(Object.keys(view.reveal!.votes).length, 7);
  assert.ok(view.reveal!.proof.length >= 4);
  assert.equal(view.reveal!.cleared.length, 6);
  assert.equal(viewFor(room, null, T0).reveal, undefined);
});

test("narration: public lines name no suspect, and reveal lines arrive only at the reveal", () => {
  const { revealCaught, revealEscaped, ...publicLines } = scenario.narration;
  const spoken = Object.values(publicLines).flat().join(" ");
  for (const c of scenario.characters) {
    for (const word of c.name.split(" ").filter((w) => w.length > 3 && !scenario.title.includes(w))) {
      assert.ok(!spoken.includes(word), `narration names ${c.name}`);
    }
  }
  const room = started(5);
  const [a] = ids(room);
  const v = viewFor(room, a, T0);
  assert.deepEqual(v.narration, scenario.narration.briefing);
  const body = JSON.stringify(v);
  for (const line of [...revealCaught, ...revealEscaped]) assert.ok(!body.includes(line));
  assert.equal(viewFor(room, null, T0).narration, undefined);
});
