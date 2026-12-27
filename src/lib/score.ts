"use client";

// The narrator's backing music, synthesised live with the Web Audio API: a low
// drone, slow minor-key strings, a heartbeat drum and sparse, echoing piano
// notes. There are no audio files. It must be started from a tap (browsers,
// iPhones especially, only allow sound after one).

export type Mood = "story" | "tense" | "finale";

const NOTE = (semitonesFromA4: number) => 440 * 2 ** (semitonesFromA4 / 12);
// D minor. Each chord: bass note, then the string voices.
const CHORDS: number[][] = [
  [-31, -19, -16, -12], // Dm:  D2 | D3 F3 A3
  [-35, -23, -19, -16], // Bb:  Bb1 | Bb2 D3 F3
  [-38, -26, -23, -19], // Gm:  G1 | G2 Bb2 D3
  [-36, -24, -20, -15], // A:   A1 | A2 C#3 E3 (the dominant, for unease)
];
const MELODY = [-7, -5, -4, 0, 1, 3, 5, 8]; // D4 E4 F4 A4 Bb4 C5 D5 F5

class Score {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: GainNode | null = null;
  private echo: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private stopTimer: ReturnType<typeof setTimeout> | null = null;
  private drone: OscillatorNode[] = [];
  private nextBar = 0;
  private bar = 0;
  private mood: Mood = "story";
  analyser: AnalyserNode | null = null;

  /** Call from a tap. Safe to call again. */
  unlock() {
    if (typeof window === "undefined") return;
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    if (!this.ctx) {
      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = 0;
      const squash = ctx.createDynamicsCompressor();
      const analyser = ctx.createAnalyser();
      master.connect(squash).connect(analyser).connect(ctx.destination);

      // Everything plays into the bus; a feedback delay gives it a hall.
      const bus = ctx.createGain();
      const echo = ctx.createGain();
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.37;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.42;
      const damp = ctx.createBiquadFilter();
      damp.type = "lowpass";
      damp.frequency.value = 1800;
      echo.connect(delay).connect(damp).connect(feedback).connect(delay);
      damp.connect(bus);
      bus.connect(master);

      this.ctx = ctx;
      this.master = master;
      this.bus = bus;
      this.echo = echo;
      this.analyser = analyser;
    }
    if (this.ctx.state !== "running") void this.ctx.resume();
  }

  get ready() {
    return !!this.ctx;
  }

  start(mood: Mood) {
    const { ctx, master, bus } = this;
    if (!ctx || !master || !bus) return;
    if (ctx.state !== "running") void ctx.resume();
    this.mood = mood;
    if (this.stopTimer) clearTimeout(this.stopTimer);
    this.stopTimer = null;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(mood === "finale" ? 0.36 : 0.28, now + 1.6);

    if (!this.timer) {
      // The drone: two slightly detuned low saws, heavily filtered, breathing.
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 260;
      const breath = ctx.createOscillator();
      breath.frequency.value = 0.07;
      const depth = ctx.createGain();
      depth.gain.value = 120;
      breath.connect(depth).connect(filter.frequency);
      const level = ctx.createGain();
      level.gain.value = 0.32;
      filter.connect(level).connect(bus);
      for (const detune of [-7, 6]) {
        const o = ctx.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = NOTE(-31) / 2; // D1
        o.detune.value = detune;
        o.connect(filter);
        o.start();
        this.drone.push(o);
      }
      breath.start();
      this.drone.push(breath);

      this.nextBar = now + 0.1;
      this.bar = 0;
      this.timer = setInterval(() => this.schedule(), 200);
      this.schedule();
    }
  }

  /** Fade out and fall silent. */
  stop(fadeSeconds = 3.5) {
    const { ctx, master } = this;
    if (!ctx || !master || !this.timer) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + fadeSeconds);
    if (this.stopTimer) clearTimeout(this.stopTimer);
    this.stopTimer = setTimeout(() => {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      for (const o of this.drone) {
        try {
          o.stop();
        } catch {
          /* already stopped */
        }
      }
      this.drone = [];
    }, fadeSeconds * 1000 + 200);
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    const barLength = this.mood === "story" ? 6 : this.mood === "tense" ? 4.4 : 3.6;
    while (this.nextBar < ctx.currentTime + 1) {
      this.playBar(this.nextBar, barLength);
      this.nextBar += barLength;
      this.bar++;
    }
  }

  private playBar(t: number, len: number) {
    const chord = CHORDS[[0, 1, 0, 3, 0, 2, 1, 3][this.bar % 8]];
    // Strings: slow swell in, slow swell out, overlapping the next bar.
    chord.forEach((semi, i) => {
      const f = NOTE(semi);
      for (const detune of [-6, 7]) this.voice("sawtooth", f, t, len * 1.25, i === 0 ? 0.11 : 0.07, { attack: len * 0.35, detune, cutoff: i === 0 ? 300 : 900 });
    });
    // A high, thin tremolo line for unease.
    if (this.mood !== "story" || this.bar % 2 === 1) {
      this.voice("sawtooth", NOTE(chord[3] + 24), t, len, 0.022, { attack: len * 0.5, cutoff: 2600, tremolo: 7 });
    }
    // The heartbeat: two soft drum hits.
    const beats = this.mood === "story" ? [0] : this.mood === "tense" ? [0, len / 2] : [0, len / 4, len / 2, (3 * len) / 4];
    for (const b of beats) {
      this.drum(t + b, 0.55);
      this.drum(t + b + 0.28, 0.3);
    }
    // Sparse piano, sent to the echo.
    const notes = this.mood === "finale" ? 3 : 2;
    for (let i = 0; i < notes; i++) {
      if (Math.random() < 0.7) {
        const semi = MELODY[Math.floor(Math.random() * MELODY.length)];
        this.piano(NOTE(semi), t + (len / notes) * i + Math.random() * 0.6);
      }
    }
    // The finale gets a rising brass swell every other bar.
    if (this.mood === "finale" && this.bar % 2 === 0) {
      this.voice("sawtooth", NOTE(chord[0] + 12), t, len, 0.09, { attack: len * 0.8, cutoff: 700 });
    }
  }

  private voice(
    type: OscillatorType,
    freq: number,
    t: number,
    dur: number,
    peak: number,
    o: { attack: number; detune?: number; cutoff: number; tremolo?: number },
  ) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = o.detune ?? 0;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = o.cutoff;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + o.attack);
    gain.gain.linearRampToValueAtTime(0, t + dur);
    osc.connect(filter).connect(gain);
    if (o.tremolo) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = o.tremolo;
      const amount = ctx.createGain();
      amount.gain.value = peak * 0.6;
      lfo.connect(amount).connect(gain.gain);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    gain.connect(this.bus!);
    osc.start(t);
    osc.stop(t + dur + 0.1);
  }

  private drum(t: number, peak: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(peak, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain).connect(this.bus!);
    osc.start(t);
    osc.stop(t + 0.6);
  }

  private piano(freq: number, t: number) {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 2.6);
    for (const [mult, level] of [
      [1, 1],
      [2, 0.35],
      [3, 0.12],
    ]) {
      const osc = ctx.createOscillator();
      osc.type = mult === 1 ? "triangle" : "sine";
      osc.frequency.value = freq * mult;
      const part = ctx.createGain();
      part.gain.value = level;
      osc.connect(part).connect(gain);
      osc.start(t);
      osc.stop(t + 2.7);
    }
    gain.connect(this.bus!);
    gain.connect(this.echo!);
  }
}

export const score = new Score();
