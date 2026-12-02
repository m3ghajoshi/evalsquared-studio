import { resolveModel, type Message, type Part } from "./models/index.ts";
import type { Skill } from "./skills.ts";
import { runTool, toolSpecs, type ToolContext } from "./tools.ts";

export type AgentEvent = { type: "text" | "tool" | "result" | "error" | "info"; text: string };

const BASE_SYSTEM = `You are running one of the creator's own skills inside EvalSquared Studio.
Follow the skill's instructions closely; they are the creator's craft and take priority over your defaults.
Nobody is watching live, so do not ask questions. Where the skill says to ask, pick the most reasonable option and say what you picked in your final summary.
Use the tools to read the episode, run code, and save results onto the episode card. Save finished files with save_output.
When you're done, reply with a short plain summary of what you made and any choices you made.`;

export function systemPrompt(skill: Skill) {
  const files = skill.files.length ? `\n\nThe skill's helper files are in ./skill/ in the sandbox:\n${skill.files.map((f) => `- skill/${f}`).join("\n")}` : "";
  return `${BASE_SYSTEM}\n\n# Skill: ${skill.name}\n${skill.description}\n\n${skill.instructions}${files}`;
}

/**
 * The whole agent loop: model-agnostic. Swap `modelSpec` and the same skill
 * runs on another provider.
 */
export async function runSkill(opts: {
  skill: Skill;
  modelSpec: string;
  ctx: ToolContext;
  instructions?: string;
  maxSteps?: number;
  onEvent?: (e: AgentEvent) => void | Promise<void>;
}): Promise<{ summary: string; messages: Message[]; steps: number }> {
  const { provider, model } = resolveModel(opts.modelSpec);
  const emit = async (e: AgentEvent) => { await opts.onEvent?.(e); };
  const tools = toolSpecs(!!opts.ctx.sandbox);
  const messages: Message[] = [
    {
      role: "user",
      parts: [{ type: "text", text: `Run the "${opts.skill.name}" skill for this episode. Start with get_episode.${opts.instructions ? `\n\nNotes from the creator:\n${opts.instructions}` : ""}` }],
    },
  ];
  await emit({ type: "info", text: `Running ${opts.skill.name} on ${opts.modelSpec}` });
  const maxSteps = opts.maxSteps ?? 60;
  let summary = "";
  for (let step = 1; step <= maxSteps; step++) {
    const res = await provider.complete({ model, system: systemPrompt(opts.skill), messages, tools });
    messages.push({ role: "assistant", parts: res.parts });
    for (const p of res.parts) if (p.type === "text" && p.text.trim()) { summary = p.text; await emit({ type: "text", text: p.text }); }
    const calls = res.parts.filter((p): p is Extract<Part, { type: "tool_call" }> => p.type === "tool_call");
    if (res.stop === "end" || !calls.length) return { summary, messages, steps: step };
    const results: Part[] = [];
    for (const c of calls) {
      await emit({ type: "tool", text: `${c.name} ${JSON.stringify(c.input).slice(0, 300)}` });
      try {
        const out = await runTool(opts.ctx, c.name, c.input);
        results.push({ type: "tool_result", id: c.id, name: c.name, output: out });
        await emit({ type: "result", text: out.slice(0, 600) });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.push({ type: "tool_result", id: c.id, name: c.name, output: msg, isError: true });
        await emit({ type: "error", text: msg });
      }
    }
    messages.push({ role: "user", parts: results });
  }
  throw new Error(`Stopped after ${maxSteps} steps without finishing`);
}
