import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  addAsset, updateAsset, appendLog, claimRun, finishRun, getEpisode, getSkill, listAssets, runSkill, sandbox, storage, updateEpisode,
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
      if (mimeOf(fileName).startsWith("video/")) await makePreview(run, a.id, path, kind === "short").catch((e) => appendLog(run.id, { type: "info", text: `Preview skipped: ${e.message}` }));
      return { assetId: a.id };
    },
  };
  return ctx;
}

/**
 * Every video a skill saves gets a light streamable copy and a poster frame,
 * made in the same sandbox: 540p H.264 with faststart for the card, JPEG poster.
 */
async function makePreview(run: SkillRun, assetId: string, path: string, vertical: boolean) {
  const q = (s: string) => `'${s.replace(/'/g, "'\\''")}'`;
  const out = `.previews/${assetId}.mp4`, poster = `.previews/${assetId}.jpg`;
  const scale = vertical ? "scale=540:-2" : "scale=-2:540";
  const r = await sandbox.sandboxExec(
    run.id,
    `mkdir -p .previews && ffmpeg -v error -y -i ${q(path)} -vf ${scale} -c:v libx264 -preset veryfast -b:v ${vertical ? "1200k" : "650k"} -maxrate 1500k -bufsize 3000k -c:a aac -b:a 96k -movflags +faststart ${out} && ffmpeg -v error -y -ss 2 -i ${q(path)} -frames:v 1 -vf ${scale} -q:v 4 ${poster}`,
    900,
  );
  if (r.code !== 0) throw new Error(r.stderr.slice(0, 300) || `ffmpeg exit ${r.code}`);
  const previewKey = storage.keyFor(run.episodeId, `${assetId}-preview.mp4`), posterKey = storage.keyFor(run.episodeId, `${assetId}-poster.jpg`);
  await storage.putBytes(previewKey, await sandbox.sandboxGet(run.id, out), "video/mp4");
  await storage.putBytes(posterKey, await sandbox.sandboxGet(run.id, poster), "image/jpeg");
  await updateAsset(assetId, { previewKey, posterKey });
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
  if (!run) {
    // WORKER_DRAIN=1: work through the queue, then exit (how Modal runs it on a schedule).
    if (process.env.WORKER_DRAIN === "1") { console.log("queue empty, exiting"); process.exit(0); }
    await new Promise((r) => setTimeout(r, 2000));
    continue;
  }
  console.log(`→ ${run.skill} on ${run.model} for ${run.episodeId}`);
  await process1(run);
}
