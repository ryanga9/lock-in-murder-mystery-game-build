import { join } from "@/game/engine";
import { viewFor } from "@/game/view";
import { createRoom, errorResponse, readBody, mutate, newPlayerId, requireSecret } from "@/server/rooms";

/** Create a room and seat the caller as its host. */
export async function POST(request: Request) {
  try {
    const body = await readBody(request);
    const tokenHash = requireSecret(body.secret);
    const now = Date.now();
    const created = await createRoom(now);
    const { room, result } = await mutate(created.code, now, (room) =>
      join(room, { id: newPlayerId(), name: body.name, tokenHash }, now),
    );
    return Response.json(viewFor(room, result.id, now));
  } catch (e) {
    return errorResponse(e);
  }
}
