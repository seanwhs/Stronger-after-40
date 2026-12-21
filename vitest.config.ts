import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    exclude: ["tests/e2e/**"],
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
  resolve: {
    alias: [
      // Order matters: the test double must win over the generic "@" mapping.
      // Data-access tests swap the Neon client for an in-memory Postgres
      // (PGlite) via this module — production code is untouched.
      { find: /^@\/lib\/db$/, replacement: path.resolve(__dirname, "./tests/helpers/test-db.ts") },
      { find: "@", replacement: path.resolve(__dirname, "./src") },
    ],
  },
});
