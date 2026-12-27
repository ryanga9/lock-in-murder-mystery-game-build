// Scenario content model. A scenario is pure data: the engine never hard-codes
// a character, card or solution. To add a case, write another file like
// blackwood.ts and register it in ./index.ts.

export type CardKind = "object" | "record" | "witness";

export interface ScenarioCard {
  id: string;
  title: string;
  kind: CardKind;
  /** The fact itself. Every card is true. */
  text: string;
  /** A question the holder can ask out loud straight away. */
  lead: string;
}

export interface ScenarioCharacter {
  id: string;
  name: string;
  role: string;
  /** Two-letter monogram used for the character's seal. */
  sigil: string;
  /** Public: shown to everyone. */
  intro: string;
  /** Public: where this character says they were. */
  statement: string;
  /** Private: shown only to the player holding this character. */
  truth: string;
  secret: string;
  advice: string;
}

export interface TimelineEntry {
  time: string;
  text: string;
}

export interface ScenarioSolution {
  culpritId: string;
  headline: string;
  motive: string;
  method: string;
  timeline: TimelineEntry[];
  /** Independent lines of evidence. Each must be provable from its cards. */
  proof: { title: string; cardIds: string[]; text: string }[];
  /** Why each innocent looked guilty, and what clears them. */
  cleared: { characterId: string; cardIds: string[]; text: string }[];
  epilogue: string;
}

export interface Scenario {
  id: string;
  title: string;
  teaser: string;
  /** Shown before a round starts when the case has one fixed solution. */
  spoilerNote: string;
  minPlayers: number;
  maxPlayers: number;
  victim: string;
  /** The question on the voting screen, e.g. "Who dosed the glass?" */
  accusationPrompt: string;
  opening: string[];
  timeline: TimelineEntry[];
  /**
   * Read aloud by the narrator. Public text only: every phone at the table
   * hears it. Nothing here may hint at the solution; the reveal lines are
   * sent only once the reveal has begun.
   */
  narration: {
    lobby: string[];
    briefing: string[];
    interviews: string[];
    evidence: string[];
    seal: string[];
    discussion: string[];
    vote: string[];
    runoff: string[];
    revealCaught: string[];
    revealEscaped: string[];
  };
  /** The public deduction that frames the whole case. */
  keyQuestion: string;
  /** Seat order. The first `minPlayers` are the core cast. */
  characters: ScenarioCharacter[];
  cards: Record<string, ScenarioCard>;
  /** deals[playerCount][characterId] = card ids. First card supplies the lead. */
  deals: Record<number, Record<string, string[]>>;
  /** Private briefing for whoever plays the culprit. */
  culpritBrief: { truth: string; dangers: string; advice: string };
  solution: ScenarioSolution;
}
