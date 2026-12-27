"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MotionConfig, motion } from "motion/react";
import { ApiError, api, saveName, savedName } from "@/lib/client";

export function Landing() {
  const router = useRouter();
  const [mode, setMode] = useState<"menu" | "host" | "join">("menu");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Restore the last name used on this device (client-only storage).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(savedName());
  }, []);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const view = mode === "host" ? await api.create(name) : await api.join(code, name);
      saveName(name.trim());
      router.push(`/r/${view.code}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  if (mode === "menu") {
    return (
      <MotionConfig reducedMotion="user">
        <div className="stack">
          <motion.button
            className="btn primary"
            onClick={() => setMode("host")}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, type: "spring", stiffness: 240, damping: 20 }}
            whileTap={{ scale: 0.97 }}
          >
            Host a Game
          </motion.button>
          <motion.button
            className="btn"
            onClick={() => setMode("join")}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25, type: "spring", stiffness: 240, damping: 20 }}
            whileTap={{ scale: 0.97 }}
          >
            Join a Game
          </motion.button>
        </div>
      </MotionConfig>
    );
  }

  return (
    <motion.form
      className="card glow stack"
      onSubmit={go}
      initial={{ opacity: 0, scale: 0.96, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 22 }}
    >
      <h2>{mode === "host" ? "Host a game" : "Join a game"}</h2>
      {mode === "join" && (
        <div className="field">
          <label htmlFor="code">Room code</label>
          <input
            id="code"
            className="input code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))}
            placeholder="ABCD"
            autoCapitalize="characters"
            autoComplete="off"
            autoCorrect="off"
            inputMode="text"
            required
          />
        </div>
      )}
      <div className="field">
        <label htmlFor="name">Your name</label>
        <input
          id="name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={16}
          placeholder="What the table calls you"
          autoComplete="given-name"
          required
        />
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button className="btn primary" disabled={busy || !name.trim() || (mode === "join" && code.length < 4)}>
        {busy ? "One moment…" : mode === "host" ? "Create room" : "Join room"}
      </button>
      <button type="button" className="btn ghost" onClick={() => { setMode("menu"); setError(""); }}>
        Back
      </button>
      {mode === "host" && <p className="small muted">You&rsquo;ll play too. The app deals your secret card like everyone else&rsquo;s.</p>}
    </motion.form>
  );
}
