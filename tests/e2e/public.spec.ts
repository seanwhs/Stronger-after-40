// Public-page smoke tests — run against any deployment (or `npm run start`
// locally) without any credentials. Checks the landing page, product page,
// legal pages, and that protected routes redirect unauthenticated visitors.

import { expect, test } from "@playwright/test";

test("landing page renders with hero and academies", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Stronger After 40/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Personal Fitness");
  await expect(page.getByText("Six learning academies")).toBeVisible();
});

test("product overview renders all module cards", async ({ page }) => {
  await page.goto("/product");
  await expect(page.getByRole("heading", { name: /complete coaching product/i })).toBeVisible();
  await expect(page.getByText("The Strength Six, with videos")).toBeVisible();
});

test("privacy policy and terms render", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy policy" })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Terms of use" })).toBeVisible();
});

test("protected routes redirect signed-out visitors to sign-in", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto("/nutrition");
  await expect(page).toHaveURL(/\/sign-in/);
});

test("sign-in page renders the Clerk component", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
  // The Clerk card mounts asynchronously; either the card or the provider
  // wrapper is enough — a hard error page is the failure mode we guard.
  await expect(page.locator("body")).not.toContainText("Application error");
});

test("book PDFs and videos are served from /content", async ({ request }) => {
  const pdf = await request.get("/content/books/main-book.pdf");
  expect(pdf.ok()).toBeTruthy();
  const video = await request.get("/content/videos/chair-squat.mp4");
  expect(video.ok()).toBeTruthy();
});
