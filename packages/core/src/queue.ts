import { eq, sql as dsql } from "drizzle-orm";
import { db, skillRuns, sql, type RunEvent, type SkillRun } from "./db/index.ts";
import { getSkill } from "./skills.ts";

/** Queue a skill run for an episode. The model defaults to the skill's own, then DEFAULT_MODEL. */
export async function enqueueRun(episodeId: string, skillName: string, instructions = "", model?: string) {
  const skill = getSkill(skillName);
  const spec = model || skill.model || process.env.DEFAULT_MODEL || "anthropic:claude-opus-5-5";
  const [run] = await db().insert(skillRuns).values({ episodeId, skill: skill.name, model: spec, instructions }).returning();
  return run;
}

/** Claim the oldest queued run. Safe with many workers (SKIP LOCKED). */
export async function claimRun(workerId: string): Promise<SkillRun | null> {
  const rows = await sql()`
    update skill_runs set status = 'running', locked_by = ${workerId}, started_at = now()
    where id = (
      select id from skill_runs where status = 'queued'
      order by created_at for update skip locked limit 1
    )
    returning id`;
  if (!rows.length) return null;
  const [run] = await db().select().from(skillRuns).where(eq(skillRuns.id, rows[0].id as string));
  return run ?? null;
}

export async function appendLog(runId: string, ev: Omit<RunEvent, "t">) {
  const e: RunEvent = { t: Date.now(), ...ev, text: ev.text.slice(0, 4000) };
  await db().update(skillRuns).set({ log: dsql`${skillRuns.log} || ${JSON.stringify([e])}::jsonb` }).where(eq(skillRuns.id, runId));
}

export async function finishRun(runId: string, result: { summary?: string; error?: string }) {
  await db()
    .update(skillRuns)
    .set({ status: result.error ? "failed" : "done", summary: result.summary ?? null, error: result.error ?? null, finishedAt: new Date() })
    .where(eq(skillRuns.id, runId));
}

export async function getRun(id: string) {
  const [r] = await db().select().from(skillRuns).where(eq(skillRuns.id, id));
  return r ?? null;
}
