import OpenAI from "openai";
import type { CompletionRequest, CompletionResult, ModelProvider, Part } from "./types.ts";

/**
 * OpenAI and any OpenAI-compatible endpoint (set OPENAI_BASE_URL for
 * Together, Groq, vLLM, Ollama and similar).
 */
export function openaiProvider(apiKey = process.env.OPENAI_API_KEY, baseURL = process.env.OPENAI_BASE_URL || undefined): ModelProvider {
  const client = new OpenAI({ apiKey, baseURL });
  return {
    id: "openai",
    async complete(req: CompletionRequest): Promise<CompletionResult> {
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [{ role: "system", content: req.system }];
      for (const m of req.messages) {
        if (m.role === "assistant") {
          const text = m.parts.filter((p) => p.type === "text").map((p) => (p as { text: string }).text).join("\n");
          const calls = m.parts.filter((p) => p.type === "tool_call") as Extract<Part, { type: "tool_call" }>[];
          messages.push({
            role: "assistant",
            content: text || null,
            ...(calls.length ? { tool_calls: calls.map((c) => ({ id: c.id, type: "function" as const, function: { name: c.name, arguments: JSON.stringify(c.input) } })) } : {}),
          });
        } else {
          for (const p of m.parts) {
            if (p.type === "tool_result") messages.push({ role: "tool", tool_call_id: p.id, content: p.output });
            else if (p.type === "text") messages.push({ role: "user", content: p.text });
          }
        }
      }
      const res = await client.chat.completions.create({
        model: req.model,
        max_tokens: req.maxTokens ?? 8000,
        messages,
        tools: req.tools.map((t) => ({ type: "function" as const, function: { name: t.name, description: t.description, parameters: t.parameters } })),
      });
      const choice = res.choices[0];
      const parts: Part[] = [];
      if (choice.message.content) parts.push({ type: "text", text: choice.message.content });
      for (const c of choice.message.tool_calls ?? []) {
        if (c.type !== "function") continue;
        let input: Record<string, unknown> = {};
        try { input = JSON.parse(c.function.arguments || "{}"); } catch { input = { _raw: c.function.arguments }; }
        parts.push({ type: "tool_call", id: c.id, name: c.function.name, input });
      }
      return {
        parts,
        stop: parts.some((p) => p.type === "tool_call") ? "tool_use" : "end",
        usage: { inputTokens: res.usage?.prompt_tokens, outputTokens: res.usage?.completion_tokens },
      };
    },
  };
}
