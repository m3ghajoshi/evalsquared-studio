import Anthropic from "@anthropic-ai/sdk";
import type { CompletionRequest, CompletionResult, ModelProvider, Part } from "./types.ts";

export function anthropicProvider(apiKey = process.env.ANTHROPIC_API_KEY): ModelProvider {
  const client = new Anthropic({ apiKey });
  return {
    id: "anthropic",
    async complete(req: CompletionRequest): Promise<CompletionResult> {
      const messages: Anthropic.MessageParam[] = req.messages.map((m) => ({
        role: m.role,
        content: m.parts.map((p): Anthropic.ContentBlockParam => {
          if (p.type === "text") return { type: "text", text: p.text };
          if (p.type === "tool_call") return { type: "tool_use", id: p.id, name: p.name, input: p.input };
          return { type: "tool_result", tool_use_id: p.id, content: p.output, is_error: p.isError };
        }),
      }));
      const res = await client.messages.create({
        model: req.model,
        max_tokens: req.maxTokens ?? 8000,
        system: req.system,
        messages,
        tools: req.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters })),
      });
      const parts: Part[] = [];
      for (const b of res.content) {
        if (b.type === "text") parts.push({ type: "text", text: b.text });
        else if (b.type === "tool_use") parts.push({ type: "tool_call", id: b.id, name: b.name, input: b.input as Record<string, unknown> });
      }
      return {
        parts,
        stop: res.stop_reason === "tool_use" ? "tool_use" : "end",
        usage: { inputTokens: res.usage.input_tokens, outputTokens: res.usage.output_tokens },
      };
    },
  };
}
