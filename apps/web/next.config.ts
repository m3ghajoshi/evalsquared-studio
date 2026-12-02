import type { NextConfig } from "next";

const config: NextConfig = {
  // The core package ships TypeScript source.
  transpilePackages: ["@studio/core"],
  serverExternalPackages: ["postgres"],
};

export default config;
