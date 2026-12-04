import { and, asc, desc, eq } from "drizzle-orm";
import { assets, db, episodes, skillRuns, users, type EpisodeData, type Stage } from "./db/index.ts";

export async function upsertUser(email: string, name?: string | null) {
  const [u] = await db()
    .insert(users)
    .values({ email, name: name ?? null })
    .onConflictDoUpdate({ target: users.email, set: { name: name ?? null } })
    .returning();
  return u;
}

export const listEpisodes = (ownerId: string) =>
  db().select().from(episodes).where(and(eq(episodes.ownerId, ownerId), eq(episodes.archived, false))).orderBy(desc(episodes.updatedAt));

export async function getEpisode(id: string, ownerId?: string) {
  const [e] = await db().select().from(episodes).where(ownerId ? and(eq(episodes.id, id), eq(episodes.ownerId, ownerId)) : eq(episodes.id, id));
  return e ?? null;
}

export async function createEpisode(ownerId: string, title: string, pitch = "") {
  const [e] = await db().insert(episodes).values({ ownerId, title, pitch }).returning();
  return e;
}

export type EpisodePatch = Partial<{ title: string; pitch: string; notes: string; kind: string | null; stage: Stage; animSkill: string | null; script: string; folder: string | null; archived: boolean; data: EpisodeData }>;

/** Shallow-merges `data` so callers can update one part (pkg, shorts...) at a time. */
export async function updateEpisode(id: string, patch: EpisodePatch) {
  const cur = await getEpisode(id);
  if (!cur) throw new Error("episode not found");
  const data = patch.data ? { ...cur.data, ...patch.data } : cur.data;
  const [e] = await db().update(episodes).set({ ...patch, data, updatedAt: new Date() }).where(eq(episodes.id, id)).returning();
  return e;
}

export const listAssets = (episodeId: string) => db().select().from(assets).where(eq(assets.episodeId, episodeId)).orderBy(asc(assets.createdAt));

export async function addAsset(a: typeof assets.$inferInsert) {
  const [row] = await db().insert(assets).values(a).returning();
  return row;
}

export async function updateAsset(id: string, patch: Partial<typeof assets.$inferInsert>) {
  const [row] = await db().update(assets).set(patch).where(eq(assets.id, id)).returning();
  return row;
}

export const listRuns = (episodeId: string) => db().select().from(skillRuns).where(eq(skillRuns.episodeId, episodeId)).orderBy(desc(skillRuns.createdAt));
