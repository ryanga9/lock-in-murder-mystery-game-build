import { join } from "@/game/engine";
import { viewFor } from "@/game/view";
import { errorResponse, readBody, mutate, newPlayerId, requireSecret } from "@/server/rooms";

/** Take a seat in the lobby. Retrying with the same secret returns the same seat. */
export async function POST(request: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const body = await readBody(request);
    const tokenHash = requireSecret(body.secret);
    const now = Date.now();
    const { room, result } = await mutate(code, now, (room) =>
      join(room, { id: newPlayerId(), name: body.name, tokenHash }, now),
    );
    return Response.json(viewFor(room, result.id, now));
  } catch (e) {
    return errorResponse(e);
  }
}
