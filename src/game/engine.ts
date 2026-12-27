import "server-only";
import type { GameState, Phase, Room, StoredPlayer } from "./types";
import { getScenario, listScenarios } from "./scenarios";

// The rules of Lock-in as pure functions over a Room. Every function mutates
// the room it is given (callers pass a private copy) and takes `now` so that
// deadlines are decided by the server clock and are trivially testable.

/** Phase lengths in seconds. */
export const DURATIONS: Record<Exclude<Phase, "lobby" | "reveal">, number> = {
  briefing: 150,
  interviews: 300,
  evidence: 90,
  seal: 40,
  discussion: 180,
  vote: 60,
  runoff: 40,
};

export const EXTEND_SECONDS = 60;
export const MAX_EXTENSIONS = 3;
/** A player who hasn't polled for this long is shown as away. */
export const AWAY_MS = 20_000;
/** Seat's lastSeen is rewritten at most this often. */
export const TOUCH_MS = 8_000;
/**
 * Any player may take over hosting once the host has been away this long.
 * Generous on purpose: a locked phone stops polling, and phones are meant to
 * be face down while the table talks.
 */
export const HOST_CLAIM_MS = 180_000;
export const MAX_NAME = 16;

export class GameError extends Error {
  constructor(
    public code: string,
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export type Rng = () => number;

export function newRoom(code: string, scenarioId: string, now: number): Room {
  getScenario(scenarioId);
  return {
    code,
    v: 0,
    scenarioId,
    createdAt: now,
    hostId: "",
    players: [],
    phase: "lobby",
    deadline: null,
    round: 0,
    game: null,
  };
}

export function cleanName(raw: unknown): string {
  if (typeof raw !== "string") throw new GameError("bad-name", "Enter a name.");
  // Cut by code point, never through the middle of an emoji, and drop control
  // characters so the stored JSON is always well-formed.
  const name = Array.from(raw.replace(/[\u0000-\u001f\u007f\ud800-\udfff]/gu, "").replace(/\s+/g, " ").trim())
    .slice(0, MAX_NAME)
    .join("")
    .trim();
  if (!name) throw new GameError("bad-name", "Enter a name.");
  return name;
}

export function findByToken(room: Room, tokenHash: string | null): StoredPlayer | null {
  if (!tokenHash) return null;
  return room.players.find((p) => p.tokenHash === tokenHash) ?? null;
}

/**
 * Seat a player. Idempotent on the session secret: a retried or double-tapped
 * join returns the seat that already exists.
 */
export function join(
  room: Room,
  input: { id: string; name: unknown; tokenHash: string },
  now: number,
): StoredPlayer {
  const existing = findByToken(room, input.tokenHash);
  if (existing) return existing;
  const scenario = getScenario(room.scenarioId);
  if (room.phase !== "lobby") {
    throw new GameError("in-progress", "This game has already started. Ask the host to let you in for the next round.", 409);
  }
  if (room.players.length >= scenario.maxPlayers) {
    throw new GameError("full", `This room is full (${scenario.maxPlayers} players).`, 409);
  }
  const name = cleanName(input.name);
  if (room.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    throw new GameError("name-taken", "Someone in this room already has that name.", 409);
  }
  const player: StoredPlayer = {
    id: input.id,
    name,
    tokenHash: input.tokenHash,
    joinedAt: now,
    lastSeen: now,
  };
  room.players.push(player);
  if (!room.hostId) room.hostId = player.id;
  return player;
}

function requirePlayer(room: Room, playerId: string): StoredPlayer {
  const p = room.players.find((x) => x.id === playerId);
  if (!p) throw new GameError("not-seated", "You are not in this room.", 403);
  return p;
}

function requireHost(room: Room, playerId: string) {
  requirePlayer(room, playerId);
  if (room.hostId !== playerId) throw new GameError("not-host", "Only the host can do that.", 403);
}

function requirePhase(room: Room, ...phases: Phase[]): GameState {
  if (!phases.includes(room.phase)) {
    throw new GameError("wrong-phase", "That step is already over.", 409);
  }
  return room.game as GameState;
}

/** Leave the lobby, or (as host) remove someone from it. Lobby only. */
export function removePlayer(room: Room, actorId: string, targetId: string) {
  requirePlayer(room, actorId);
  if (room.phase !== "lobby") {
    throw new GameError("wrong-phase", "Seats are locked while a round is in progress.", 409);
  }
  if (actorId !== targetId && room.hostId !== actorId) {
    throw new GameError("not-host", "Only the host can remove players.", 403);
  }
  room.players = room.players.filter((p) => p.id !== targetId);
  if (room.hostId === targetId) room.hostId = room.players[0]?.id ?? "";
}

export function shuffle<T>(items: T[], rng: Rng): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Bigger tables get longer to talk: extra seconds per player beyond eight. */
export const LARGE_TABLE_BONUS: Partial<Record<Phase, number>> = { interviews: 30, discussion: 20, seal: 3 };

export function phaseSeconds(phase: Exclude<Phase, "lobby" | "reveal">, players: number): number {
  return DURATIONS[phase] + (LARGE_TABLE_BONUS[phase] ?? 0) * Math.max(0, players - 8);
}

function setPhase(room: Room, phase: Phase, now: number) {
  room.phase = phase;
  room.deadline =
    phase === "lobby" || phase === "reveal" ? null : now + phaseSeconds(phase, room.players.length) * 1000;
  if (room.game) {
    room.game.ready = [];
    room.game.extensionsUsed = 0;
  }
}

/** Deal characters and cards. Idempotent: a second Start tap is ignored. */
export function start(room: Room, actorId: string, now: number, rng: Rng) {
  requireHost(room, actorId);
  if (room.phase !== "lobby") return;
  const scenario = getScenario(room.scenarioId);
  const n = room.players.length;
  if (n < scenario.minPlayers) {
    throw new GameError("too-few", `You need at least ${scenario.minPlayers} players to start.`);
  }
  if (n > scenario.maxPlayers) {
    throw new GameError("too-many", `This case seats at most ${scenario.maxPlayers}.`);
  }
  const deal = scenario.deals[n];
  const cast = shuffle(scenario.characters.slice(0, n), rng);
  const assignments: Record<string, string> = {};
  const hands: Record<string, string[]> = {};
  room.players.forEach((p, i) => {
    assignments[p.id] = cast[i].id;
    hands[p.id] = deal[cast[i].id].slice();
  });
  room.game = {
    assignments,
    hands,
    ready: [],
    submissions: {},
    sealPicks: {},
    board: null,
    votes: {},
    runoff: null,
    result: null,
    extensionsUsed: 0,
  };
  room.round += 1;
  setPhase(room, "briefing", now);
}

export function culpritPlayerId(room: Room): string {
  const scenario = getScenario(room.scenarioId);
  const game = room.game as GameState;
  const id = Object.keys(game.assignments).find(
    (pid) => game.assignments[pid] === scenario.solution.culpritId,
  );
  if (!id) throw new Error("No culprit seated");
  return id;
}

/** "I'm ready" during Briefing, Interviews or Final Discussion. */
export function ready(room: Room, playerId: string) {
  requirePlayer(room, playerId);
  const game = requirePhase(room, "briefing", "interviews", "discussion");
  if (!game.ready.includes(playerId)) game.ready.push(playerId);
}

/** Seal one card in an envelope, or hold back with `null`. Locked once made. */
export function submit(room: Room, playerId: string, cardId: string | null) {
  requirePlayer(room, playerId);
  const game = requirePhase(room, "evidence");
  if (cardId !== null && !game.hands[playerId]?.includes(cardId)) {
    throw new GameError("bad-card", "That card is not in your hand.");
  }
  if (playerId in game.submissions) {
    if (game.submissions[playerId] === cardId) return; // retry / double tap
    throw new GameError("locked", "Your envelope is already sealed.", 409);
  }
  game.submissions[playerId] = cardId;
}

function envelopeIds(room: Room): string[] {
  const game = room.game as GameState;
  return room.players.filter((p) => typeof game.submissions[p.id] === "string").map((p) => p.id);
}

/**
 * The Seal step. Everyone taps one envelope or passes. For investigators the
 * pick nominates the headline exhibit; for the culprit it burns the envelope.
 */
export function sealPick(room: Room, playerId: string, targetId: string | null) {
  requirePlayer(room, playerId);
  const game = requirePhase(room, "seal");
  if (targetId !== null && !envelopeIds(room).includes(targetId)) {
    throw new GameError("bad-target", "That player has no envelope.");
  }
  if (playerId in game.sealPicks) {
    if (game.sealPicks[playerId] === targetId) return;
    throw new GameError("locked", "Your choice is already locked in.", 409);
  }
  game.sealPicks[playerId] = targetId;
}

/** One private vote for another player. Locked once cast. */
export function vote(room: Room, playerId: string, targetId: string) {
  requirePlayer(room, playerId);
  const game = requirePhase(room, "vote", "runoff");
  if (targetId === playerId) throw new GameError("bad-target", "You can't vote for yourself.");
  if (!room.players.some((p) => p.id === targetId)) {
    throw new GameError("bad-target", "That player is not in this game.");
  }
  const ballots = room.phase === "vote" ? game.votes : (game.runoff as NonNullable<GameState["runoff"]>).votes;
  if (room.phase === "runoff" && !game.runoff!.candidates.includes(targetId)) {
    throw new GameError("bad-target", "The runoff is only between the tied suspects.");
  }
  if (playerId in ballots) {
    if (ballots[playerId] === targetId) return;
    throw new GameError("locked", "Your vote is already cast.", 409);
  }
  ballots[playerId] = targetId;
}

/** Host: add a minute to a talking phase. */
export function extend(room: Room, actorId: string) {
  requireHost(room, actorId);
  const game = requirePhase(room, "interviews", "discussion");
  if (game.extensionsUsed >= MAX_EXTENSIONS) {
    throw new GameError("no-extensions", "No more extensions for this phase.");
  }
  game.extensionsUsed += 1;
  room.deadline = (room.deadline ?? 0) + EXTEND_SECONDS * 1000;
}

/** Host: end a talking phase now. */
export function skip(room: Room, actorId: string, now: number) {
  requireHost(room, actorId);
  requirePhase(room, "briefing", "interviews", "discussion");
  room.deadline = now;
  tick(room, now);
}

/** Host: send everyone back to the lobby (after the reveal, or to abandon a round). */
export function toLobby(room: Room, actorId: string) {
  requireHost(room, actorId);
  if (room.phase === "lobby") return;
  room.game = null;
  room.phase = "lobby";
  room.deadline = null;
}

/** The host picks the case, in the lobby only. */
export function setScenario(room: Room, actorId: string, scenarioId: string) {
  requireHost(room, actorId);
  if (room.phase !== "lobby") throw new GameError("wrong-phase", "The case can only be changed in the lobby.", 409);
  if (!listScenarios().some((s) => s.id === scenarioId)) throw new GameError("bad-request", "Unknown case.");
  const next = getScenario(scenarioId);
  if (room.players.length > next.maxPlayers) {
    throw new GameError("too-many", `That case seats at most ${next.maxPlayers}.`);
  }
  room.scenarioId = scenarioId;
}

/** Take over hosting when the host has been away for a while. */
export function claimHost(room: Room, actorId: string, now: number) {
  requirePlayer(room, actorId);
  if (room.hostId === actorId) return;
  const host = room.players.find((p) => p.id === room.hostId);
  if (host && now - host.lastSeen < HOST_CLAIM_MS) {
    throw new GameError("host-present", "The host is still here.", 409);
  }
  room.hostId = actorId;
}

/** Record that a player is connected. Returns true if state changed. */
export function touch(room: Room, playerId: string, now: number): boolean {
  const p = room.players.find((x) => x.id === playerId);
  if (!p || now - p.lastSeen < TOUCH_MS) return false;
  p.lastSeen = now;
  return true;
}

function everyone(room: Room, done: (id: string) => boolean): boolean {
  return room.players.length > 0 && room.players.every((p) => done(p.id));
}

function publishBoard(room: Room) {
  const game = room.game as GameState;
  const culprit = culpritPlayerId(room);
  const envelopes = envelopeIds(room);
  const burnPick = game.sealPicks[culprit] ?? null;
  const burned = burnPick && envelopes.includes(burnPick) ? burnPick : null;

  // Headline: the envelope most investigators asked to see first.
  const counts: Record<string, number> = {};
  for (const [pid, target] of Object.entries(game.sealPicks)) {
    if (pid === culprit || !target || target === burned) continue;
    counts[target] = (counts[target] ?? 0) + 1;
  }
  const surviving = envelopes.filter((id) => id !== burned);
  let headline: string | null = null;
  for (const id of surviving) {
    if ((counts[id] ?? 0) > (headline ? counts[headline] ?? 0 : 0)) headline = id;
  }
  const ordered = headline ? [headline, ...surviving.filter((id) => id !== headline)] : surviving;
  game.board = {
    entries: ordered.map((playerId) => ({ playerId, cardId: game.submissions[playerId] as string })),
    burnedPlayerId: burned,
    heldBack: room.players.filter((p) => !envelopes.includes(p.id)).map((p) => p.id),
    headlinePlayerId: headline,
  };
}

function tally(ballots: Record<string, string>): { top: string[]; total: number } {
  const counts: Record<string, number> = {};
  let total = 0;
  for (const target of Object.values(ballots)) {
    counts[target] = (counts[target] ?? 0) + 1;
    total++;
  }
  const max = Math.max(0, ...Object.values(counts));
  return { top: Object.keys(counts).filter((id) => counts[id] === max), total };
}

function accuse(room: Room, accusedId: string) {
  const game = room.game as GameState;
  const guilty = accusedId === culpritPlayerId(room);
  game.result = {
    accusedId,
    outcome: guilty ? "investigators" : "culprit",
    reason: guilty ? "accused-culprit" : "accused-innocent",
  };
}

/**
 * Advance the room as far as the clock and completed actions allow. Called on
 * every read and write, by any player, so no single device has to stay online
 * for the game to keep moving. Returns true if anything changed.
 */
export function tick(room: Room, now: number): boolean {
  let changed = false;
  for (let guard = 0; guard < 12; guard++) {
    const game = room.game;
    if (!game || room.deadline === null) break;
    const expired = now >= room.deadline;
    // A phase that ends early starts the next one from `now`; one that expires
    // starts the next from its own deadline, so late polls don't stretch time.
    const at = expired ? Math.max(room.deadline, now - 5_000) : now;
    const allReady = everyone(room, (id) => game.ready.includes(id));

    if (room.phase === "briefing") {
      if (!expired && !allReady) break;
      setPhase(room, "interviews", at);
    } else if (room.phase === "interviews") {
      if (!expired && !allReady) break;
      setPhase(room, "evidence", at);
    } else if (room.phase === "evidence") {
      if (!expired && !everyone(room, (id) => id in game.submissions)) break;
      // Anyone who ran out of time has their first card sealed for them, so a
      // dead phone never costs the table its evidence. Holding back is a choice.
      for (const p of room.players) {
        if (!(p.id in game.submissions)) game.submissions[p.id] = game.hands[p.id][0];
      }
      if (envelopeIds(room).length > 0) {
        setPhase(room, "seal", at);
      } else {
        publishBoard(room);
        setPhase(room, "discussion", at);
      }
    } else if (room.phase === "seal") {
      if (!expired && !everyone(room, (id) => id in game.sealPicks)) break;
      for (const p of room.players) if (!(p.id in game.sealPicks)) game.sealPicks[p.id] = null;
      publishBoard(room);
      setPhase(room, "discussion", at);
    } else if (room.phase === "discussion") {
      if (!expired && !allReady) break;
      setPhase(room, "vote", at);
    } else if (room.phase === "vote") {
      if (!expired && !everyone(room, (id) => id in game.votes)) break;
      const { top, total } = tally(game.votes);
      if (total === 0) {
        game.result = { accusedId: null, outcome: "culprit", reason: "no-votes" };
        setPhase(room, "reveal", at);
      } else if (top.length === 1) {
        accuse(room, top[0]);
        setPhase(room, "reveal", at);
      } else {
        // Keep seat order so the runoff list is stable for everyone.
        game.runoff = {
          candidates: room.players.filter((p) => top.includes(p.id)).map((p) => p.id),
          votes: {},
        };
        setPhase(room, "runoff", at);
      }
    } else if (room.phase === "runoff") {
      const runoff = game.runoff as NonNullable<GameState["runoff"]>;
      if (!expired && !everyone(room, (id) => id in runoff.votes)) break;
      const { top, total } = tally(runoff.votes);
      if (total > 0 && top.length === 1) accuse(room, top[0]);
      else game.result = { accusedId: null, outcome: "culprit", reason: total === 0 ? "no-votes" : "runoff-tie" };
      setPhase(room, "reveal", at);
    } else {
      break;
    }
    changed = true;
  }
  return changed;
}
