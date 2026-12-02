import { GoogleGenAI, type Content, type FunctionDeclaration } from "@google/genai";
import type { CompletionRequest, CompletionResult, ModelProvider, Part } from "./types.ts";

export function googleProvider(apiKey = process.env.GOOGLE_API_KEY): ModelProvider {
  const ai = new GoogleGenAI({ apiKey });
  return {
    id: "google",
    async complete(req: CompletionRequest): Promise<CompletionResult> {
      const contents: Content[] = req.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: m.parts.map((p) => {
          if (p.type === "text") return { text: p.text };
          if (p.type === "tool_call") return { functionCall: { id: p.id, name: p.name, args: p.input } };
          return { functionResponse: { id: p.id, name: p.name, response: p.isError ? { error: p.output } : { output: p.output } } };
        }),
      }));
      const functionDeclarations: FunctionDeclaration[] = req.tools.map((t) => ({
        name: t.name,
        description: t.description,
        parametersJsonSchema: t.parameters,
      }));
      const res = await ai.models.generateContent({
        model: req.model,
        contents,
        config: { systemInstruction: req.system, maxOutputTokens: req.maxTokens ?? 8000, tools: [{ functionDeclarations }] },
      });
      const parts: Part[] = [];
      let n = 0;
      for (const p of res.candidates?.[0]?.content?.parts ?? []) {
        if (p.text) parts.push({ type: "text", text: p.text });
        if (p.functionCall?.name) {
          parts.push({ type: "tool_call", id: p.functionCall.id ?? `call_${Date.now()}_${n++}`, name: p.functionCall.name, input: (p.functionCall.args ?? {}) as Record<string, unknown> });
        }
      }
      return {
        parts,
        stop: parts.some((p) => p.type === "tool_call") ? "tool_use" : "end",
        usage: { inputTokens: res.usageMetadata?.promptTokenCount, outputTokens: res.usageMetadata?.candidatesTokenCount },
      };
    },
  };
}
