import type { Room } from "../src/game/types";
import { join, newRoom, start, tick } from "../src/game/engine";

export const T0 = 1_000_000;

/** Deterministic RNG so deals are repeatable. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function lobby(n: number): Room {
  const room = newRoom("TEST", "blackwood", T0);
  for (let i = 0; i < n; i++) {
    join(room, { id: `p${i}`, name: `Player ${i}`, tokenHash: `hash-${i}` }, T0);
  }
  return room;
}

export function started(n: number, seed = 7): Room {
  const room = lobby(n);
  start(room, "p0", T0, seeded(seed));
  return room;
}

/** Let the current phase run out. */
export function expire(room: Room): number {
  const now = (room.deadline ?? T0) + 1;
  tick(room, now);
  return now;
}

export function ids(room: Room) {
  return room.players.map((p) => p.id);
}
