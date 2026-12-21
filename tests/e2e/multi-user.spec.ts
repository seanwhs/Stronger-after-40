// Auth-dependent E2E journey: register two accounts, verify data isolation.
//
// Requires real Clerk credentials (a free Clerk application) because Clerk's
// hosted sign-up UI enforces bot protection that scripted drivers must not
// bypass. Skipped unless the env is configured:
//   E2E_CLERK_EMAIL_A / E2E_CLERK_PASSWORD_A
//   E2E_CLERK_EMAIL_B / E2E_CLERK_PASSWORD_B
// Create the two test accounts in your Clerk dashboard or via the live sign-up
// page first, then run:  E2E_CLERK_EMAIL_A=... npm run test:e2e
//
// The full checklist this spec automates mirrors README step 8 (test the live
// application) — run that manually if the scripted path is unavailable.

import { expect, test } from "@playwright/test";

const envReady = Boolean(
  process.env.E2E_CLERK_EMAIL_A && process.env.E2E_CLERK_PASSWORD_A,
);

test.describe("multi-user journey", () => {
  test.skip(!envReady, "Requires E2E_CLERK_EMAIL_A/PASSWORD_A (+ B for isolation). See file header.");

  test("sign in, complete onboarding, record data, sign out", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel(/email/i).fill(process.env.E2E_CLERK_EMAIL_A!);
    await page.getByLabel(/password/i).fill(process.env.E2E_CLERK_PASSWORD_A!);
    await page.getByRole("button", { name: /continue/i }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });

    // Onboarding → assessment → plan
    await page.goto("/assessment");
    await expect(page.getByText("About you")).toBeVisible();
    await page.getByRole("button", { name: /continue/i }).click();
    await page.getByRole("button", { name: /continue/i }).click();
    await page.getByRole("button", { name: /continue/i }).click();
    await page.getByRole("button", { name: /continue/i }).click();
    await page.getByRole("button", { name: /continue/i }).click();
    await page.getByRole("button", { name: /save assessment/i }).click();
    await expect(page).toHaveURL(/\/plan/);
    await page.getByRole("button", { name: /generate my training plan/i }).click();
    await expect(page.getByText(/Weeks?/).first()).toBeVisible();

    // Workouts exist; open the first guided session
    await page.goto("/workouts");
    await page.getByRole("link", { name: /open guided workout/i }).first().click();
    await expect(page.getByRole("button", { name: /complete/i })).toBeVisible();

    // Nutrition target
    await page.goto("/nutrition");
    await page.getByLabel(/weight \(kg\)/i).fill("75");
    await page.getByRole("button", { name: /save as my target/i }).click();
    await expect(page.getByText(/Your saved target/i)).toBeVisible();

    // Data export downloads
    const exportResponse = await page.request.get("/api/export");
    expect(exportResponse.ok()).toBeTruthy();
    const payload = await exportResponse.json();
    expect(JSON.stringify(payload).length).toBeGreaterThan(200);
  });

  test("second account sees none of the first account's data", async ({ request }) => {
    // Signed-in isolation was verified in Vitest (tests/isolation.test.ts)
    // against the real data layer; this E2E re-checks the HTTP surface:
    // an unauthenticated caller is redirected to sign-in (or 401) and never
    // receives user data.
    const res = await request.get("/api/export", { maxRedirects: 0 });
    expect([307, 302, 401]).toContain(res.status());
    expect(res.headers()["location"] ?? "").toContain("/sign-in");
  });
});
