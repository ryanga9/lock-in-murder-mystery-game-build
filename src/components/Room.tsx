"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { CardView, CastView, Phase, RoomView } from "@/game/types";
import { ApiError, api, saveName, savedName, sessionIsPersistent } from "@/lib/client";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Seal } from "./Art";
import { Portrait } from "./Portrait";
import { useNarrator } from "@/lib/narrator";

const POLL_MS = 1500;
/** Nothing is on a clock in the lobby or at the reveal, so poll gently there. */
const IDLE_POLL_MS = 4000;
/** A tab left open on the lobby or reveal stops polling after this long. */
const IDLE_STOP_MS = 30 * 60 * 1000;

const PHASES: { id: Phase; name: string }[] = [
  { id: "briefing", name: "Briefing" },
  { id: "interviews", name: "Interviews" },
  { id: "evidence", name: "Evidence" },
  { id: "seal", name: "The Seal" },
  { id: "discussion", name: "Final discussion" },
  { id: "vote", name: "Accusation" },
  { id: "reveal", name: "Reveal" },
];
const phaseName = (p: Phase) =>
  p === "lobby" ? "Lobby" : p === "runoff" ? "Runoff vote" : PHASES.find((x) => x.id === p)!.name;

const KIND_LABEL = { object: "Physical evidence", record: "Document", witness: "Witness account" } as const;

const PHASE_HINT: Partial<Record<Phase, string>> = {
  briefing: "Read the case, then your secret card.",
  interviews: "Phones down. Start talking.",
  evidence: "Seal one card for the board.",
  seal: "Tap an envelope, or pass.",
  discussion: "The board is open. Agree on a suspect.",
  vote: "Time to accuse someone.",
  runoff: "It's a tie. Vote again.",
};

type Tab = "now" | "card" | "case" | "board";
type Act = (type: string, extra?: Record<string, unknown>) => Promise<void>;

interface Ctx {
  view: RoomView;
  act: Act;
  busy: boolean;
  shown: boolean;
  setShown: (v: boolean) => void;
  setTab: (t: Tab) => void;
}

// ── Small pieces ──────────────────────────────────────────────────────────

function useClock(offset: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const update = () => setNow(Date.now() + offset);
    update();
    const t = setInterval(update, 250);
    return () => clearInterval(t);
  }, [offset]);
  return now;
}

function Timer({ deadline, offset }: { deadline: number | null; offset: number }) {
  const now = useClock(offset);
  if (deadline === null || now === 0) return null;
  const left = Math.max(0, Math.ceil((deadline - now) / 1000));
  const text = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <div className={`timer${left <= 10 ? " low" : ""}`} role="timer" aria-label={`${left} seconds left`}>
      {text}
    </div>
  );
}

function Evidence({ card, by, headline }: { card: CardView; by?: string; headline?: boolean }) {
  return (
    <article className={`evidence${headline ? " headline" : ""}`}>
      <div className="kind">
        {headline ? "Headline exhibit · " : ""}
        {KIND_LABEL[card.kind]}
      </div>
      <h3>{card.title}</h3>
      <p>{card.text}</p>
      {by && <div className="by">{by}</div>}
    </article>
  );
}

function castFor(view: RoomView, playerId: string): CastView | undefined {
  return view.caseFile?.cast.find((c) => c.playerId === playerId);
}
function nameOf(view: RoomView, playerId: string): string {
  return view.players.find((p) => p.id === playerId)?.name ?? "Someone";
}
/** "Dana (Remy Blackwood)" */
function label(view: RoomView, playerId: string): string {
  const c = castFor(view, playerId);
  return c ? `${nameOf(view, playerId)} (${c.name})` : nameOf(view, playerId);
}

function Progress({ view, verb }: { view: RoomView; verb: string }) {
  const done = view.players.filter((p) => p.done);
  const waiting = view.players.filter((p) => !p.done);
  return (
    <div className="small muted" aria-live="polite">
      <strong style={{ color: "var(--text)" }}>
        {done.length} of {view.players.length}
      </strong>{" "}
      {verb}.{waiting.length > 0 && waiting.length <= 4 && <> Waiting for {waiting.map((p) => p.name).join(", ")}.</>}
    </div>
  );
}

function HostControls({ view, act, busy }: Ctx) {
  if (view.hostId !== view.youId) return null;
  const canExtend = view.phase === "interviews" || view.phase === "discussion";
  return (
    <div className="card inset stack">
      <span className="eyebrow">Host controls</span>
      <div className="row">
        {canExtend && (
          <button className="btn compact grow" disabled={busy || view.extensionsLeft <= 0} onClick={() => act("extend", { deadline: view.deadline })}>
            +1 minute ({view.extensionsLeft} left)
          </button>
        )}
        <button className="btn compact grow" disabled={busy} onClick={() => act("skip")}>
          Move on now
        </button>
      </div>
    </div>
  );
}

function ReadyButton({ view, act, busy, text }: Ctx & { text: string }) {
  const ready = view.you!.ready;
  return (
    <>
      <button className="btn primary sticky-action" disabled={busy || ready} onClick={() => act("ready")}>
        {ready ? "You're ready ✓" : text}
      </button>
      <Progress view={view} verb="ready" />
    </>
  );
}

/** Covers anything secret until tapped. */
function Cover({ ctx, title, children }: { ctx: Ctx; title: string; children: React.ReactNode }) {
  if (!ctx.shown) {
    return (
      <button className="cover" onClick={() => ctx.setShown(true)}>
        <span className="cover-lock" aria-hidden="true">
          <svg viewBox="0 0 64 64" width="44" height="44">
            <path d="M32 10a11 11 0 0 0-6 20.2L22 52h20l-4-21.8A11 11 0 0 0 32 10z" fill="currentColor" />
          </svg>
        </span>
        <span className="big">{title}</span>
        <span className="muted small">Tap to reveal. Keep your screen to yourself.</span>
      </button>
    );
  }
  return (
    <motion.div
      className="stack"
      initial={{ opacity: 0, scale: 0.94, y: -12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 240, damping: 20 }}
    >
      {children}
      <button className="btn ghost compact" style={{ alignSelf: "center" }} onClick={() => ctx.setShown(false)}>
        Hide my secrets
      </button>
    </motion.div>
  );
}

function Statements({ view }: { view: RoomView }) {
  return (
    <div className="stack">
      {view.caseFile!.cast.map((c) => (
        <div key={c.characterId} className="card inset">
          <div className="identity">
            <Portrait id={c.characterId} size={46} />
            <div className="grow">
              <strong>{c.name}</strong>
              <div className="small muted">
                {c.role} · played by {c.playerId === view.youId ? "you" : nameOf(view, c.playerId)}
              </div>
            </div>
          </div>
          <p className="small muted" style={{ marginTop: 8 }}>
            {c.intro}
          </p>
          <p className="quote">&ldquo;{c.statement}&rdquo;</p>
        </div>
      ))}
    </div>
  );
}

function Board({ view }: { view: RoomView }) {
  const board = view.board;
  if (!board) {
    return <p className="muted">Nothing is proven yet. The Evidence Board fills after the Seal.</p>;
  }
  return (
    <div className="stack">
      <p className="small muted">Everything here is proven fact. Anything else is just somebody&rsquo;s word.</p>
      {board.entries.map((e) => (
        <Evidence key={e.playerId} card={e.card} headline={e.headline} by={`Submitted by ${label(view, e.playerId)}`} />
      ))}
      {board.entries.length === 0 && <p className="muted">No evidence reached the board.</p>}
      {board.burnedPlayerId ? (
        <div className="burned">
          <strong>{label(view, board.burnedPlayerId)}&rsquo;s envelope was burned.</strong> The culprit destroyed it.
          They can still tell you what it said.
        </div>
      ) : (
        board.entries.length > 0 && <p className="small muted">No envelope was burned.</p>
      )}
      {board.heldBack.length > 0 && (
        <p className="small muted">Held back: {board.heldBack.map((id) => label(view, id)).join(", ")}.</p>
      )}
    </div>
  );
}

// ── Phase screens ─────────────────────────────────────────────────────────

function Lobby({ view, act, busy }: Ctx) {
  const [copied, setCopied] = useState(false);
  const isHost = view.hostId === view.youId;
  const n = view.players.length;
  const { minPlayers, maxPlayers } = view.scenario;
  const link = typeof window === "undefined" ? "" : `${window.location.origin}/r/${view.code}`;

  async function share() {
    const text = `Join my Lock-in murder mystery. Room code ${view.code}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Lock-in", text, url: link });
        return;
      }
    } catch {
      return; // share sheet dismissed
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this invite link", link);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this invite link", link);
    }
  }

  return (
    <div className="stack">
      <section className="card glow stack center">
        <span className="eyebrow">Room code</span>
        <div className="code-big" aria-label={`Room code ${view.code.split("").join(" ")}`}>
          {view.code}
        </div>
        <p className="small muted">Friends can enter this code on the home page, or open your invite link.</p>
        <div className="row">
          <button className="btn primary grow" onClick={share}>
            Share invite
          </button>
          <button className="btn grow" onClick={copy}>
            {copied ? "Copied ✓" : "Copy link"}
          </button>
        </div>
      </section>

      <section className="card stack">
        <div className="row">
          <h2 className="grow">At the table</h2>
          <span className="tag amber">
            {n} / {maxPlayers}
          </span>
        </div>
        <ul className="roster">
          {view.players.map((p) => (
            <li key={p.id}>
              <Seal sigil={p.name.slice(0, 1).toUpperCase()} small dim />
              <span className="grow name">
                {p.name}
                {p.id === view.youId && <span className="muted"> (you)</span>}
              </span>
              {p.isHost && <span className="tag amber">Host</span>}
              {p.away && <span className="tag">Away</span>}
              {isHost && p.id !== view.youId && (
                <button
                  className="btn compact ghost"
                  disabled={busy}
                  aria-label={`Remove ${p.name}`}
                  onClick={() => {
                    if (window.confirm(`Remove ${p.name} from the room?`)) void act("remove", { targetId: p.id });
                  }}
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
        {n < minPlayers && (
          <p className="muted small">
            Waiting for {minPlayers - n} more. The case needs {minPlayers}–{maxPlayers} players.
          </p>
        )}
      </section>

      <section className="card stack">
        <span className="eyebrow">Tonight&rsquo;s case</span>
        {isHost && view.cases.length > 1 && (
          <div className="case-picker" role="radiogroup" aria-label="Choose the case">
            {view.cases.map((c) => (
              <button
                key={c.id}
                role="radio"
                aria-checked={c.id === view.scenario.id}
                className={`case-option${c.id === view.scenario.id ? " on" : ""}`}
                disabled={busy}
                onClick={() => c.id !== view.scenario.id && act("scenario", { scenarioId: c.id })}
              >
                {c.title}
              </button>
            ))}
          </div>
        )}
        <h2>{view.scenario.title}</h2>
        <p className="muted">{view.scenario.teaser}</p>
        <p className="notice small">{view.scenario.spoilerNote}</p>
        {isHost ? (
          <>
            <button className="btn primary" disabled={busy || n < minPlayers} onClick={() => act("start")}>
              {n < minPlayers ? `Need ${minPlayers - n} more to start` : `Start the game (${n} players)`}
            </button>
            <p className="small muted">You&rsquo;re the host. Start when everyone is in. You play too.</p>
          </>
        ) : (
          <p>
            <strong>Right now:</strong> sit tight. {nameOf(view, view.hostId)} starts the game when everyone is in.
          </p>
        )}
        <Link className="btn ghost" href="/rules" target="_blank">
          How to play
        </Link>
        <button
          className="btn ghost compact"
          style={{ alignSelf: "center" }}
          disabled={busy}
          onClick={() => {
            if (!isHost || n === 1 || window.confirm("Leave the room? Hosting passes to the next player.")) {
              void act("remove", { targetId: view.youId });
            }
          }}
        >
          Leave room
        </button>
      </section>
    </div>
  );
}

function Briefing(ctx: Ctx) {
  const { view, setTab } = ctx;
  const file = view.caseFile!;
  return (
    <div className="stack">
      <section className="card glow stack">
        <span className="eyebrow">Right now</span>
        <h2>Read the case, then your secret card.</h2>
        <p className="muted">Read quietly. When you know who you are and what you&rsquo;re hiding, tap Ready.</p>
      </section>
      <section className="stack">
        <span className="eyebrow">Tonight&rsquo;s suspects</span>
        <div className="cast-strip">
          {file.cast.map((c, i) => (
            <motion.div
              key={c.characterId}
              className="cast-chip"
              initial={{ opacity: 0, y: 18, rotate: i % 2 ? 3 : -3 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ delay: 0.15 + i * 0.07, type: "spring", stiffness: 220, damping: 18 }}
            >
              <Portrait id={c.characterId} size={72} />
              <strong>{c.name}</strong>
              <span className="small muted">{c.playerId === view.youId ? "you" : nameOf(view, c.playerId)}</span>
            </motion.div>
          ))}
        </div>
      </section>
      <section className="card stack">
        <span className="eyebrow">{view.scenario.title}</span>
        {file.opening.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        <hr className="rule" />
        <ol className="timeline">
          {file.timeline.map((t) => (
            <li key={t.time}>
              <time>{t.time}</time>
              <span>{t.text}</span>
            </li>
          ))}
        </ol>
        <p className="notice">{file.keyQuestion}</p>
      </section>
      <button className="btn" onClick={() => setTab("card")}>
        Open my secret card
      </button>
      <ReadyButton {...ctx} text="I've read my card. Ready" />
      <HostControls {...ctx} />
    </div>
  );
}

function Interviews(ctx: Ctx) {
  const { view } = ctx;
  return (
    <div className="stack">
      <section className="card glow stack">
        <span className="eyebrow">Right now</span>
        <h2>Talk. Out loud. Phones are only notes.</h2>
        <p>
          Everyone says where they were when the lights went out. Then start asking. Your first question:
        </p>
        <p className="notice quote">{view.you!.lead}</p>
        <p className="small muted">
          You may read your evidence aloud, but nobody can check it until it&rsquo;s on the board. Soon you&rsquo;ll
          each make one card official.
        </p>
      </section>
      <ReadyButton {...ctx} text="I've heard enough. Move on" />
      <HostControls {...ctx} />
      <h3>Where everyone says they were</h3>
      <Statements view={view} />
    </div>
  );
}

function EvidenceStep(ctx: Ctx) {
  const { view, act, busy } = ctx;
  const you = view.you!;
  const [pick, setPick] = useState<string | null>(null);
  const sealed = you.submission !== undefined;

  if (sealed) {
    const card = you.hand.find((c) => c.id === you.submission);
    return (
      <div className="stack">
        <section className="card glow stack">
          <span className="eyebrow">Right now</span>
          <h2>{you.submission === null ? "You held back." : "Your envelope is sealed."}</h2>
          <p className="muted">Nothing to do until everyone has chosen. Keep talking.</p>
          {card && ctx.shown && <p className="small">Sealed: {card.title}</p>}
          <Progress view={view} verb="have chosen" />
        </section>
      </div>
    );
  }

  return (
    <div className="stack">
      <section className="card glow stack">
        <span className="eyebrow">Right now</span>
        <h2>Seal one card for the Evidence Board.</h2>
        <p className="muted">
          Only what reaches the board is proven. Everyone chooses at once and in secret. Be warned: the culprit can
          burn one envelope before it opens.
        </p>
      </section>
      <Cover ctx={ctx} title="Show my evidence">
        {you.hand.map((c) => (
          <button
            key={c.id}
            className={`evidence pick${pick === c.id ? " on" : ""}`}
            aria-pressed={pick === c.id}
            onClick={() => setPick(c.id)}
          >
            <div className="kind">{KIND_LABEL[c.kind]}</div>
            <h3>{c.title}</h3>
            <p>{c.text}</p>
          </button>
        ))}
        <button className="btn primary sticky-action" disabled={busy || !pick} onClick={() => act("submit", { cardId: pick })}>
          {pick ? "Seal this card" : "Tap a card to choose it"}
        </button>
        <button
          className="btn ghost compact"
          style={{ alignSelf: "center" }}
          disabled={busy}
          onClick={() => {
            if (window.confirm("Hold back all three cards? Nothing of yours will reach the board.")) {
              void act("submit", { cardId: null });
            }
          }}
        >
          Hold everything back
        </button>
      </Cover>
      <p className="small muted center">If the timer runs out, your first card is sealed for you.</p>
      <Progress view={view} verb="have chosen" />
    </div>
  );
}

function SealStep(ctx: Ctx) {
  const { view, act, busy } = ctx;
  const you = view.you!;
  const [pick, setPick] = useState<string | null>(null);
  const locked = you.sealPick !== undefined;
  const envelopes = view.envelopes ?? [];
  const sealedCard = you.hand.find((c) => c.id === you.submission);
  const effect =
    you.team === "culprit"
      ? "Your tap BURNS that envelope. It never reaches the board. You may burn your own, or pass."
      : "Your tap nominates that envelope as the headline exhibit, shown first on the board.";

  return (
    <div className="stack">
      <section className="card glow stack">
        <span className="eyebrow">Right now</span>
        <h2>{locked ? "Choice locked." : "Tap one envelope, or pass."}</h2>
        <p className="muted">
          Everyone does this at the same moment. One of you is using their tap to burn an envelope.
        </p>
        <p className="notice small">
          {ctx.shown ? effect : "What your tap does is secret. Tap “Show my goal” above to check."}
        </p>
        {ctx.shown && (
          <p className="small">
            In your envelope: <strong>{sealedCard ? sealedCard.title : "nothing (you held back)"}</strong>.
            {locked && (
              <>
                {" "}
                Your tap: <strong>{you.sealPick ? (you.sealPick === view.youId ? "your own envelope" : `${nameOf(view, you.sealPick)}'s envelope`) : "pass"}</strong>.
              </>
            )}
          </p>
        )}
      </section>
      {!locked && (
        <>
          {envelopes.map((id) => {
            const c = castFor(view, id);
            return (
              <button key={id} className={`choice${pick === id ? " on" : ""}`} aria-pressed={pick === id} onClick={() => setPick(id)}>
                <Seal sigil="✉" small dim={pick !== id} />
                <span className="grow">
                  <span className="name">{id === view.youId ? "Your envelope" : `${nameOf(view, id)}'s envelope`}</span>
                  <span className="small muted" style={{ display: "block" }}>
                    {c?.name}
                  </span>
                </span>
              </button>
            );
          })}
          <button className="btn primary sticky-action" disabled={busy || !pick} onClick={() => act("seal", { targetId: pick })}>
            {pick ? "Lock in this envelope" : "Tap an envelope to choose it"}
          </button>
          <button className="btn" disabled={busy} onClick={() => act("seal", { targetId: null })}>
            Pass
          </button>
        </>
      )}
      <Progress view={view} verb="have chosen" />
    </div>
  );
}

function Discussion(ctx: Ctx) {
  const { view } = ctx;
  return (
    <div className="stack">
      <section className="card glow stack">
        <span className="eyebrow">Right now</span>
        <h2>Read the board. Agree on a suspect.</h2>
        <p className="muted">
          Last chance to talk. Next, everyone votes in secret, and the investigators only win if the culprit gets the
          most votes outright. Split your votes and the culprit walks.
        </p>
      </section>
      <ReadyButton {...ctx} text="I'm ready to vote" />
      <HostControls {...ctx} />
      <h3>Evidence Board</h3>
      <Board view={view} />
    </div>
  );
}

function VoteStep(ctx: Ctx) {
  const { view, act, busy } = ctx;
  const you = view.you!;
  const runoff = view.phase === "runoff";
  const [pick, setPick] = useState<string | null>(null);
  const cast = runoff ? you.runoffVote : you.vote;
  const options = view.players.filter(
    (p) => p.id !== view.youId && (!runoff || view.runoffCandidates?.includes(p.id)),
  );

  return (
    <div className="stack">
      <section className="card glow stack">
        <span className="eyebrow">Right now</span>
        <h2>{cast ? "Your vote is locked." : runoff ? "It's a tie. Vote again." : view.caseFile!.accusationPrompt}</h2>
        <p className="muted">
          {cast
            ? "Waiting for the rest of the table."
            : runoff
              ? "Choose between the tied suspects only. If this ties as well, the culprit escapes."
              : "Vote in secret for one other player. Your vote locks the moment you cast it. No vote means no say."}
        </p>
        {cast && ctx.shown && (
          <p className="small">
            You accused <strong>{castFor(view, cast)?.name}</strong>.
          </p>
        )}
        {cast && !ctx.shown && <p className="small muted">Tap “Show my goal” above to see who you accused.</p>}
        <Progress view={view} verb="have voted" />
      </section>
      {!cast && (
        <>
          {options.map((p) => {
            const c = castFor(view, p.id)!;
            return (
              <button key={p.id} className={`choice${pick === p.id ? " on" : ""}`} aria-pressed={pick === p.id} onClick={() => setPick(p.id)}>
                <Portrait id={c.characterId} size={42} />
                <span className="grow">
                  <span className="name">{c.name}</span>
                  <span className="small muted" style={{ display: "block" }}>
                    {c.role} · played by {p.name}
                  </span>
                </span>
              </button>
            );
          })}
          <button className="btn primary sticky-action" disabled={busy || !pick} onClick={() => act("vote", { targetId: pick })}>
            {pick ? `Accuse ${castFor(view, pick)!.name}` : "Tap a suspect to choose"}
          </button>
        </>
      )}
    </div>
  );
}

function VoteTable({ view, ballots }: { view: RoomView; ballots: Record<string, string> }) {
  const rows = view.players
    .map((p) => ({ p, voters: view.players.filter((v) => ballots[v.id] === p.id) }))
    .filter((x) => x.voters.length > 0)
    .sort((a, b) => b.voters.length - a.voters.length);
  const silent = view.players.filter((p) => !(p.id in ballots));
  return (
    <>
      <table className="votes">
        <tbody>
          {rows.map(({ p, voters }) => (
            <tr key={p.id}>
              <td>
                <strong>{label(view, p.id)}</strong>
                <div className="small muted">from {voters.map((v) => v.name).join(", ")}</div>
              </td>
              <td>
                <strong>{voters.length}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {silent.length > 0 && <p className="small muted">Did not vote: {silent.map((p) => p.name).join(", ")}.</p>}
    </>
  );
}

function Reveal({ view, act, busy }: Ctx) {
  const r = view.reveal!;
  const you = view.you!;
  const won = (you.team === "culprit") === (r.outcome === "culprit");
  const culprit = castFor(view, r.culpritPlayerId)!;
  const reasonText = {
    "accused-culprit": `The table accused ${label(view, r.culpritPlayerId)}. Correctly.`,
    "accused-innocent": `The table accused ${r.accusedId ? label(view, r.accusedId) : "the wrong person"}, who was innocent.`,
    "runoff-tie": "The runoff ended in a tie, so nobody was accused.",
    "no-votes": r.runoff ? "Nobody voted in the runoff, so nobody was accused." : "Nobody cast a vote, so nobody was accused.",
  }[r.reason];
  return (
    <div className="stack">
      <section className={`banner stack${r.outcome === "culprit" ? " lost" : ""}`}>
        <span className="eyebrow">{won ? "You win" : "You lose"}</span>
        <h1>{r.outcome === "investigators" ? "The investigators got it right." : "The culprit got away."}</h1>
        <p>{reasonText}</p>
      </section>

      <section className="card glow stack">
        <span className="eyebrow">The culprit</span>
        <div className="identity">
          <Portrait id={culprit.characterId} size={92} className="pop" />
          <div>
            <h2>{culprit.name}</h2>
            <div className="muted">played by {nameOf(view, r.culpritPlayerId)}</div>
          </div>
        </div>
        <p>
          <strong>{r.headline}</strong>
        </p>
        <p>
          <strong>Why.</strong> {r.motive}
        </p>
        <p>
          <strong>How.</strong> {r.method}
        </p>
      </section>

      <section className="card stack">
        <span className="eyebrow">How the night really went</span>
        <ol className="timeline">
          {r.timeline.map((t) => (
            <li key={t.time + t.text}>
              <time>{t.time}</time>
              <span>{t.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="card stack">
        <span className="eyebrow">The proof</span>
        {r.proof.map((line) => (
          <div key={line.title} className="stack">
            <h3>{line.title}</h3>
            <p>{line.text}</p>
            {line.cards.map((c) => (
              <Evidence key={c.id} card={c} by={c.onBoard ? "Reached the Evidence Board ✓" : "Never reached the board"} />
            ))}
          </div>
        ))}
        {r.burnedPlayerId && r.burnedCard && (
          <div className="stack">
            <div className="burned">
              <strong>The burned envelope</strong> belonged to {label(view, r.burnedPlayerId)}. This is what was inside:
            </div>
            <Evidence card={r.burnedCard} />
          </div>
        )}
      </section>

      <section className="card stack">
        <span className="eyebrow">Why everyone else looked guilty</span>
        {r.cleared.map((c) => {
          const who = view.caseFile!.cast.find((x) => x.characterId === c.characterId)!;
          return (
            <div key={c.characterId} className="card inset stack">
              <div className="identity">
                <Portrait id={who.characterId} size={42} />
                <div>
                  <strong>{who.name}</strong>
                  <div className="small muted">played by {nameOf(view, who.playerId)}</div>
                </div>
              </div>
              <p className="small muted">The secret: {c.secret}</p>
              <p>{c.text}</p>
            </div>
          );
        })}
        <p className="quote muted">{r.epilogue}</p>
      </section>

      <section className="card stack">
        <span className="eyebrow">The vote</span>
        <VoteTable view={view} ballots={r.votes} />
        {r.runoff && (
          <>
            <h3>Runoff</h3>
            {Object.keys(r.runoff.votes).length > 0 ? <VoteTable view={view} ballots={r.runoff.votes} /> : <p className="muted">Nobody voted in the runoff.</p>}
          </>
        )}
      </section>

      {view.hostId === view.youId ? (
        <button className="btn primary" disabled={busy} onClick={() => act("lobby")}>
          Back to the lobby
        </button>
      ) : (
        <p className="muted center">{nameOf(view, view.hostId)} can take everyone back to the lobby.</p>
      )}
      <p className="notice small">{view.scenario.spoilerNote}</p>
    </div>
  );
}

function SecretCard({ ctx }: { ctx: Ctx }) {
  const { view } = ctx;
  const you = view.you!;
  const me = castFor(view, view.youId!)!;
  return (
    <div className="stack">
      <div className="card stack">
        <div className="identity">
          <Portrait id={me.characterId} size={84} />
          <div>
            <span className="eyebrow">You are</span>
            <h2>{me.name}</h2>
            <div className="muted">{me.role}</div>
          </div>
        </div>
        <p className="small muted">Public: {me.intro}</p>
        <p className="small muted">
          Your statement, on the record: <span className="quote">&ldquo;{me.statement}&rdquo;</span>
        </p>
      </div>
      <Cover ctx={ctx} title="Tap to reveal your secret card">
        <div className={`card glow stack`}>
          <span className={`tag ${you.team === "culprit" ? "danger" : "ok"}`} style={{ alignSelf: "flex-start" }}>
            {you.team === "culprit" ? "You are the culprit" : "Investigator"}
          </span>
          <p>
            <strong>Your goal.</strong> <Goal team={you.team} />
          </p>
          <p>
            <strong>{you.team === "culprit" ? "What you did." : "Where you really were."}</strong> {you.truth}
          </p>
          {you.secret && (
            <p>
              <strong>Your secret.</strong> {you.secret}
            </p>
          )}
          {you.dangers && (
            <p>
              <strong>Watch out.</strong> {you.dangers}
            </p>
          )}
          <p>
            <strong>How to play it.</strong> {you.advice}
          </p>
          <p className="notice">
            <strong>A question to ask:</strong> {you.lead}
          </p>
        </div>
        <h3>Your evidence</h3>
        <p className="small muted">Only you can see these. All three are true.</p>
        {you.hand.map((c) => (
          <Evidence key={c.id} card={c} />
        ))}
      </Cover>
    </div>
  );
}

function Goal({ team }: { team: "investigator" | "culprit" }) {
  return team === "culprit" ? (
    <>Get away with it. You win if the table accuses anyone but you, or nobody at all.</>
  ) : (
    <>Find the culprit. You and the other investigators win together if the table accuses the right player.</>
  );
}

/** The drum-roll before the reveal page: who was accused, then who really did it. */
function RevealCurtain({ view, onDone }: { view: RoomView; onDone: () => void }) {
  const r = view.reveal!;
  const culprit = castFor(view, r.culpritPlayerId)!;
  const accused = r.accusedId ? castFor(view, r.accusedId) : undefined;
  const caught = r.outcome === "investigators";
  return (
    <motion.button
      className="curtain"
      onClick={onDone}
      aria-label="Skip to the full reveal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.5 } }}
    >
      <motion.span className="eyebrow" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        The table has spoken
      </motion.span>
      <motion.span
        className="curtain-line"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        {accused ? <>You accused {accused.name}.</> : <>Nobody was accused.</>}
      </motion.span>
      <motion.span
        className="curtain-line muted"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 1, 0] }}
        transition={{ delay: 1.5, duration: 1.6, times: [0, 0.2, 0.8, 1] }}
      >
        But who really did it&hellip;?
      </motion.span>
      <motion.span
        className="curtain-face"
        initial={{ opacity: 0, scale: 0.2, rotate: -25 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ delay: 3.1, type: "spring", stiffness: 180, damping: 12 }}
      >
        <Portrait id={culprit.characterId} size={150} />
      </motion.span>
      <motion.span
        className="curtain-name"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 3.6 }}
      >
        {culprit.name}
        <span className="muted small"> played by {nameOf(view, r.culpritPlayerId)}</span>
      </motion.span>
      <motion.span
        className={`curtain-verdict ${caught ? "ok" : "bad"}`}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 4.3, type: "spring", stiffness: 300, damping: 14 }}
      >
        {caught ? "Caught." : "Got away with it."}
      </motion.span>
      <motion.span className="small muted" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 5 }}>
        Tap for the full story
      </motion.span>
    </motion.button>
  );
}

// ── Shell ─────────────────────────────────────────────────────────────────

function JoinGate({ code, view, onJoined, wasSeated }: { code: string; view: RoomView; onJoined: (v: RoomView) => void; wasSeated: boolean }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(savedName());
  }, []);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const v = await api.join(code, name);
      saveName(name.trim());
      onJoined(v);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
    }
    setBusy(false);
  }

  const host = view.players.find((p) => p.isHost);
  return (
    <main className="wrap stack">
      <h1 className="wordmark center" style={{ fontSize: "2.4rem" }}>
        Lock<span>-</span>in
      </h1>
      <section className="card glow stack">
        <span className="eyebrow">Room {view.code}</span>
        <h2>{view.scenario.title}</h2>
        {wasSeated && <p className="notice">You are no longer seated in this room: you left, or the host removed you.</p>}
        {view.joinable ? (
          <form className="stack" onSubmit={go}>
            <p className="muted">
              {host ? `${host.name} is hosting.` : "A room is waiting."} {view.players.length} at the table so far.
            </p>
            <div className="field">
              <label htmlFor="name">Your name</label>
              <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={16} placeholder="What the table calls you" required />
            </div>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="btn primary" disabled={busy || !name.trim()}>
              {busy ? "One moment…" : "Take a seat"}
            </button>
          </form>
        ) : (
          <p>
            {view.phase === "lobby"
              ? "This room is full."
              : "A round is in progress, and seats are locked until it ends. Ask the host to head back to the lobby after the reveal, then reload this page."}
          </p>
        )}
        <p className="small muted">
          Were you already playing? Open this link in the same browser on the same phone to get your seat back.
        </p>
      </section>
      <Link className="btn ghost" href="/">
        Home
      </Link>
    </main>
  );
}

export function Room() {
  const params = useParams<{ code: string }>();
  const code = String(params.code ?? "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  const [view, setView] = useState<RoomView | null>(null);
  const [offset, setOffset] = useState(0);
  const [fatal, setFatal] = useState("");
  const [offline, setOffline] = useState(false);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<Tab>("now");
  const [shown, setShown] = useState(false);
  const [seenBoard, setSeenBoard] = useState(true);
  const [paused, setPaused] = useState(false);
  const [resume, setResume] = useState(0);
  const latest = useRef<RoomView | null>(null);
  const [wasSeated, setWasSeated] = useState(false);
  const [splash, setSplash] = useState<Phase | null>(null);
  const [curtain, setCurtain] = useState(false);
  const narrator = useNarrator(view ? `${view.code}:${view.round}:${view.phase}` : "", view?.narration);
  const narratorCue = narrator.cue;
  const cueDeadline = view?.deadline ?? null;
  const cuePhase = view?.phase;
  useEffect(() => {
    // A spoken nudge near the end of the two talking phases.
    if (cueDeadline === null || (cuePhase !== "interviews" && cuePhase !== "discussion")) return;
    const ms = cueDeadline - (Date.now() + offset) - 60_000;
    if (ms <= 0) return;
    const t = setTimeout(() => narratorCue("One minute left."), ms);
    return () => clearTimeout(t);
  }, [cueDeadline, cuePhase, offset, narratorCue]);

  const accept = useCallback((v: RoomView) => {
    const prev = latest.current;
    if (prev && v.v < prev.v) return; // an older poll finishing late
    if (prev && (prev.phase !== v.phase || prev.round !== v.round)) {
      // A new phase: bring everyone to the action and put secrets away.
      setTab("now");
      setShown(false);
      window.scrollTo({ top: 0 });
      if (v.phase === "discussion") setSeenBoard(false);
      if (v.phase === "reveal" || v.phase === "lobby") setSeenBoard(true);
      if (v.phase === "reveal") setCurtain(true);
      else if (v.phase !== "lobby") setSplash(v.phase);
    }
    if (v.youId) setWasSeated(true);
    latest.current = v;
    // Each response's offset includes its network delay; only re-sync the
    // countdown when it has really drifted, so the timer doesn't wobble.
    const fresh = v.serverNow - Date.now();
    setOffset((old) => (old === 0 || Math.abs(fresh - old) > 750 ? fresh : old));
    setView(v);
    setOffline(false);
  }, []);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    let inFlight = false;
    let idleSince = Date.now();
    let idleKey = "";
    const poll = async () => {
      if (stop || inFlight) return;
      if (document.visibilityState === "visible") {
        inFlight = true;
        try {
          accept(await api.state(code));
        } catch (e) {
          if (e instanceof ApiError && e.status === 404) {
            setFatal(e.message);
            return;
          }
          setOffline(true);
        } finally {
          inFlight = false;
        }
      }
      if (stop) return;
      const v = latest.current;
      const idle = !v || v.phase === "lobby" || v.phase === "reveal";
      const key = v ? `${v.phase}:${v.round}:${v.players.length}` : "";
      if (key !== idleKey) {
        idleKey = key;
        idleSince = Date.now();
      }
      if (idle && Date.now() - idleSince > IDLE_STOP_MS) {
        setPaused(true);
        return;
      }
      clearTimeout(timer);
      timer = setTimeout(poll, idle ? IDLE_POLL_MS : POLL_MS);
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timer);
        void poll();
      }
    };
    void poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [code, accept, resume]);

  useEffect(() => {
    if (!splash) return;
    const t = setTimeout(() => setSplash(null), 1700);
    return () => clearTimeout(t);
  }, [splash]);

  useEffect(() => {
    if (!curtain) return;
    const t = setTimeout(() => setCurtain(false), 6500);
    return () => clearTimeout(t);
  }, [curtain]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const act: Act = useCallback(
    async (type, extra = {}) => {
      const v = latest.current;
      if (!v) return;
      setBusy(true);
      try {
        accept(await api.act(code, { type, phase: v.phase, round: v.round, ...extra }));
      } catch (e) {
        // "wrong-phase" just means the table moved on; the next poll shows it.
        if (!(e instanceof ApiError && e.code === "wrong-phase")) {
          setToast(e instanceof ApiError ? e.message : "Something went wrong.");
        }
      }
      setBusy(false);
    },
    [code, accept],
  );

  if (fatal) {
    return (
      <main className="wrap stack">
        <section className="card stack">
          <h2>This room is gone.</h2>
          <p className="muted">{fatal} Rooms close after twelve quiet hours.</p>
          <Link className="btn primary" href="/">
            Home
          </Link>
        </section>
      </main>
    );
  }
  if (!view) {
    return (
      <main className="wrap">
        <p className="muted center" style={{ marginTop: 80 }}>
          {offline ? "Can't reach the room. Retrying…" : "Finding your seat…"}
        </p>
      </main>
    );
  }
  if (!view.youId) return <JoinGate code={code} view={view} onJoined={accept} wasSeated={wasSeated} />;

  const ctx: Ctx = { view, act, busy, shown, setShown, setTab };
  const inGame = view.phase !== "lobby";
  const me = inGame ? castFor(view, view.youId) : undefined;
  const stepIndex = PHASES.findIndex((p) => p.id === (view.phase === "runoff" ? "vote" : view.phase));

  let now: React.ReactNode;
  switch (view.phase) {
    case "lobby":
      now = <Lobby {...ctx} />;
      break;
    case "briefing":
      now = <Briefing {...ctx} />;
      break;
    case "interviews":
      now = <Interviews {...ctx} />;
      break;
    case "evidence":
      now = <EvidenceStep {...ctx} />;
      break;
    case "seal":
      now = <SealStep {...ctx} />;
      break;
    case "discussion":
      now = <Discussion {...ctx} />;
      break;
    case "vote":
    case "runoff":
      now = <VoteStep key={view.phase} {...ctx} />;
      break;
    case "reveal":
      now = <Reveal {...ctx} />;
      break;
  }

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {splash && view.phase === splash && (
          <motion.div
            key={splash}
            className="splash"
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <motion.div
              className="splash-card"
              initial={{ scale: 0.7, y: 30, rotate: -4 }}
              animate={{ scale: 1, y: 0, rotate: 0 }}
              exit={{ scale: 1.1, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 18 }}
            >
              <span className="eyebrow">Next</span>
              <span className="splash-title">{phaseName(splash)}</span>
              <span className="muted">{PHASE_HINT[splash]}</span>
            </motion.div>
          </motion.div>
        )}
        {curtain && view.reveal && <RevealCurtain key="curtain" view={view} onDone={() => setCurtain(false)} />}
      </AnimatePresence>
      <header className="topbar">
        <div className="topbar-inner">
          <div className="grow">
            <div className="eyebrow">Room {view.code}</div>
            <div className="phase-name">{phaseName(view.phase)}</div>
          </div>
          {narrator.supported && view.youId && (
            <button
              className={`narrator-btn${narrator.on ? " on" : ""}`}
              aria-pressed={narrator.on}
              aria-label={narrator.on ? "Narrator on. Tap to turn off" : "Narrator off. Tap to turn on"}
              onClick={() => (narrator.on ? narrator.turnOff() : narrator.turnOn())}
            >
              {narrator.on ? "🔊" : "🔇"}
            </button>
          )}
          <Timer deadline={view.deadline} offset={offset} />
        </div>
        {inGame && (
          <div className="steps" aria-hidden="true">
            {PHASES.map((p, i) => (
              <i key={p.id} className={i <= stepIndex ? "on" : ""} />
            ))}
          </div>
        )}
      </header>

      <main className="wrap stack">
        {narrator.supported && view.youId && !narrator.on && (narrator.needsTap || view.phase === "lobby") && (
          <button className="narrator-card" onClick={narrator.turnOn}>
            <span className="big-icon" aria-hidden="true">🔊</span>
            <span className="grow">
              <strong>{narrator.needsTap ? "Tap to bring the narrator back" : "Turn on the narrator"}</strong>
              <span className="small muted">
                A voice, with music behind it, tells the story and says what to do at each step. Use one phone only, volume up, silent switch off.
              </span>
            </span>
          </button>
        )}
        {narrator.on && view.narration && (
          <button className="btn ghost compact" style={{ alignSelf: "flex-start" }} onClick={narrator.replay}>
            🔁 Hear that again
          </button>
        )}
        {offline && <p className="notice small">Connection lost. Retrying… the game clock is still running.</p>}
        {!sessionIsPersistent() && (
          <p className="notice small">
            This browser is blocking storage (private mode?), so don&rsquo;t reload or close this page during the game:
            your seat can&rsquo;t be restored.
          </p>
        )}
        {paused && (
          <button
            className="btn primary"
            onClick={() => {
              setPaused(false);
              setResume((n) => n + 1);
            }}
          >
            Still here? Tap to reconnect
          </button>
        )}
        {view.hostAway && view.hostId !== view.youId && (
          <div className="card inset stack">
            <p className="small">The host seems to have dropped out.</p>
            <button className="btn compact" disabled={busy} onClick={() => act("claim-host")}>
              Take over as host
            </button>
          </div>
        )}

        {inGame && me && (
          <section className="card inset">
            <div className="identity">
              <Portrait id={me.characterId} size={48} />
              <div className="grow">
                <div className="small muted">You are</div>
                <strong>{me.name}</strong>
                <span className="muted"> · {me.role}</span>
              </div>
            </div>
            {view.phase !== "reveal" && <button
              className="btn ghost compact"
              style={{ width: "100%", marginTop: 10, justifyContent: "flex-start", textAlign: "left", fontWeight: 500 }}
              aria-expanded={shown}
              onClick={() => setShown(!shown)}
            >
              {shown ? (
                <span>
                  <strong>Goal:</strong> <Goal team={view.you!.team} /> <span className="muted">(tap to hide)</span>
                </span>
              ) : (
                <span>
                  <strong>Show my goal</strong> <span className="muted">· secret, tap to reveal</span>
                </span>
              )}
            </button>}
          </section>
        )}

        <motion.div
          key={`${tab}:${view.phase}`}
          className="stack"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
        {tab === "now" && now}
        {tab === "card" && inGame && <SecretCard ctx={ctx} />}
        {tab === "case" && inGame && (
          <div className="stack">
            <section className="card stack">
              <span className="eyebrow">{view.scenario.title}</span>
              {view.caseFile!.opening.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              <hr className="rule" />
              <ol className="timeline">
                {view.caseFile!.timeline.map((t) => (
                  <li key={t.time}>
                    <time>{t.time}</time>
                    <span>{t.text}</span>
                  </li>
                ))}
              </ol>
              <p className="notice">{view.caseFile!.keyQuestion}</p>
            </section>
            <h3>The suspects and their statements</h3>
            <Statements view={view} />
            <Link className="btn ghost" href="/rules" target="_blank">
              Rules
            </Link>
            {view.hostId === view.youId && view.phase !== "reveal" && (
              <button
                className="btn danger"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Abandon this round and send everyone back to the lobby?")) void act("lobby");
                }}
              >
                Host: abandon this round
              </button>
            )}
          </div>
        )}
        {tab === "board" && inGame && (
          <div className="stack">
            <h2>Evidence Board</h2>
            <Board view={view} />
          </div>
        )}
        </motion.div>
      </main>

      {toast && (
        <div className="toast" role="alert">
          {toast}
        </div>
      )}

      {inGame && (
        <nav className="tabs" aria-label="Game sections">
          <div className="tabs-inner">
            {(
              [
                ["now", "Now", "◉"],
                ["card", "My card", "✦"],
                ["case", "Case file", "❖"],
                ["board", "Board", "▤"],
              ] as const
            ).map(([id, text, glyph]) => (
              <button
                key={id}
                className={`tab${tab === id ? " on" : ""}`}
                aria-current={tab === id ? "page" : undefined}
                onClick={() => {
                  setTab(id);
                  if (id === "board") setSeenBoard(true);
                  if (id !== "card" && id !== "now") setShown(false);
                  window.scrollTo({ top: 0 });
                }}
              >
                <span className="glyph" aria-hidden="true">
                  {glyph}
                </span>
                {text}
                {id === "board" && !seenBoard && view.board && <span className="dot" />}
              </button>
            ))}
          </div>
        </nav>
      )}
    </MotionConfig>
  );
}
