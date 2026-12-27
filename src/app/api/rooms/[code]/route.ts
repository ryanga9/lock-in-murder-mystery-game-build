import { errorResponse, readRoom, tokenHashFrom } from "@/server/rooms";

/** The room as the caller is allowed to see it. Polled by every client. */
export async function GET(request: Request, ctx: { params: Promise<{ code: string }> }) {
  try {
    const { code } = await ctx.params;
    const view = await readRoom(code, tokenHashFrom(request), Date.now());
    return Response.json(view, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return errorResponse(e);
  }
}
