import Link from "next/link";
import { LodgeArt } from "@/components/Art";
import { Landing } from "@/components/Landing";
import { Portrait } from "@/components/Portrait";
import { DEFAULT_SCENARIO_ID, getScenario } from "@/game/scenarios";

export default function Home() {
  // Only public facts leave the server here: names and roles.
  const cast = getScenario(DEFAULT_SCENARIO_ID).characters.map((c) => ({ id: c.id, name: c.name, role: c.role }));
  return (
    <main className="wrap stack">
      <header className="hero">
        <LodgeArt />
        <h1 className="wordmark">
          Lock<span>-</span>in
        </h1>
        <p className="tagline">Everyone has an alibi. Someone&rsquo;s lying.</p>
      </header>
      <Landing />
      <section className="card stack">
        <span className="eyebrow">Tonight&rsquo;s case</span>
        <h2>The Last Toast at Blackwood Lodge</h2>
        <p className="muted">
          A storm shuts the only road out. The lodge owner is found dead before his ten o&rsquo;clock toast. One of you
          did it. The rest have one evening to work out who.
        </p>
        <div className="marquee" aria-label={`The suspects: ${cast.map((c) => c.name).join(", ")}`}>
          <div className="marquee-track" aria-hidden="true">
            {[...cast, ...cast].map((c, i) => (
              <div className="cast-chip" key={i}>
                <Portrait id={c.id} size={76} />
                <strong>{c.name}</strong>
                <span className="small muted">{c.role}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="small muted center">Fourteen suspects. One of them did it.</p>
        <p className="small muted">5–14 players · one room · about 15–25 minutes · everyone needs a phone</p>
        <Link className="btn ghost" href="/rules">
          How to play
        </Link>
      </section>
    </main>
  );
}
