// Types shared by server and browser. Nothing in this file carries secrets:
// RoomView is the already-filtered shape that one specific player may see.

import type { CardKind, TimelineEntry } from "./scenarios/types";

export type Phase =
  | "lobby"
  | "briefing"
  | "interviews"
  | "evidence"
  | "seal"
  | "discussion"
  | "vote"
  | "runoff"
  | "reveal";

export type Team = "investigator" | "culprit";

export type Outcome = "investigators" | "culprit";
export type ResultReason =
  | "accused-culprit"
  | "accused-innocent"
  | "runoff-tie"
  | "no-votes";

// ── Stored state (server only) ────────────────────────────────────────────

export interface StoredPlayer {
  id: string;
  name: string;
  /** sha256 of the player's private session secret. */
  tokenHash: string;
  joinedAt: number;
  lastSeen: number;
}

export interface GameState {
  /** playerId -> characterId */
  assignments: Record<string, string>;
  /** playerId -> card ids */
  hands: Record<string, string[]>;
  ready: string[];
  /** playerId -> card id, or null for "held back". Absent = not yet chosen. */
  submissions: Record<string, string | null>;
  /** playerId -> target playerId, or null for "pass". */
  sealPicks: Record<string, string | null>;
  board: null | {
    entries: { playerId: string; cardId: string }[];
    burnedPlayerId: string | null;
    heldBack: string[];
    headlinePlayerId: string | null;
  };
  votes: Record<string, string>;
  runoff: null | { candidates: string[]; votes: Record<string, string> };
  result: null | {
    accusedId: string | null;
    outcome: Outcome;
    reason: ResultReason;
  };
  extensionsUsed: number;
}

export interface Room {
  code: string;
  /** Version counter for optimistic concurrency. */
  v: number;
  scenarioId: string;
  createdAt: number;
  hostId: string;
  players: StoredPlayer[];
  phase: Phase;
  /** Epoch ms when the current phase expires; null when untimed. */
  deadline: number | null;
  round: number;
  game: GameState | null;
}

// ── Views (what a browser receives) ───────────────────────────────────────

export interface CardView {
  id: string;
  title: string;
  kind: CardKind;
  text: string;
}

export interface PlayerView {
  id: string;
  name: string;
  isHost: boolean;
  away: boolean;
  /** Has this player finished the current phase's action? */
  done: boolean;
  characterId: string | null;
}

export interface CastView {
  characterId: string;
  playerId: string;
  name: string;
  role: string;
  sigil: string;
  intro: string;
  statement: string;
}

export interface YouView {
  characterId: string;
  team: Team;
  truth: string;
  secret: string;
  advice: string;
  dangers: string | null;
  lead: string;
  hand: CardView[];
  ready: boolean;
  /** undefined = not chosen yet, null = held back, string = sealed card id */
  submission?: string | null;
  sealPick?: string | null;
  vote: string | null;
  runoffVote: string | null;
}

export interface BoardView {
  entries: { playerId: string; card: CardView; headline: boolean }[];
  burnedPlayerId: string | null;
  heldBack: string[];
}

export interface RevealView {
  culpritPlayerId: string;
  culpritCharacterId: string;
  accusedId: string | null;
  outcome: Outcome;
  reason: ResultReason;
  headline: string;
  motive: string;
  method: string;
  timeline: TimelineEntry[];
  proof: { title: string; text: string; cards: (CardView & { onBoard: boolean })[] }[];
  cleared: { characterId: string; text: string; secret: string }[];
  epilogue: string;
  votes: Record<string, string>;
  runoff: null | { candidates: string[]; votes: Record<string, string> };
  burnedPlayerId: string | null;
  burnedCard: CardView | null;
}

export interface RoomView {
  code: string;
  v: number;
  phase: Phase;
  deadline: number | null;
  serverNow: number;
  round: number;
  hostId: string;
  youId: string | null;
  joinable: boolean;
  hostAway: boolean;
  extensionsLeft: number;
  scenario: {
    id: string;
    title: string;
    teaser: string;
    spoilerNote: string;
    minPlayers: number;
    maxPlayers: number;
  };
  /** Every case on offer, for the host's picker in the lobby. Public facts only. */
  cases: { id: string; title: string; teaser: string }[];
  players: PlayerView[];
  /** Lines for the narrator to read aloud at this moment. Seated players only. */
  narration?: string[];
  /** Present once a round has started, for seated players only. */
  caseFile?: {
    victim: string;
    accusationPrompt: string;
    opening: string[];
    timeline: TimelineEntry[];
    keyQuestion: string;
    cast: CastView[];
  };
  you?: YouView;
  /** Player ids with a sealed envelope (shown during the Seal step). */
  envelopes?: string[];
  board?: BoardView;
  runoffCandidates?: string[];
  reveal?: RevealView;
}
