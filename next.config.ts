import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The classic dynamic model: pages call auth()/DB per request and declare
  // `export const dynamic = "force-dynamic"` where needed. Next 16's newer
  // cacheComponents mode is deliberately not used here.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
