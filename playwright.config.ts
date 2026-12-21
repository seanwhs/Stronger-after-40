import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E specs.
 *
 * `npm run test:e2e` starts a production server on a local port and runs the
 * specs in tests/e2e. The auth-dependent spec (register → onboarding → data
 * isolation across two accounts) is skipped unless real Clerk credentials are
 * present — Clerk's free tier gives you those during deployment (README step 4).
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    launchOptions: {
      // Sandboxes that route traffic through a system proxy (or a Chromium
      // build with odd proxy defaults) break localhost navigation; this keeps
      // the E2E traffic strictly local.
      args: ["--no-proxy-server"],
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run start",
        url: "http://127.0.0.1:3000",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
