import { chatTurn, createConversation, getConversation, getEpisode } from "@studio/core";
import { requireUser } from "@/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST { episodeId, conversationId?, text, model, skill? }
 * Streams server-sent events: {type: "conversation"|"text"|"tool"|"result"|"error"|"info"|"done", ...}
 */
export async function POST(req: Request) {
  const user = await requireUser();
  const body = (await req.json()) as { episodeId: string; conversationId?: string; text: string; model: string; skill?: string | null };
  const ep = await getEpisode(body.episodeId, user.id);
  if (!ep) return new Response("Not found", { status: 404 });
  if (!body.text?.trim()) return new Response("Empty message", { status: 400 });

  let convoId = body.conversationId;
  if (convoId && !(await getConversation(convoId, ep.id))) return new Response("Not found", { status: 404 });
  if (!convoId) convoId = (await createConversation(ep.id, body.model, body.skill ?? null)).id;

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj: unknown) => controller.enqueue(enc.encode(`data: ${JSON.stringify(obj)}\n\n`));
      send({ type: "conversation", id: convoId });
      try {
        await chatTurn({ conversationId: convoId!, episodeId: ep.id, text: body.text, model: body.model, onEvent: (e) => send(e) });
        send({ type: "done" });
      } catch (err) {
        send({ type: "error", text: err instanceof Error ? err.message : String(err) });
        send({ type: "done" });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive" } });
}
