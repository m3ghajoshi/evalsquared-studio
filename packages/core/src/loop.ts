import { resolveModel, type Message, type Part, type ToolSpec } from "./models/index.ts";

export type AgentEvent = { type: "text" | "tool" | "result" | "error" | "info"; text: string };

/** A tool the model can call: its schema plus the code that runs it. */
export type ToolDef = { spec: ToolSpec; run(input: Record<string, unknown>): Promise<string> };

/**
 * The one agent loop every feature uses (skill runs, chat, evals). Model-agnostic:
 * the provider adapter translates the neutral messages for its API.
 * Returns only the messages added during this call.
 */
export async function agentLoop(opts: {
  modelSpec: string;
  system: string;
  messages: Message[];
  tools: ToolDef[];
  maxSteps?: number;
  maxTokens?: number;
  onEvent?: (e: AgentEvent) => void | Promise<void>;
}): Promise<{ added: Message[]; lastText: string; steps: number }> {
  const { provider, model } = resolveModel(opts.modelSpec);
  const emit = async (e: AgentEvent) => { await opts.onEvent?.(e); };
  const byName = new Map(opts.tools.map((t) => [t.spec.name, t]));
  const convo = [...opts.messages];
  const added: Message[] = [];
  let lastText = "";
  const maxSteps = opts.maxSteps ?? 40;
  for (let step = 1; step <= maxSteps; step++) {
    const res = await provider.complete({ model, system: opts.system, messages: convo, tools: opts.tools.map((t) => t.spec), maxTokens: opts.maxTokens });
    const reply: Message = { role: "assistant", parts: res.parts };
    convo.push(reply); added.push(reply);
    for (const p of res.parts) if (p.type === "text" && p.text.trim()) { lastText = p.text; await emit({ type: "text", text: p.text }); }
    const calls = res.parts.filter((p): p is Extract<Part, { type: "tool_call" }> => p.type === "tool_call");
    if (res.stop === "end" || !calls.length) return { added, lastText, steps: step };
    const results: Part[] = [];
    for (const c of calls) {
      await emit({ type: "tool", text: `${c.name} ${JSON.stringify(c.input).slice(0, 300)}` });
      const tool = byName.get(c.name);
      try {
        if (!tool) throw new Error(`Unknown tool ${c.name}`);
        const out = await tool.run(c.input ?? {});
        results.push({ type: "tool_result", id: c.id, name: c.name, output: out });
        await emit({ type: "result", text: out.slice(0, 600) });
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.push({ type: "tool_result", id: c.id, name: c.name, output: msg, isError: true });
        await emit({ type: "error", text: msg });
      }
    }
    const back: Message = { role: "user", parts: results };
    convo.push(back); added.push(back);
  }
  throw new Error(`Stopped after ${maxSteps} steps without finishing`);
}
