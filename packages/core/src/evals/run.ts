import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Episode } from "../db/schema.ts";
import { runSkill } from "../agent.ts";
import { resolveModel } from "../models/index.ts";
import { getSkill } from "../skills.ts";
import type { ToolContext } from "../tools.ts";

/**
 * Skill evals: does a skill still do its job on a different model?
 * A case is a starting episode plus checks on the episode after the run.
 */
export type Check =
  | { type: "nonempty"; field: string }
  | { type: "max_words"; field: string; max: number }
  | { type: "min_words"; field: string; min: number }
  | { type: "regex"; field: string; pattern: string; flags?: string; expect?: boolean }
  | { type: "judge"; field: string; rubric: string; model?: string };

export type EvalCase = { name: string; skill: string; episode: Partial<Episode>; instructions?: string; checks: Check[] };
export type CheckResult = { check: Check; pass: boolean; detail: string };
export type CaseResult = { case: string; model: string; pass: boolean; results: CheckResult[]; error?: string; ms: number };

const get = (o: unknown, path: string): unknown => path.split(".").reduce<unknown>((x, k) => (x == null ? x : (x as Record<string, unknown>)[k]), o);
const asText = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : JSON.stringify(v));
const words = (s: string) => (s.replace(/\[[^\]]*\]/g, " ").match(/\S*[\p{L}\p{N}]\S*/gu) ?? []).length;

export function loadCases(dir = resolve(process.cwd(), "evals/cases"), skill?: string): EvalCase[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((s) => !skill || s === skill)
    .flatMap((s) =>
      readdirSync(join(dir, s))
        .filter((f) => f.endsWith(".json"))
        .map((f) => ({ name: `${s}/${f.replace(/\.json$/, "")}`, skill: s, ...JSON.parse(readFileSync(join(dir, s, f), "utf8")) })),
    );
}

async function judge(text: string, rubric: string, spec: string): Promise<{ pass: boolean; detail: string }> {
  const { provider, model } = resolveModel(spec);
  const res = await provider.complete({
    model,
    system: "You grade one output against one rubric. Answer with PASS or FAIL on the first line, then one sentence why.",
    messages: [{ role: "user", parts: [{ type: "text", text: `Rubric: ${rubric}\n\nOutput:\n${text}` }] }],
    tools: [],
    maxTokens: 200,
  });
  const out = res.parts.map((p) => (p.type === "text" ? p.text : "")).join("").trim();
  return { pass: /^PASS/i.test(out), detail: out.split("\n").slice(1).join(" ").trim() || out };
}

export async function runCase(c: EvalCase, modelSpec: string, judgeModel?: string): Promise<CaseResult> {
  const t0 = Date.now();
  const skill = getSkill(c.skill);
  let ep: Record<string, unknown> = { id: "eval", title: "", pitch: "", notes: "", script: "", stage: "script", data: {}, ...c.episode };
  const ctx: ToolContext = {
    async getEpisode() { return ep as unknown as Episode; },
    async updateEpisode(patch) {
      const data = patch.data ? { ...(ep.data as object), ...(patch.data as object) } : ep.data;
      ep = { ...ep, ...patch, data };
    },
  };
  try {
    await runSkill({ skill, modelSpec, ctx, instructions: c.instructions, maxSteps: 20 });
  } catch (err) {
    return { case: c.name, model: modelSpec, pass: false, results: [], error: err instanceof Error ? err.message : String(err), ms: Date.now() - t0 };
  }
  const results: CheckResult[] = [];
  for (const ch of c.checks) {
    const text = asText(get(ep, ch.field));
    if (ch.type === "nonempty") results.push({ check: ch, pass: text.trim().length > 0, detail: `${text.length} chars` });
    else if (ch.type === "max_words") results.push({ check: ch, pass: words(text) <= ch.max, detail: `${words(text)} words` });
    else if (ch.type === "min_words") results.push({ check: ch, pass: words(text) >= ch.min, detail: `${words(text)} words` });
    else if (ch.type === "regex") {
      const hit = new RegExp(ch.pattern, ch.flags ?? "i").test(text);
      results.push({ check: ch, pass: hit === (ch.expect ?? true), detail: hit ? "matched" : "no match" });
    } else if (ch.type === "judge") {
      const j = await judge(text, ch.rubric, ch.model ?? judgeModel ?? process.env.DEFAULT_MODEL ?? "anthropic:claude-opus-5-5");
      results.push({ check: ch, pass: j.pass, detail: j.detail });
    }
  }
  return { case: c.name, model: modelSpec, pass: results.every((r) => r.pass), results, ms: Date.now() - t0 };
}
