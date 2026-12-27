import "server-only";
import { Redis } from "@upstash/redis";
import type { Room } from "@/game/types";
import { GameError } from "@/game/engine";

// Durable room storage with optimistic concurrency. Production uses Upstash
// Redis over REST (works across Vercel function instances). With no Redis
// credentials, local development and tests fall back to process memory.

export interface RoomStore {
  get(code: string): Promise<Room | null>;
  /** Create only if the code is free. */
  create(room: Room): Promise<boolean>;
  /** Write only if the stored version still equals `expectedV`. */
  replace(room: Room, expectedV: number): Promise<boolean>;
}

/** Rooms disappear this long after their last change. */
const TTL_SECONDS = 60 * 60 * 12;
const key = (code: string) => `lockin:room:${code}`;

const CAS_SCRIPT = `
local cur = redis.call('GET', KEYS[1])
if not cur then return -1 end
local ok, doc = pcall(cjson.decode, cur)
if not ok or tonumber(doc.v) ~= tonumber(ARGV[1]) then return 0 end
redis.call('SET', KEYS[1], ARGV[2], 'EX', tonumber(ARGV[3]))
return 1
`;

class RedisStore implements RoomStore {
  constructor(private redis: Redis) {}

  async get(code: string) {
    return (await this.redis.get<Room>(key(code))) ?? null;
  }

  async create(room: Room) {
    const res = await this.redis.set(key(room.code), JSON.stringify(room), {
      nx: true,
      ex: TTL_SECONDS,
    });
    return res === "OK";
  }

  async replace(room: Room, expectedV: number) {
    const res = await this.redis.eval(
      CAS_SCRIPT,
      [key(room.code)],
      [String(expectedV), JSON.stringify(room), String(TTL_SECONDS)],
    );
    return Number(res) === 1;
  }
}

class MemoryStore implements RoomStore {
  private rooms = new Map<string, string>();

  async get(code: string) {
    const raw = this.rooms.get(code);
    return raw ? (JSON.parse(raw) as Room) : null;
  }

  async create(room: Room) {
    if (this.rooms.has(room.code)) return false;
    this.rooms.set(room.code, JSON.stringify(room));
    return true;
  }

  async replace(room: Room, expectedV: number) {
    const raw = this.rooms.get(room.code);
    if (!raw || (JSON.parse(raw) as Room).v !== expectedV) return false;
    this.rooms.set(room.code, JSON.stringify(room));
    return true;
  }
}

function redisCredentials(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

export function storeKind(): "redis" | "memory" {
  return redisCredentials() ? "redis" : "memory";
}

const globalForStore = globalThis as unknown as { __lockinStore?: RoomStore };

export function getStore(): RoomStore {
  if (globalForStore.__lockinStore) return globalForStore.__lockinStore;
  const creds = redisCredentials();
  if (!creds && process.env.VERCEL) {
    // Memory would silently lose rooms between function instances.
    console.error("Lock-in has no room store. Set KV_REST_API_URL and KV_REST_API_TOKEN (Upstash Redis).");
    throw new GameError(
      "no-store",
      "This site's room storage isn't connected yet, so rooms can't be opened. (Site owner: connect an Upstash Redis store to the project and redeploy.)",
      503,
    );
  }
  const store: RoomStore = creds ? new RedisStore(new Redis(creds)) : new MemoryStore();
  globalForStore.__lockinStore = store;
  return store;
}
