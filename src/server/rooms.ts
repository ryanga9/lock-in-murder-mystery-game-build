import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import type { Room, RoomView } from "@/game/types";
import { GameError, findByToken, newRoom, tick, touch } from "@/game/engine";
import { viewFor } from "@/game/view";
import { DEFAULT_SCENARIO_ID } from "@/game/scenarios";
import { getStore } from "./store";

// No I, L, O or U: codes are read aloud across a room and typed on phones.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ";
export const CODE_LENGTH = 4;

export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z]/g, "").slice(0, CODE_LENGTH);
}

function randomCode(): string {
  let s = "";
  for (let i = 0; i < CODE_LENGTH; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return s;
}

export function newPlayerId(): string {
  return "p_" + randomBytes(9).toString("base64url");
}

export function hashSecret(secret: string): string {
  return createHash("sha256").update(secret).digest("hex");
}

/** A session secret is chosen by the browser; it must be long enough to be unguessable. */
export function requireSecret(raw: unknown): string {
  if (typeof raw !== "string" || raw.length < 24 || raw.length > 200) {
    throw new GameError("bad-session", "Missing session. Reload and try again.");
  }
  return hashSecret(raw);
}

export function tokenHashFrom(request: Request): string | null {
  const header = request.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.{24,200})$/.exec(header);
  return m ? hashSecret(m[1]) : null;
}

export async function createRoom(now: number): Promise<Room> {
  const store = getStore();
  for (let i = 0; i < 20; i++) {
    const room = newRoom(randomCode(), DEFAULT_SCENARIO_ID, now);
    if (await store.create(room)) return room;
  }
  throw new GameError("busy", "Couldn't find a free room code. Try again.", 503);
}

/**
 * Load, change and save a room with optimistic concurrency. `fn` runs on a
 * fresh copy each attempt, so it must be safe to run more than once. The clock
 * is advanced before and after, so an action that arrives after its phase has
 * expired is judged against the phase the room is really in.
 */
export async function mutate<T>(
  rawCode: string,
  now: number,
  fn: (room: Room) => T,
): Promise<{ room: Room; result: T }> {
  const store = getStore();
  const code = normalizeCode(rawCode);
  for (let attempt = 0; attempt < 8; attempt++) {
    const room = await store.get(code);
    if (!room) throw new GameError("no-room", "No room with that code. Check the code and try again.", 404);
    const before = JSON.stringify(room);
    const expectedV = room.v;
    tick(room, now);
    const result = fn(room);
    tick(room, now);
    if (JSON.stringify(room) === before) return { room, result };
    room.v = expectedV + 1;
    if (await store.replace(room, expectedV)) return { room, result };
    await new Promise((r) => setTimeout(r, 15 + Math.random() * 40 * (attempt + 1)));
  }
  throw new GameError("busy", "The room is busy. Try again.", 503);
}

/** Read a room for one viewer, advancing the clock and marking them present. */
export async function readRoom(
  code: string,
  tokenHash: string | null,
  now: number,
): Promise<RoomView> {
  const { room, result } = await mutate(code, now, (room) => {
    const viewer = findByToken(room, tokenHash);
    if (viewer) touch(room, viewer.id, now);
    return viewer?.id ?? null;
  });
  return viewFor(room, result, now);
}

/** Parse a JSON object body; anything else is treated as empty. */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

export function errorResponse(e: unknown): Response {
  if (e instanceof GameError) {
    return Response.json({ error: e.message, code: e.code }, { status: e.status });
  }
  console.error(e);
  return Response.json({ error: "Something went wrong. Try again.", code: "server" }, { status: 500 });
}
