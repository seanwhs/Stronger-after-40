// Neon PostgreSQL client for serverless deployment.
//
// Uses the Neon serverless (HTTP) driver: stateless per-request queries are
// the recommended setup for Vercel functions — no connection pooling to
// manage, no idle connections to exhaust. See DATABASE.md for the pooling
// notes and the direct-connection string used by migrations.

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let cached: ReturnType<typeof createClient> | null = null;

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not set. Copy .env.example to .env.local and add your Neon connection string.",
    );
  }
  return drizzle(neon(connectionString), { schema, casing: "snake_case" });
}

/** Singleton Drizzle client (survives dev-server hot reloads). */
export function getDb() {
  if (!cached) cached = createClient();
  return cached;
}

/**
 * Readiness hook for tests: the test double applies migrations on first use;
 * the production Neon HTTP client is stateless, so this resolves immediately.
 */
export function whenReady(): Promise<void> {
  return Promise.resolve();
}

export type Db = ReturnType<typeof getDb>;
export { schema };
