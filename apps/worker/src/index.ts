import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  addAsset, appendLog, claimRun, finishRun, getEpisode, getSkill, listAssets, runSkill, sandbox, storage, updateEpisode,
  type Skill, type SkillRun, type ToolContext,
} from "@studio/core";

/**
 * The worker: claims queued skill runs, gives the model its tools (episode,
 * sandbox, storage), runs the skill, and writes results back to the card.
 * Run as many copies as you like.
 */
process.env.SKILLS_DIR ??= resolve(process.cwd(), "../../skills");
const workerId = `worker-${process.pid}`;

const MIME: Record<string, string> = { mp4: "video/mp4", mov: "video/quicktime", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", m4a: "audio/mp4", wav: "audio/wav", mp3: "audio/mpeg", srt: "text/plain", md: "text/markdown", txt: "text/plain", json: "application/json" };
const mimeOf = (p: string) => MIME[p.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

function filesIn(dir: string, base = dir): string[] {
  return readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? filesIn(join(dir, f), base) : [join(dir, f).slice(base.length + 1)]));
}

function contextFor(run: SkillRun, skill: Skill): ToolContext {
  const ctx: ToolContext = {
    async getEpisode() {
      const e = await getEpisode(run.episodeId);
      if (!e) throw new Error("episode deleted");
      const assets = await listAssets(run.episodeId);
      return { ...e, assets: assets.map(({ id, kind, fileName, mime, bytes, durationSec }) => ({ id, kind, fileName, mime, bytes, durationSec })) } as typeof e;
    },
    async updateEpisode(patch) {
      const allowed = ["title", "pitch", "notes", "kind", "animSkill", "script", "data"];
      const clean = Object.fromEntries(Object.entries(patch).filter(([k]) => allowed.includes(k)));
      await updateEpisode(run.episodeId, clean);
    },
  };
  if (!skill.needsSandbox) return ctx;
  ctx.sandbox = {
    exec: (cmd, t) => sandbox.sandboxExec(run.id, cmd, t),
    readFile: async (p) => new TextDecoder().decode(await sandbox.sandboxGet(run.id, p)),
    writeFile: (p, c) => sandbox.sandboxPut(run.id, p, new TextEncoder().encode(c)),
    async fetchAsset(assetId, path) {
      const a = (await listAssets(run.episodeId)).find((x) => x.id === assetId);
      if (!a) throw new Error(`no asset ${assetId} on this episode`);
      await sandbox.sandboxPut(run.id, path, await storage.getBytes(a.storageKey));
    },
    async saveOutput(path, kind, label) {
      const bytes = await sandbox.sandboxGet(run.id, path);
      const fileName = path.split("/").pop() ?? "output";
      const key = storage.keyFor(run.episodeId, fileName);
      await storage.putBytes(key, bytes, mimeOf(fileName));
      const a = await addAsset({ episodeId: run.episodeId, kind: kind as never, storageKey: key, fileName: label ? `${label} (${fileName})` : fileName, mime: mimeOf(fileName), bytes: bytes.length, runId: run.id });
      return { assetId: a.id };
    },
  };
  return ctx;
}

async function process1(run: SkillRun) {
  const skill = getSkill(run.skill);
  if (skill.needsSandbox) {
    // Put the skill's helper files in ./skill/ so its scripts can run as written.
    for (const f of filesIn(skill.dir)) await sandbox.sandboxPut(run.id, `skill/${f}`, readFileSync(join(skill.dir, f)));
  }
  try {
    const { summary } = await runSkill({
      skill,
      modelSpec: run.model,
      instructions: run.instructions,
      ctx: contextFor(run, skill),
      onEvent: (e) => appendLog(run.id, e),
    });
    await finishRun(run.id, { summary });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await appendLog(run.id, { type: "error", text: msg });
    await finishRun(run.id, { error: msg });
  } finally {
    if (skill.needsSandbox) await sandbox.sandboxCleanup(run.id);
  }
}

console.log(`${workerId} watching for skill runs`);
for (;;) {
  const run = await claimRun(workerId).catch((e) => { console.error(e); return null; });
  if (!run) { await new Promise((r) => setTimeout(r, 2000)); continue; }
  console.log(`→ ${run.skill} on ${run.model} for ${run.episodeId}`);
  await process1(run);
}
