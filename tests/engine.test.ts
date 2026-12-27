import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DURATIONS,
  GameError,
  claimHost,
  culpritPlayerId,
  extend,
  join,
  ready,
  removePlayer,
  sealPick,
  skip,
  start,
  submit,
  tick,
  toLobby,
  vote,
} from "../src/game/engine";
import type { Room } from "../src/game/types";
import { T0, expire, ids, lobby, seeded, started } from "./helpers";

const throwsCode = (fn: () => unknown, code: string) =>
  assert.throws(fn, (e: unknown) => e instanceof GameError && e.code === code);

function toEvidence(room: Room) {
  expire(room); // briefing
  expire(room); // interviews
  assert.equal(room.phase, "evidence");
}

function submitAll(room: Room) {
  for (const id of ids(room)) submit(room, id, room.game!.hands[id][0]);
  tick(room, room.deadline! - 1000);
}

function toVote(room: Room) {
  toEvidence(room);
  submitAll(room);
  expire(room); // seal
  expire(room); // discussion
  assert.equal(room.phase, "vote");
}

// ── Lobby ─────────────────────────────────────────────────────────────────

test("join is idempotent on the session secret", () => {
  const room = lobby(3);
  const again = join(room, { id: "other", name: "Different", tokenHash: "hash-1" }, T0);
  assert.equal(again.id, "p1");
  assert.equal(room.players.length, 3);
});

test("join rejects duplicate names, a full room and a game in progress", () => {
  const room = lobby(14);
  throwsCode(() => join(room, { id: "x", name: "New", tokenHash: "h" }, T0), "full");
  const small = lobby(5);
  throwsCode(() => join(small, { id: "x", name: "player 1", tokenHash: "h" }, T0), "name-taken");
  start(small, "p0", T0, seeded(1));
  throwsCode(() => join(small, { id: "x", name: "Late", tokenHash: "h" }, T0), "in-progress");
  // ...but a seated player reconnecting mid-game gets their own seat back.
  assert.equal(join(small, { id: "x", name: "whatever", tokenHash: "hash-2" }, T0).id, "p2");
});

test("only the host starts, and only with at least 5 players", () => {
  const room = lobby(4);
  throwsCode(() => start(room, "p1", T0, seeded(1)), "not-host");
  throwsCode(() => start(room, "p0", T0, seeded(1)), "too-few");
});

test("a second Start tap does not re-deal", () => {
  const room = started(6);
  const before = JSON.stringify(room.game);
  start(room, "p0", T0 + 5, seeded(99));
  assert.equal(JSON.stringify(room.game), before);
  assert.equal(room.round, 1);
});

test("exactly one culprit at every player count", () => {
  for (let n = 5; n <= 14; n++) {
    for (let seed = 1; seed <= 20; seed++) {
      const room = started(n, seed);
      const chars = Object.values(room.game!.assignments);
      assert.equal(chars.filter((c) => c === "marlowe").length, 1);
      assert.equal(new Set(chars).size, n);
    }
  }
});

test("host leaving the lobby hands hosting on; kicks are host-only", () => {
  const room = lobby(3);
  throwsCode(() => removePlayer(room, "p1", "p2"), "not-host");
  removePlayer(room, "p0", "p0");
  assert.equal(room.hostId, "p1");
  const live = started(5);
  throwsCode(() => removePlayer(live, "p0", "p1"), "wrong-phase");
});

test("an absent host can be replaced, a present one cannot", () => {
  const room = lobby(3);
  throwsCode(() => claimHost(room, "p1", T0 + 10_000), "host-present");
  throwsCode(() => claimHost(room, "p1", T0 + 60_000), "host-present");
  claimHost(room, "p1", T0 + 200_000);
  assert.equal(room.hostId, "p1");
});

// ── Phase changes ─────────────────────────────────────────────────────────

test("phases advance on their deadline with nobody acting", () => {
  const room = started(5);
  const seen = [room.phase];
  for (let i = 0; i < 10 && room.deadline !== null; i++) {
    expire(room);
    seen.push(room.phase);
  }
  // Cards are auto-sealed, nobody burns, nobody votes: the culprit escapes.
  assert.deepEqual(seen, ["briefing", "interviews", "evidence", "seal", "discussion", "vote", "reveal"]);
  assert.equal(room.game!.board!.entries.length, 5);
  assert.deepEqual(room.game!.result, { accusedId: null, outcome: "culprit", reason: "no-votes" });
});

test("a long silence does not skip several phases at once without giving time", () => {
  const room = started(5);
  const late = T0 + 60 * 60 * 1000;
  tick(room, late);
  assert.equal(room.phase, "interviews");
  assert.ok(room.deadline! > late + (DURATIONS.interviews - 10) * 1000);
});

test("talking phases end early only when everyone is ready", () => {
  const room = started(5);
  for (const id of ids(room).slice(0, 4)) ready(room, id);
  assert.equal(tick(room, T0 + 1000), false);
  ready(room, "p4");
  ready(room, "p4");
  tick(room, T0 + 2000);
  assert.equal(room.phase, "interviews");
  assert.deepEqual(room.game!.ready, []);
  assert.equal(room.deadline, T0 + 2000 + DURATIONS.interviews * 1000);
});

test("host can extend talking phases a limited number of times, and skip", () => {
  const room = started(5);
  throwsCode(() => extend(room, "p0"), "wrong-phase");
  expire(room);
  const d = room.deadline!;
  throwsCode(() => extend(room, "p1"), "not-host");
  extend(room, "p0");
  extend(room, "p0");
  extend(room, "p0");
  assert.equal(room.deadline, d + 180_000);
  throwsCode(() => extend(room, "p0"), "no-extensions");
  skip(room, "p0", T0 + 5);
  assert.equal(room.phase, "evidence");
  throwsCode(() => skip(room, "p0", T0 + 6), "wrong-phase");
});

test("actions for a phase that is over are rejected", () => {
  const room = started(5);
  throwsCode(() => submit(room, "p0", room.game!.hands.p0[0]), "wrong-phase");
  throwsCode(() => vote(room, "p0", "p1"), "wrong-phase");
  toVote(room);
  throwsCode(() => ready(room, "p0"), "wrong-phase");
  throwsCode(() => submit(room, "p0", room.game!.hands.p0[0]), "wrong-phase");
});

// ── Evidence ──────────────────────────────────────────────────────────────

test("a submission is locked, idempotent, and must come from your own hand", () => {
  const room = started(5);
  toEvidence(room);
  const [a, b] = room.game!.hands.p0;
  throwsCode(() => submit(room, "p0", room.game!.hands.p1[0]), "bad-card");
  submit(room, "p0", a);
  submit(room, "p0", a); // double tap
  throwsCode(() => submit(room, "p0", b), "locked");
  throwsCode(() => submit(room, "p0", null), "locked");
  assert.equal(room.game!.submissions.p0, a);
});

test("the culprit's pick burns that envelope; everything else is published", () => {
  const room = started(6);
  toEvidence(room);
  submitAll(room);
  assert.equal(room.phase, "seal");
  const culprit = culpritPlayerId(room);
  const victim = ids(room).find((id) => id !== culprit)!;
  for (const id of ids(room)) sealPick(room, id, id === culprit ? victim : null);
  tick(room, room.deadline! - 1);
  assert.equal(room.phase, "discussion");
  const board = room.game!.board!;
  assert.equal(board.burnedPlayerId, victim);
  assert.equal(board.entries.length, 5);
  assert.ok(!board.entries.some((e) => e.playerId === victim));
});

test("an investigator's pick never burns anything; it sets the headline", () => {
  const room = started(5);
  toEvidence(room);
  submitAll(room);
  const culprit = culpritPlayerId(room);
  const inv = ids(room).filter((id) => id !== culprit);
  for (const id of inv) sealPick(room, id, inv[2]);
  sealPick(room, culprit, null);
  tick(room, room.deadline! - 1);
  const board = room.game!.board!;
  assert.equal(board.burnedPlayerId, null);
  assert.equal(board.entries.length, 5);
  assert.equal(board.entries[0].playerId, inv[2]);
  assert.equal(board.headlinePlayerId, inv[2]);
});

test("the culprit may burn their own envelope, pass, or simply run out of time", () => {
  for (const mode of ["self", "pass", "timeout"] as const) {
    const room = started(5);
    toEvidence(room);
    submitAll(room);
    const culprit = culpritPlayerId(room);
    if (mode === "self") sealPick(room, culprit, culprit);
    if (mode === "pass") sealPick(room, culprit, null);
    expire(room);
    assert.equal(room.phase, "discussion");
    assert.equal(room.game!.board!.burnedPlayerId, mode === "self" ? culprit : null);
  }
});

test("a seal pick is locked and must name a real envelope", () => {
  const room = started(5);
  toEvidence(room);
  for (const id of ids(room).slice(0, 4)) submit(room, id, room.game!.hands[id][0]);
  submit(room, "p4", null);
  tick(room, room.deadline! - 1);
  assert.equal(room.phase, "seal");
  throwsCode(() => sealPick(room, "p0", "p4"), "bad-target");
  sealPick(room, "p0", "p1");
  sealPick(room, "p0", "p1");
  throwsCode(() => sealPick(room, "p0", "p2"), "locked");
});

test("missing the evidence deadline seals your first card; holding back is explicit", () => {
  const room = started(5);
  toEvidence(room);
  for (const id of ids(room).slice(0, 3)) submit(room, id, room.game!.hands[id][1]);
  submit(room, "p3", null);
  expire(room);
  assert.equal(room.phase, "seal");
  assert.equal(room.game!.submissions.p4, room.game!.hands.p4[0]);
  expire(room);
  assert.deepEqual(room.game!.board!.heldBack, ["p3"]);
  assert.equal(room.game!.board!.entries.length, 4);
  // Too late to add a card once the step has closed.
  throwsCode(() => submit(room, "p3", room.game!.hands.p3[0]), "wrong-phase");
});

test("if everyone holds back, the Seal step is skipped", () => {
  const room = started(5);
  toEvidence(room);
  for (const id of ids(room)) submit(room, id, null);
  tick(room, room.deadline! - 1);
  assert.equal(room.phase, "discussion");
  assert.equal(room.game!.board!.entries.length, 0);
});

test("published evidence cannot change afterwards", () => {
  const room = started(5);
  toEvidence(room);
  submitAll(room);
  expire(room);
  const board = JSON.stringify(room.game!.board);
  throwsCode(() => sealPick(room, "p0", "p1"), "wrong-phase");
  expire(room);
  assert.equal(JSON.stringify(room.game!.board), board);
});

// ── Voting ────────────────────────────────────────────────────────────────

function castAll(room: Room, pick: (voter: string) => string | null) {
  for (const id of ids(room)) {
    const target = pick(id);
    if (target) vote(room, id, target);
  }
}

test("a unique top vote for the culprit wins it for the investigators", () => {
  const room = started(5);
  toVote(room);
  const culprit = culpritPlayerId(room);
  const other = ids(room).find((id) => id !== culprit)!;
  castAll(room, (v) => (v === culprit ? other : culprit));
  tick(room, room.deadline! - 1);
  assert.equal(room.phase, "reveal");
  assert.deepEqual(room.game!.result, { accusedId: culprit, outcome: "investigators", reason: "accused-culprit" });
});

test("accusing an innocent player means the culprit wins", () => {
  const room = started(7);
  toVote(room);
  const culprit = culpritPlayerId(room);
  const [patsy, second] = ids(room).filter((id) => id !== culprit);
  castAll(room, (v) => (v === patsy ? second : patsy));
  tick(room, room.deadline! - 1);
  assert.deepEqual(room.game!.result, { accusedId: patsy, outcome: "culprit", reason: "accused-innocent" });
});

test("votes are locked, and nobody votes for themselves or a stranger", () => {
  const room = started(5);
  toVote(room);
  throwsCode(() => vote(room, "p0", "p0"), "bad-target");
  throwsCode(() => vote(room, "p0", "nobody"), "bad-target");
  vote(room, "p0", "p1");
  vote(room, "p0", "p1");
  throwsCode(() => vote(room, "p0", "p2"), "locked");
  assert.equal(Object.keys(room.game!.votes).length, 1);
});

test("unsent votes are not counted; one vote is enough to accuse", () => {
  const room = started(5);
  toVote(room);
  const culprit = culpritPlayerId(room);
  const voter = ids(room).find((id) => id !== culprit)!;
  vote(room, voter, culprit);
  expire(room);
  assert.equal(room.game!.result!.outcome, "investigators");
});

test("a tie goes to one runoff among the tied players only", () => {
  const room = started(6);
  toVote(room);
  const culprit = culpritPlayerId(room);
  const [a, b, c, d, e] = ids(room).filter((id) => id !== culprit);
  // 3 for the culprit, 3 for a.
  vote(room, a, culprit);
  vote(room, b, culprit);
  vote(room, c, culprit);
  vote(room, culprit, a);
  vote(room, d, a);
  vote(room, e, a);
  tick(room, room.deadline! - 1);
  assert.equal(room.phase, "runoff");
  assert.deepEqual(room.game!.runoff!.candidates.slice().sort(), [a, culprit].sort());
  throwsCode(() => vote(room, b, c), "bad-target");
  throwsCode(() => vote(room, a, a), "bad-target");
  for (const v of [a, b, c, d]) vote(room, v, culprit);
  vote(room, culprit, a);
  vote(room, e, a);
  tick(room, room.deadline! - 1);
  assert.equal(room.phase, "reveal");
  assert.equal(room.game!.result!.accusedId, culprit);
  assert.equal(room.game!.result!.outcome, "investigators");
});

test("a tied runoff, or one nobody votes in, lets the culprit escape", () => {
  const tied = started(6);
  toVote(tied);
  const culprit = culpritPlayerId(tied);
  const [a, b, c, d, e] = ids(tied).filter((id) => id !== culprit);
  const split = () => {
    vote(tied, a, culprit);
    vote(tied, b, culprit);
    vote(tied, c, culprit);
    vote(tied, culprit, a);
    vote(tied, d, a);
    vote(tied, e, a);
  };
  split();
  tick(tied, tied.deadline! - 1);
  split();
  tick(tied, tied.deadline! - 1);
  assert.deepEqual(tied.game!.result, { accusedId: null, outcome: "culprit", reason: "runoff-tie" });

  const silent = started(5);
  toVote(silent);
  vote(silent, "p0", "p1");
  vote(silent, "p1", "p0");
  expire(silent);
  assert.equal(silent.phase, "runoff");
  expire(silent);
  assert.deepEqual(silent.game!.result, { accusedId: null, outcome: "culprit", reason: "no-votes" });
});

test("back to the lobby keeps seats and re-deals on the next start", () => {
  const room = started(5);
  toVote(room);
  expire(room);
  throwsCode(() => toLobby(room, "p1"), "not-host");
  toLobby(room, "p0");
  assert.equal(room.phase, "lobby");
  assert.equal(room.game, null);
  assert.equal(room.players.length, 5);
  join(room, { id: "p5", name: "Newcomer", tokenHash: "hash-5" }, T0);
  start(room, "p0", T0, seeded(3));
  assert.equal(room.round, 2);
  assert.equal(Object.keys(room.game!.assignments).length, 6);
});

test("names are trimmed safely, never through the middle of an emoji", () => {
  const room = lobby(1);
  const p = join(room, { id: "e", name: "  abcdefghijklmno😀zzz\u0000 ", tokenHash: "h-e" }, T0);
  assert.equal(p.name, "abcdefghijklmno😀");
  assert.equal(JSON.stringify(p.name), JSON.stringify(p.name).toWellFormed());
  throwsCode(() => join(room, { id: "f", name: " \u0000 ", tokenHash: "h-f" }, T0), "bad-name");
});

test("a full table of fourteen plays through, with longer talking time", () => {
  const room = started(14);
  expire(room);
  assert.equal(room.phase, "interviews");
  assert.equal(room.deadline! - (T0 + DURATIONS.briefing * 1000), (DURATIONS.interviews + 6 * 30) * 1000);
  expire(room);
  submitAll(room);
  const culprit = culpritPlayerId(room);
  for (const id of ids(room)) sealPick(room, id, id === culprit ? ids(room).find((x) => x !== culprit)! : null);
  tick(room, room.deadline! - 1);
  assert.equal(room.game!.board!.entries.length, 13);
  expire(room);
  for (const id of ids(room)) vote(room, id, id === culprit ? ids(room).find((x) => x !== culprit)! : culprit);
  tick(room, room.deadline! - 1);
  assert.equal(room.game!.result!.outcome, "investigators");
});
