import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { sql as dsql, and, eq } from "drizzle-orm";
import { db, episodes, STAGES, type EpisodeData, type Stage } from "./db/index.ts";
import { upsertUser } from "./episodes.ts";

/**
 * Import the cards from the claude.ai Studio prototype.
 *   npm run import:studio -w packages/core -- --email you@gmail.com [--file seed/studio-export.json]
 * Safe to run twice: episodes already imported (same source id) are skipped.
 * Media files stay on your Mac; their names are kept in data.files so they can be attached later.
 */
type StudioCard = {
  id: string; title: string; stage: string; folder?: string; kind?: string; anim?: string; createdAt?: number;
  pitch?: string; notes?: string; script?: string; scriptDoc?: string;
  video?: string; thumbFile?: string; takeFile?: string;
  pkg?: { titles?: string[]; title?: string; description?: string; tags?: string; thumbNotes?: string };
  shorts?: { title: string; caption: string; file?: string }[];
  post?: { date?: string };
};

const ANIM: Record<string, string> = { ted: "ted-ed-style-video", viral: "viral-animated-style", vox: "vox-style-video" };
const STAGE_MAP: Record<string, Stage> = { review: "animate", shorts: "package" };

export function cardToEpisode(c: StudioCard, ownerId: string) {
  const stage = (STAGE_MAP[c.stage] ?? c.stage) as Stage;
  const data: EpisodeData = {
    importedFrom: `studio:${c.id}`,
    ...(c.scriptDoc ? { scriptDoc: c.scriptDoc } : {}),
    ...(c.pkg ? { pkg: c.pkg } : {}),
    ...(c.shorts ? { shorts: c.shorts.map(({ title, caption }) => ({ title, caption })) } : {}),
    ...(c.post ? { post: { date: c.post.date } } : {}),
    files: {
      ...(c.video ? { video: c.video } : {}),
      ...(c.thumbFile ? { thumbnail: c.thumbFile } : {}),
      ...(c.takeFile ? { takes: [c.takeFile] } : {}),
      ...(c.shorts?.some((s) => s.file) ? { shorts: c.shorts.map((s) => s.file ?? "") } : {}),
    },
  };
  return {
    ownerId,
    title: c.title,
    pitch: c.pitch ?? "",
    notes: c.notes ?? "",
    kind: c.kind ?? null,
    stage: STAGES.includes(stage) ? stage : "idea",
    animSkill: c.anim ? ANIM[c.anim] ?? null : null,
    script: c.script ?? "",
    folder: c.folder ?? null,
    data,
    createdAt: c.createdAt ? new Date(c.createdAt) : new Date(),
  };
}

export async function importStudio(email: string, file: string) {
  const cards = JSON.parse(readFileSync(file, "utf8")) as StudioCard[];
  const owner = await upsertUser(email);
  let added = 0, skipped = 0;
  for (const c of cards) {
    const exists = await db().select({ id: episodes.id }).from(episodes)
      .where(and(eq(episodes.ownerId, owner.id), eq(dsql`${episodes.data}->>'importedFrom'`, `studio:${c.id}`)));
    if (exists.length) { skipped++; continue; }
    await db().insert(episodes).values(cardToEpisode(c, owner.id));
    added++;
  }
  return { added, skipped };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
  const email = arg("email");
  if (!email) { console.error("Usage: --email you@gmail.com [--file seed/studio-export.json]"); process.exit(1); }
  const file = resolve(process.cwd(), arg("file") ?? "../../seed/studio-export.json");
  const r = await importStudio(email, file);
  console.log(`Imported ${r.added} episodes (${r.skipped} already there).`);
  process.exit(0);
}
