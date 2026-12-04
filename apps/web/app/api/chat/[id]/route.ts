import { NextResponse } from "next/server";
import { getConversation, getEpisode } from "@studio/core";
import { requireUser } from "@/auth";

/** GET ?episodeId=… → the conversation with its messages, for reopening a thread. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const episodeId = new URL(req.url).searchParams.get("episodeId") ?? "";
  if (!(await getEpisode(episodeId, user.id))) return NextResponse.json({ error: "not found" }, { status: 404 });
  const c = await getConversation(id, episodeId);
  return c ? NextResponse.json(c) : NextResponse.json({ error: "not found" }, { status: 404 });
}
