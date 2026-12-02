import { anthropicProvider } from "./anthropic.ts";
import { googleProvider } from "./google.ts";
import { openaiProvider } from "./openai.ts";
import type { ModelProvider } from "./types.ts";

export * from "./types.ts";

const factories: Record<string, () => ModelProvider> = {
  anthropic: () => anthropicProvider(),
  openai: () => openaiProvider(),
  google: () => googleProvider(),
};

/** Add a provider at runtime (e.g. a local model server) without touching the agent. */
export function registerProvider(id: string, make: () => ModelProvider) {
  factories[id] = make;
}

/** "anthropic:claude-opus-5-5" -> provider + model id */
export function resolveModel(spec = process.env.DEFAULT_MODEL ?? "anthropic:claude-opus-5-5") {
  const i = spec.indexOf(":");
  if (i < 0) throw new Error(`Model must look like "provider:model-id", got "${spec}"`);
  const providerId = spec.slice(0, i), model = spec.slice(i + 1);
  const make = factories[providerId];
  if (!make) throw new Error(`No provider "${providerId}". Known: ${Object.keys(factories).join(", ")}`);
  return { provider: make(), model, spec };
}

export const availableProviders = () =>
  Object.keys(factories).filter((p) =>
    p === "anthropic" ? !!process.env.ANTHROPIC_API_KEY : p === "openai" ? !!process.env.OPENAI_API_KEY : p === "google" ? !!process.env.GOOGLE_API_KEY : true,
  );
