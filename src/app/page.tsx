import Link from "next/link";
import { StormHero } from "@/components/StormHero";
import { Landing } from "@/components/Landing";
import { Portrait } from "@/components/Portrait";
import { listScenarios } from "@/game/scenarios";

export default function Home() {
  // Only public facts leave the server here: titles, teasers, names and roles.
  const cases = listScenarios().map((s) => ({
    id: s.id,
    title: s.title,
    teaser: s.teaser,
    cast: s.characters.map((c) => ({ id: c.id, name: c.name, role: c.role })),
  }));
  return (
    <main className="wrap stack">
      <header className="hero">
        <StormHero />
        <h1 className="wordmark">
          Lock<span>-</span>in
        </h1>
        <p className="tagline">Everyone has an alibi. Someone&rsquo;s lying.</p>
      </header>
      <Landing />
      {cases.map((s, n) => (
        <section className="card stack" key={s.id}>
          <span className="eyebrow">Case {n + 1}</span>
          <h2>{s.title}</h2>
          <p className="muted">{s.teaser}</p>
          <div className="marquee" aria-label={`The suspects: ${s.cast.map((c) => c.name).join(", ")}`}>
            <div className={`marquee-track${n % 2 ? " reverse" : ""}`} aria-hidden="true">
              {[...s.cast, ...s.cast].map((c, i) => (
                <div className="cast-chip" key={i}>
                  <Portrait id={c.id} size={76} />
                  <strong>{c.name}</strong>
                  <span className="small muted">{c.role}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
      <section className="card stack">
        <p className="small muted center">{cases.length} cases. Fourteen suspects each. The host picks the case in the lobby.</p>
        <p className="small muted">5–14 players · one room · about 15–25 minutes · everyone needs a phone</p>
        <Link className="btn ghost" href="/rules">
          How to play
        </Link>
      </section>
    </main>
  );
}
