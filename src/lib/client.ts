"use client";
import type { RoomView } from "@/game/types";

// Browser-side session and API helpers. The session secret never leaves this
// device except as a bearer token; the room code alone grants nothing.

const SECRET_KEY = "lockin:secret";
const NAME_KEY = "lockin:name";

let memorySecret = "";
let persistent = true;

/** False when the browser blocks storage: the seat then won't survive a reload. */
export function sessionIsPersistent(): boolean {
  return persistent;
}

export function getSecret(): string {
  if (memorySecret) return memorySecret;
  let s: string | null = null;
  try {
    s = window.localStorage.getItem(SECRET_KEY);
  } catch {
    persistent = false;
  }
  if (!s) {
    const bytes = new Uint8Array(24);
    window.crypto.getRandomValues(bytes);
    s = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    try {
      window.localStorage.setItem(SECRET_KEY, s);
    } catch {
      persistent = false;
    }
  }
  memorySecret = s;
  return s;
}

export function savedName(): string {
  try {
    return window.localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveName(name: string) {
  try {
    window.localStorage.setItem(NAME_KEY, name);
  } catch {}
}

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
  ) {
    super(message);
  }
}

async function call(path: string, init: RequestInit): Promise<RoomView> {
  let res: Response;
  try {
    // A request that hangs (wifi to cellular handoff) must fail, not freeze the UI.
    res = await fetch(path, { ...init, cache: "no-store", signal: AbortSignal.timeout(8000) });
  } catch {
    throw new ApiError("Can't reach the lodge. Check your connection.", "network", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw new ApiError(data?.error ?? "Something went wrong. Try again.", data?.code ?? "server", res.status);
  }
  return data as RoomView;
}

const json = (body: unknown, auth = false): RequestInit => ({
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    ...(auth ? { Authorization: `Bearer ${getSecret()}` } : {}),
  },
  body: JSON.stringify(body),
});

export const api = {
  create: (name: string) => call("/api/rooms", json({ name, secret: getSecret() })),
  join: (code: string, name: string) =>
    call(`/api/rooms/${encodeURIComponent(code)}/join`, json({ name, secret: getSecret() })),
  state: (code: string) =>
    call(`/api/rooms/${encodeURIComponent(code)}`, {
      headers: { Authorization: `Bearer ${getSecret()}` },
    }),
  act: (code: string, body: Record<string, unknown>) =>
    call(`/api/rooms/${encodeURIComponent(code)}/action`, json(body, true)),
};
