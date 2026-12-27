import Link from "next/link";

export const metadata = { title: "How to play — Lock-in" };

export default function Rules() {
  return (
    <main className="wrap stack">
      <Link href="/" className="small">
        ← Back
      </Link>
      <h1>How to play</h1>
      <p className="muted">
        Lock-in is a murder mystery for 5–14 people in one room. You talk out loud. Your phone gives you a character, a
        secret, and three pieces of evidence nobody else can see.
      </p>

      <section className="card stack">
        <span className="eyebrow">The teams</span>
        <p>
          <strong>Investigators</strong> (everyone but one) win together if the table accuses the culprit.
        </p>
        <p>
          <strong>The culprit</strong> (exactly one of you) wins if anyone else is accused, or if nobody is.
        </p>
        <p className="notice small">
          Every evidence card is true. Investigators never lie about their cards, though their character may have
          fibbed about an embarrassing secret. Only the culprit lies about the crime, and only out loud.
        </p>
      </section>

      <section className="card stack">
        <span className="eyebrow">A round, step by step</span>
        <ol className="rules">
          <li>
            <strong>Briefing (2½ min).</strong> Read the case, then tap to reveal your secret card. Tap <em>Ready</em>.
          </li>
          <li>
            <strong>Interviews (5 min; longer with nine or more players).</strong> Talk. Ask your lead question. Read your evidence aloud if you like,
            but nobody can check it yet. Each suspect&rsquo;s official statement is in the Case File.
          </li>
          <li>
            <strong>Evidence.</strong> Everyone secretly seals <em>one</em> card in an envelope (90 sec). You may hold
            back instead. If time runs out, your first card is sealed for you.
          </li>
          <li>
            <strong>The Seal (40 sec).</strong> Everyone taps one envelope, or passes. For investigators, the most-tapped
            envelope becomes the headline exhibit. For the culprit, the tap <em>burns</em> that envelope: it never
            reaches the board. The culprit may burn their own envelope or pass. Out of time means pass.
          </li>
          <li>
            <strong>Final discussion (3 min).</strong> Surviving cards appear on the Evidence Board with their
            sender&rsquo;s name. The board is proven fact. A burned card can still be described out loud; whether to
            believe it is up to the table.
          </li>
          <li>
            <strong>Accusation (60 sec).</strong> Everyone votes privately for one other player. Votes lock when cast.
          </li>
          <li>
            <strong>Reveal.</strong> The culprit, the motive, the timeline, the proof, and who voted for whom.
          </li>
        </ol>
      </section>

      <section className="card stack">
        <span className="eyebrow">Voting, exactly</span>
        <ul className="rules" style={{ paddingLeft: "1.2em", margin: 0 }}>
          <li>The player with the most votes, alone at the top, is accused.</li>
          <li>You can&rsquo;t vote for yourself. There is no abstain button: a vote not cast in time simply isn&rsquo;t counted.</li>
          <li>
            A tie for first triggers one 40-second runoff. Everyone votes again, only for one of the tied players (never
            yourself).
          </li>
          <li>If the runoff ties too, or nobody votes at all, the culprit escapes.</li>
          <li>
            A player whose phone has dropped out keeps their seat and character. They can still be accused; they just
            don&rsquo;t act until they come back.
          </li>
        </ul>
      </section>

      <section className="card stack">
        <span className="eyebrow">For the host</span>
        <p>
          Create a room, share the four-letter code or the invite link, and start when 5–14 people are in. You play like
          everyone else. During the talking phases you can add a minute (three times) or move the table on. Timers run
          on the server, so the game keeps going if your phone sleeps. If the host vanishes, another player can take
          over after three minutes.
        </p>
        <p className="small muted">
          Closing or refreshing the page never costs you your seat: reopen the link on the same phone and browser and you are back in.
          New players can only join between rounds.
        </p>
        <p className="notice small">
          Each case has one solution. Once someone has seen a case&rsquo;s reveal, they know its answer, so save
          that case for people who haven&rsquo;t. The host picks the case in the lobby.
        </p>
      </section>

      <Link href="/" className="btn primary">
        Play
      </Link>
    </main>
  );
}
