import "server-only";
import type { CardView, GameState, Room, RoomView } from "./types";
import { getScenario, listScenarios } from "./scenarios";
import type { Scenario } from "./scenarios/types";
import { AWAY_MS, HOST_CLAIM_MS, MAX_EXTENSIONS, culpritPlayerId } from "./engine";

// The single gate between stored state and a browser. Everything a client
// ever receives is built here, for one specific viewer. If a field is not
// added in this file it cannot leak.

function cardView(scenario: Scenario, id: string): CardView {
  const c = scenario.cards[id];
  return { id: c.id, title: c.title, kind: c.kind, text: c.text };
}

function doneIds(room: Room, game: GameState | null): Set<string> {
  if (!game) return new Set();
  switch (room.phase) {
    case "briefing":
    case "interviews":
    case "discussion":
      return new Set(game.ready);
    case "evidence":
      return new Set(Object.keys(game.submissions));
    case "seal":
      return new Set(Object.keys(game.sealPicks));
    case "vote":
      return new Set(Object.keys(game.votes));
    case "runoff":
      return new Set(Object.keys(game.runoff?.votes ?? {}));
    default:
      return new Set();
  }
}

export function viewFor(room: Room, viewerId: string | null, now: number): RoomView {
  const scenario = getScenario(room.scenarioId);
  const game = room.game;
  const seated = viewerId !== null && room.players.some((p) => p.id === viewerId);
  const you = seated ? viewerId : null;
  const done = doneIds(room, game);
  const host = room.players.find((p) => p.id === room.hostId);

  const view: RoomView = {
    code: room.code,
    v: room.v,
    phase: room.phase,
    deadline: room.deadline,
    serverNow: now,
    round: room.round,
    hostId: room.hostId,
    youId: you,
    joinable: room.phase === "lobby" && room.players.length < scenario.maxPlayers,
    hostAway: !host || now - host.lastSeen >= HOST_CLAIM_MS,
    extensionsLeft: game ? MAX_EXTENSIONS - game.extensionsUsed : MAX_EXTENSIONS,
    cases: listScenarios().map((s) => ({ id: s.id, title: s.title, teaser: s.teaser })),
    scenario: {
      id: scenario.id,
      title: scenario.title,
      teaser: scenario.teaser,
      spoilerNote: scenario.spoilerNote,
      minPlayers: scenario.minPlayers,
      maxPlayers: scenario.maxPlayers,
    },
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.id === room.hostId,
      away: now - p.lastSeen >= AWAY_MS,
      // Only seated players learn who has acted or which character anyone is.
      done: you ? done.has(p.id) : false,
      characterId: you && game ? game.assignments[p.id] : null,
    })),
  };

  // Anyone who is not seated gets the lobby roster and nothing else.
  if (!you) return view;
  if (!game) {
    view.narration = scenario.narration.lobby;
    return view;
  }
  if (room.phase !== "reveal" && room.phase !== "lobby") view.narration = scenario.narration[room.phase];

  const characterOf = (pid: string) =>
    scenario.characters.find((c) => c.id === game.assignments[pid])!;

  view.caseFile = {
    victim: scenario.victim,
    accusationPrompt: scenario.accusationPrompt,
    opening: scenario.opening,
    timeline: scenario.timeline,
    keyQuestion: scenario.keyQuestion,
    cast: room.players.map((p) => {
      const c = characterOf(p.id);
      return {
        characterId: c.id,
        playerId: p.id,
        name: c.name,
        role: c.role,
        sigil: c.sigil,
        intro: c.intro,
        statement: c.statement,
      };
    }),
  };

  const mine = characterOf(you);
  const isCulprit = mine.id === scenario.solution.culpritId;
  const hand = game.hands[you];
  view.you = {
    characterId: mine.id,
    team: isCulprit ? "culprit" : "investigator",
    truth: isCulprit ? scenario.culpritBrief.truth : mine.truth,
    secret: isCulprit ? "" : mine.secret,
    advice: isCulprit ? scenario.culpritBrief.advice : mine.advice,
    dangers: isCulprit ? scenario.culpritBrief.dangers : null,
    lead: scenario.cards[hand[0]].lead,
    hand: hand.map((id) => cardView(scenario, id)),
    ready: game.ready.includes(you),
    vote: game.votes[you] ?? null,
    runoffVote: game.runoff?.votes[you] ?? null,
  };
  if (you in game.submissions) view.you.submission = game.submissions[you];
  if (you in game.sealPicks) view.you.sealPick = game.sealPicks[you];

  if (room.phase === "seal") {
    view.envelopes = room.players
      .filter((p) => typeof game.submissions[p.id] === "string")
      .map((p) => p.id);
  }

  if (game.board) {
    view.board = {
      entries: game.board.entries.map((e) => ({
        playerId: e.playerId,
        card: cardView(scenario, e.cardId),
        headline: e.playerId === game.board!.headlinePlayerId,
      })),
      burnedPlayerId: game.board.burnedPlayerId,
      heldBack: game.board.heldBack,
    };
  }

  if (room.phase === "runoff" && game.runoff) {
    view.runoffCandidates = game.runoff.candidates;
  }

  if (room.phase === "reveal" && game.result) {
    const s = scenario.solution;
    const inPlay = new Set(Object.values(game.hands).flat());
    const onBoard = new Set(game.board?.entries.map((e) => e.cardId) ?? []);
    const burnedId = game.board?.burnedPlayerId ?? null;
    const burnedCardId = burnedId ? game.submissions[burnedId] : null;
    view.reveal = {
      culpritPlayerId: culpritPlayerId(room),
      culpritCharacterId: s.culpritId,
      accusedId: game.result.accusedId,
      outcome: game.result.outcome,
      reason: game.result.reason,
      headline: s.headline,
      motive: s.motive,
      method: s.method,
      timeline: s.timeline,
      proof: s.proof
        .map((p) => ({
          title: p.title,
          text: p.text,
          cards: p.cardIds
            .filter((id) => inPlay.has(id))
            .map((id) => ({ ...cardView(scenario, id), onBoard: onBoard.has(id) })),
        }))
        .filter((p) => p.cards.length > 0),
      cleared: s.cleared
        .filter((c) => Object.values(game.assignments).includes(c.characterId))
        .map((c) => ({
          characterId: c.characterId,
          text: c.text,
          secret: scenario.characters.find((x) => x.id === c.characterId)!.secret,
        })),
      epilogue: s.epilogue,
      votes: game.votes,
      runoff: game.runoff,
      burnedPlayerId: burnedId,
      burnedCard: typeof burnedCardId === "string" ? cardView(scenario, burnedCardId) : null,
    };
    const culprit = scenario.characters.find((c) => c.id === scenario.solution.culpritId)!;
    const culpritPlayer = room.players.find((p) => p.id === view.reveal!.culpritPlayerId);
    const lines = game.result.outcome === "investigators" ? scenario.narration.revealCaught : scenario.narration.revealEscaped;
    view.narration = [
      ...lines.map((l) => l.replace("{culprit}", culprit.name).replace("{player}", culpritPlayer?.name ?? "someone")),
      scenario.solution.motive,
      scenario.solution.epilogue,
    ];
  }

  return view;
}
