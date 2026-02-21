import { test, expect } from "@playwright/test";

test.describe("Homepage", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("loads with a 200 status", async ({ page }) => {
    const response = await page.goto("/");
    expect(response?.status()).toBe(200);
  });

  test("has a visible heading", async ({ page }) => {
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("page title is set", async ({ page }) => {
    await expect(page).toHaveTitle(/.+/);
  });

  test("has a CTA link pointing to sign-up or pricing", async ({ page }) => {
    // Look for any link/button that navigates towards conversion
    const ctaLink = page
      .locator('a[href*="sign-up"], a[href*="pricing"], a[href*="get-started"]')
      .first();
    await expect(ctaLink).toBeVisible();
  });

  test("navigation bar is visible", async ({ page }) => {
    await expect(page.locator("nav").first()).toBeVisible();
  });

  test("sign-in link is present in nav", async ({ page }) => {
    const signInLink = page.locator('a[href*="sign-in"]').first();
    await expect(signInLink).toBeVisible();
  });

  test("clicking sign-in navigates to sign-in page", async ({ page }) => {
    await page.locator('a[href*="sign-in"]').first().click();
    await expect(page).toHaveURL(/sign-in/);
  });
});
