"use client";

// The narrator reads the game aloud using the phone's built-in voice (the Web
// Speech API). One phone at the table turns it on. iOS only lets a page speak
// after a tap, so turning it on speaks straight away to unlock the voice.

import { useCallback, useEffect, useRef, useState } from "react";

const KEY = "lockin:narrator";

export function narratorSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
  const prefer = ["Daniel", "Arthur", "Google UK English Male", "Samantha", "Karen"];
  for (const name of prefer) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) return v;
  }
  return voices.find((v) => v.lang === "en-GB") ?? voices[0];
}

function say(lines: string[], interrupt: boolean) {
  const synth = window.speechSynthesis;
  if (interrupt) synth.cancel();
  const voice = pickVoice();
  for (const line of lines) {
    const u = new SpeechSynthesisUtterance(line);
    if (voice) u.voice = voice;
    u.lang = voice?.lang ?? "en-GB";
    u.rate = 0.92;
    u.pitch = 0.9;
    synth.speak(u);
  }
}

/**
 * `script` is what to read for the current moment and `scriptKey` changes when
 * the moment does (a new phase). While on, each new moment is read once.
 */
export function useNarrator(scriptKey: string, script: string[] | undefined) {
  const [on, setOn] = useState(false);
  const spoken = useRef<string | null>(null);
  const supported = narratorSupported();

  // A reload keeps the choice, but the voice stays locked until the next tap.
  const [needsTap, setNeedsTap] = useState(() => {
    try {
      return narratorSupported() && window.localStorage.getItem(KEY) === "1";
    } catch {
      return false; // storage blocked: the narrator simply starts off
    }
  });

  useEffect(() => {
    if (!on || !script?.length || spoken.current === scriptKey) return;
    spoken.current = scriptKey;
    say(script, true);
  }, [on, scriptKey, script]);

  useEffect(() => () => {
    if (narratorSupported()) window.speechSynthesis.cancel();
  }, []);

  const remember = (v: boolean) => {
    try {
      window.localStorage.setItem(KEY, v ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  /** Must be called from a tap. */
  const turnOn = useCallback(() => {
    if (!supported) return;
    spoken.current = scriptKey;
    say(script?.length ? script : ["The narrator is on."], true);
    setOn(true);
    setNeedsTap(false);
    remember(true);
  }, [supported, scriptKey, script]);

  const turnOff = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    setOn(false);
    setNeedsTap(false);
    remember(false);
  }, [supported]);

  /** Must be called from a tap. Reads the current moment again. */
  const replay = useCallback(() => {
    if (supported && script?.length) say(script, true);
  }, [supported, script]);

  /** A short interjection ("one minute left") that does not cut the story off. */
  const cue = useCallback(
    (line: string) => {
      if (supported && on) say([line], false);
    },
    [supported, on],
  );

  return { supported, on, needsTap, turnOn, turnOff, replay, cue };
}
