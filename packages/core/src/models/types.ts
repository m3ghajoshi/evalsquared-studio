/**
 * One neutral conversation format. Each provider adapter translates to and
 * from it, so the agent loop and the skills never know which model is running.
 */
export type Part =
  | { type: "text"; text: string }
  | { type: "tool_call"; id: string; name: string; input: Record<string, unknown> }
  | { type: "tool_result"; id: string; name: string; output: string; isError?: boolean };

export type Message = { role: "user" | "assistant"; parts: Part[] };

export type ToolSpec = {
  name: string;
  description: string;
  /** JSON Schema for the tool's input object */
  parameters: { type: "object"; properties: Record<string, unknown>; required?: string[] };
};

export type CompletionRequest = {
  model: string; // provider's own model id (no "provider:" prefix)
  system: string;
  messages: Message[];
  tools: ToolSpec[];
  maxTokens?: number;
};

export type CompletionResult = {
  parts: Part[];
  /** "tool_use" when the model wants tool results back; otherwise it is done */
  stop: "tool_use" | "end";
  usage?: { inputTokens?: number; outputTokens?: number };
};

export interface ModelProvider {
  id: string; // "anthropic" | "openai" | "google" ...
  complete(req: CompletionRequest): Promise<CompletionResult>;
}
