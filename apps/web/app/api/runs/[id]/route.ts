import { NextResponse } from "next/server";
import { getEpisode, getRun } from "@studio/core";
import { requireUser } from "@/auth";

/** Polled by the episode page while a skill run is going. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const run = await getRun(id);
  if (!run || !(await getEpisode(run.episodeId, user.id))) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(run);
}
