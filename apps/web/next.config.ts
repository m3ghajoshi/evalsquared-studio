import type { NextConfig } from "next";
import { resolve } from "node:path";

const config: NextConfig = {
  // The core package ships TypeScript source.
  transpilePackages: ["@studio/core"],
  serverExternalPackages: ["postgres"],
  // Deploys from apps/web, but skills/ lives at the repo root. Ship it with the server code.
  outputFileTracingRoot: resolve(__dirname, "../.."),
  outputFileTracingIncludes: { "/**": ["../../skills/**/*", "../../seed/studio-export.json"] },
};

export default config;
