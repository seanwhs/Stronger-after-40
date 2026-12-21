// CLI seed script — see src/lib/db/seed-all.ts for the logic.
// Usage: npm run db:seed   (DATABASE_URL must point at your Neon database)

import "dotenv/config";
import { seedNeonFromEnv } from "../src/lib/db/seed-all";

seedNeonFromEnv().catch((error) => {
  console.error("seed failed:", error);
  process.exit(1);
});
