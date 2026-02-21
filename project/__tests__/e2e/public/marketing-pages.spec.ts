import { test, expect } from "@playwright/test";

/**
 * Smoke tests for all public marketing pages.
 * Verifies each page loads (200), has a visible heading, and sets a title.
 */

const PUBLIC_PAGES = [
  { path: "/about", label: "About" },
  { path: "/features", label: "Features" },
  { path: "/pricing", label: "Pricing" },
  { path: "/faq", label: "FAQ" },
  { path: "/privacy", label: "Privacy" },
  { path: "/terms", label: "Terms" },
  { path: "/support", label: "Support" },
  { path: "/api-documentation", label: "API Documentation" },
] as const;

for (const { path, label } of PUBLIC_PAGES) {
  test.describe(`${label} page (${path})`, () => {
    test("loads with 200 status", async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
    });

    test("has a visible heading", async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("h1, h2").first()).toBeVisible();
    });

    test("page title is set", async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(/.+/);
    });
  });
}

test.describe("Pricing page specifics", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/pricing");
  });

  test("shows pricing plans", async ({ page }) => {
    // At least one pricing card or plan section should be visible
    const planElements = page.locator(
      '[data-testid*="plan"], [data-testid*="pricing"], .pricing-card, [class*="pricing"]'
    );
    // Fall back: look for any section containing a price indicator
    const priceText = page.locator("text=/\\$|free|month/i").first();
    const hasPlans =
      (await planElements.count()) > 0 ||
      (await priceText.isVisible().catch(() => false));
    expect(hasPlans).toBe(true);
  });

  test("has a sign-up or get-started CTA", async ({ page }) => {
    const cta = page
      .locator(
        'a[href*="sign-up"], button:has-text("Get started"), button:has-text("Sign up"), a[href*="checkout"]'
      )
      .first();
    await expect(cta).toBeVisible();
  });
});

test.describe("FAQ page specifics", () => {
  test("FAQ items are present", async ({ page }) => {
    await page.goto("/faq");
    // Accordion items or question elements
    const faqItems = page.locator(
      '[data-testid*="faq"], details, [class*="accordion"], [class*="faq"]'
    );
    const questionText = page.locator("text=/\\?/").first();
    const hasItems =
      (await faqItems.count()) > 0 ||
      (await questionText.isVisible().catch(() => false));
    expect(hasItems).toBe(true);
  });
});
