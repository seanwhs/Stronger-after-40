// Test double for "@/lib/db": an in-memory Postgres (PGlite) with the real
// schema applied through the real migrations. Everything else — schema,
// data-access functions, ownership filters — is exercised verbatim.

import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import path from "node:path";
import * as schema from "../../src/lib/db/schema";

let applied: Promise<void> | null = null;

const client = new PGlite();
const db = drizzle(client, { schema, casing: "snake_case" });

/** Synchronous, like the production client — migrations start on first call. */
export function getDb() {
  if (!applied) {
    applied = migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
  }
  return db;
}

/** Await schema migrations (call in beforeAll before touching the data). */
export function whenReady() {
  getDb();
  return applied!;
}

export { schema };
