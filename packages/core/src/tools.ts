import type { Episode } from "./db/schema.ts";
import type { ToolSpec } from "./models/types.ts";

/**
 * What a skill run can do. The handlers are injected, so the same tools work
 * in the worker (real DB, storage, sandbox) and in evals (fakes).
 */
export type ToolContext = {
  getEpisode(): Promise<Episode>;
  updateEpisode(patch: Record<string, unknown>): Promise<void>;
  /** Present only when the skill needs the render sandbox */
  sandbox?: {
    exec(command: string, timeoutSec?: number): Promise<{ code: number; stdout: string; stderr: string; timedOut: boolean }>;
    readFile(path: string): Promise<string>;
    writeFile(path: string, content: string): Promise<void>;
    /** Copy an episode asset (e.g. the chosen take) into the run folder */
    fetchAsset(assetId: string, path: string): Promise<void>;
    /** Upload a file from the run folder and attach it to the episode */
    saveOutput(path: string, kind: string, label?: string): Promise<{ assetId: string }>;
  };
};

const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object" as const, properties, required });
const str = (description: string) => ({ type: "string", description });

const EPISODE_FIELDS =
  "title, pitch, notes, kind, stage, animSkill, script, and data (pkg: {titles, title, description, tags, thumbNotes}, shorts: [{title, caption}], review: {notes}, post)";

export function toolSpecs(withSandbox: boolean): ToolSpec[] {
  const base: ToolSpec[] = [
    {
      name: "get_episode",
      description: `Read the episode this run is for, including its assets (takes, videos, thumbnails) with ids. Fields: ${EPISODE_FIELDS}.`,
      parameters: obj({}),
    },
    {
      name: "update_episode",
      description: `Save results onto the episode card. Pass only the fields you change. data is merged one level deep. Fields: ${EPISODE_FIELDS}.`,
      parameters: obj({ patch: { type: "object", description: "Fields to change" } }, ["patch"]),
    },
  ];
  if (!withSandbox) return base;
  return base.concat([
    {
      name: "bash",
      description: "Run a shell command in this run's folder inside the render sandbox (ffmpeg, python3, node, pip, npm available). The skill's own files are in ./skill/. Returns exit code, stdout and stderr.",
      parameters: obj({ command: str("Shell command"), timeout_sec: { type: "number", description: "Default 600" } }, ["command"]),
    },
    { name: "read_file", description: "Read a text file from the run folder.", parameters: obj({ path: str("Relative path") }, ["path"]) },
    { name: "write_file", description: "Write a text file (code, script, captions) into the run folder.", parameters: obj({ path: str("Relative path"), content: str("File content") }, ["path", "content"]) },
    {
      name: "fetch_asset",
      description: "Copy one of the episode's assets (by id from get_episode) into the run folder, e.g. the chosen recording.",
      parameters: obj({ asset_id: str("Asset id"), path: str("Where to put it, e.g. input/take.m4a") }, ["asset_id", "path"]),
    },
    {
      name: "save_output",
      description: "Upload a finished file from the run folder and attach it to the episode. kind: video | short | thumbnail | preview | doc | other.",
      parameters: obj({ path: str("Relative path"), kind: str("Asset kind"), label: str("Short label shown on the card") }, ["path", "kind"]),
    },
  ]);
}

const clip = (s: string, n = 12000) => (s.length > n ? s.slice(0, n / 2) + `\n…[${s.length - n} chars cut]…\n` + s.slice(-n / 2) : s);

export async function runTool(ctx: ToolContext, name: string, input: Record<string, unknown>): Promise<string> {
  switch (name) {
    case "get_episode":
      return JSON.stringify(await ctx.getEpisode());
    case "update_episode":
      await ctx.updateEpisode((input.patch ?? {}) as Record<string, unknown>);
      return "saved";
  }
  const sb = ctx.sandbox;
  if (!sb) throw new Error(`Tool ${name} needs the render sandbox, which this skill doesn't use`);
  switch (name) {
    case "bash": {
      const r = await sb.exec(String(input.command), Number(input.timeout_sec ?? 600));
      return clip(`exit ${r.code}${r.timedOut ? " (timed out)" : ""}\n--- stdout\n${r.stdout}\n--- stderr\n${r.stderr}`);
    }
    case "read_file":
      return clip(await sb.readFile(String(input.path)));
    case "write_file":
      await sb.writeFile(String(input.path), String(input.content));
      return "written";
    case "fetch_asset":
      await sb.fetchAsset(String(input.asset_id), String(input.path));
      return "fetched";
    case "save_output":
      return JSON.stringify(await sb.saveOutput(String(input.path), String(input.kind), input.label ? String(input.label) : undefined));
    default:
      throw new Error(`Unknown tool ${name}`);
  }
}
