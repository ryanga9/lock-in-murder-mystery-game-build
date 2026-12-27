import {
  GameError,
  claimHost,
  setScenario,
  extend,
  findByToken,
  ready,
  removePlayer,
  sealPick,
  skip,
  start,
  submit,
  toLobby,
  touch,
  vote,
} from "@/game/engine";
import { viewFor } from "@/game/view";
import { errorResponse, readBody, mutate, tokenHashFrom } from "@/server/rooms";

const str = (v: unknown): string => {
  if (typeof v !== "string" || !v || v.length > 64) throw new GameError("bad-request", "Bad request.");
  return v;
};
/** `null` must be sent explicitly: a missing field never means "hold back" or "pass". */
const strOrNull = (v: unknown): string | null => (v === null ? null : str(v));

/** Every in-game action. The caller is identified only by their session secret. */
export async function POST(request: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const body = await readBody(request);
    const tokenHash = tokenHashFrom(request);
    const now = Date.now();
    const { room, result } = await mutate(code, now, (room) => {
      const me = findByToken(room, tokenHash);
      if (!me) throw new GameError("not-seated", "You are not in this room.", 403);
      touch(room, me.id, now);
      // Clients say which phase and round they think they are acting in, so a
      // late or repeated tap can never land on the following phase.
      if (
        (typeof body.phase === "string" && body.phase !== room.phase) ||
        (typeof body.round === "number" && body.round !== room.round)
      ) {
        throw new GameError("wrong-phase", "That step is already over.", 409);
      }
      switch (body.type) {
        case "start":
          start(room, me.id, now, Math.random);
          break;
        case "ready":
          ready(room, me.id);
          break;
        case "submit":
          submit(room, me.id, strOrNull(body.cardId));
          break;
        case "seal":
          sealPick(room, me.id, strOrNull(body.targetId));
          break;
        case "vote":
          vote(room, me.id, str(body.targetId));
          break;
        case "extend":
          // The client names the deadline it is extending, so a duplicated
          // request can't spend two extensions.
          if (typeof body.deadline === "number" && body.deadline !== room.deadline) break;
          extend(room, me.id);
          break;
        case "skip":
          skip(room, me.id, now);
          break;
        case "lobby":
          toLobby(room, me.id);
          break;
        case "scenario":
          setScenario(room, me.id, str(body.scenarioId));
          break;
        case "claim-host":
          claimHost(room, me.id, now);
          break;
        case "remove":
          removePlayer(room, me.id, str(body.targetId));
          break;
        default:
          throw new GameError("bad-request", "Unknown action.");
      }
      return me.id;
    });
    // A player who just left has no seat any more; viewFor handles that.
    return Response.json(viewFor(room, result, now));
  } catch (e) {
    return errorResponse(e);
  }
}
