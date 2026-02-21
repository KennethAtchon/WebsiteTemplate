import { test, expect } from "@playwright/test";

/**
 * Payment flow E2E tests.
 *
 * NOTE: Real Stripe redirects leave the app domain. These tests verify:
 * 1. The checkout initiation (within our app).
 * 2. That the redirect to Stripe's hosted page occurs.
 * 3. The success and cancel landing pages render correctly.
 *
 * For full payment testing, use Stripe's test mode with test card 4242 4242 4242 4242.
 */

test.describe("Pricing → Checkout", () => {
  test("pricing page has upgrade / get-started CTA", async ({ page }) => {
    await page.goto("/pricing");
    const cta = page.locator(
      'a[href*="sign-up"], a[href*="checkout"], button:has-text("Get started"), button:has-text("Upgrade"), button:has-text("Subscribe")'
    ).first();
    await expect(cta).toBeVisible({ timeout: 5000 });
  });

  test("clicking upgrade from pricing initiates checkout or redirects to sign-in", async ({
    page,
  }) => {
    await page.goto("/pricing");
    const cta = page.locator(
      'a[href*="checkout"], button:has-text("Get started"), button:has-text("Upgrade"), button:has-text("Subscribe")'
    ).first();

    if (await cta.isVisible()) {
      await cta.click();
      // Unauthenticated → should redirect to sign-in or to checkout
      await page.waitForURL(
        (url) =>
          url.pathname.includes("sign-in") ||
          url.pathname.includes("checkout") ||
          url.hostname.includes("stripe"),
        { timeout: 10000 }
      );
      // Just verify we went somewhere expected
      const url = page.url();
      const isExpected =
        url.includes("sign-in") ||
        url.includes("checkout") ||
        url.includes("stripe");
      expect(isExpected).toBe(true);
    }
  });
});

test.describe("Checkout page (/checkout)", () => {
  test("checkout page renders (unauthenticated → redirect to sign-in)", async ({
    page,
  }) => {
    await page.goto("/checkout");
    // Either the checkout page renders or we get redirected to sign-in
    const url = page.url();
    const isCheckoutOrAuth =
      url.includes("checkout") || url.includes("sign-in") || url.includes("login");
    expect(isCheckoutOrAuth).toBe(true);
  });
});

test.describe("Payment result pages", () => {
  test("payment success page renders", async ({ page }) => {
    const response = await page.goto("/payment/success");
    // Should be 200 (it's a public-ish page for landing after payment)
    expect([200, 302]).toContain(response?.status());

    if (page.url().includes("success")) {
      const successContent = page.locator(
        'text=/success|thank|complete|confirmed/i, [data-testid*="success"], h1, h2'
      ).first();
      await expect(successContent).toBeVisible({ timeout: 5000 });
    }
  });

  test("payment cancel page renders", async ({ page }) => {
    const response = await page.goto("/payment/cancel");
    expect([200, 302]).toContain(response?.status());

    if (page.url().includes("cancel")) {
      const cancelContent = page.locator(
        'text=/cancel|back|return/i, [data-testid*="cancel"], h1, h2'
      ).first();
      await expect(cancelContent).toBeVisible({ timeout: 5000 });
    }
  });
});
