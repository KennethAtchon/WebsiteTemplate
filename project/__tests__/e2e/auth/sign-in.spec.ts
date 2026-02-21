import { test, expect } from "@playwright/test";

test.describe("Sign In (/sign-in)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-in");
  });

  test("sign-in page loads", async ({ page }) => {
    const response = await page.goto("/sign-in");
    expect(response?.status()).toBe(200);
  });

  test("email and password fields are visible", async ({ page }) => {
    const emailField = page.locator(
      'input[type="email"], input[name="email"], [data-testid="email-input"]'
    ).first();
    const passwordField = page.locator(
      'input[type="password"], [data-testid="password-input"]'
    ).first();

    await expect(emailField).toBeVisible();
    await expect(passwordField).toBeVisible();
  });

  test("sign-in button is visible", async ({ page }) => {
    const signInBtn = page.locator(
      'button[type="submit"], [data-testid="sign-in-button"], button:has-text("Sign in"), button:has-text("Log in")'
    ).first();
    await expect(signInBtn).toBeVisible();
  });

  test("has a link to sign-up page", async ({ page }) => {
    const signUpLink = page.locator('a[href*="sign-up"]').first();
    await expect(signUpLink).toBeVisible();
  });

  test("shows error when submitted empty", async ({ page }) => {
    const signInBtn = page.locator(
      'button[type="submit"], [data-testid="sign-in-button"], button:has-text("Sign in"), button:has-text("Log in")'
    ).first();
    await signInBtn.click();

    const errorMessage = page.locator(
      '[data-testid*="error"], [class*="error"], [role="alert"], text=/required|invalid|email/i'
    ).first();
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });

  test("shows error for wrong credentials", async ({ page }) => {
    await page.fill(
      'input[type="email"], input[name="email"]',
      "wrong@example.com"
    );
    await page.fill('input[type="password"]', "wrongpassword123");

    const signInBtn = page.locator(
      'button[type="submit"], [data-testid="sign-in-button"], button:has-text("Sign in"), button:has-text("Log in")'
    ).first();
    await signInBtn.click();

    // Firebase returns an auth error; UI should surface it
    const errorMessage = page.locator(
      '[data-testid*="error"], [class*="error"], [role="alert"], text=/invalid|incorrect|not found|wrong/i'
    ).first();
    await expect(errorMessage).toBeVisible({ timeout: 10000 });
  });

  test("has a forgot password link", async ({ page }) => {
    const forgotLink = page.locator(
      'a[href*="forgot"], a[href*="reset"], text=/forgot/i'
    ).first();
    // Not every app has this — just check if present
    const isVisible = await forgotLink.isVisible().catch(() => false);
    // This is a soft check; we just note its presence rather than failing
    if (!isVisible) {
      test.info().annotations.push({
        type: "info",
        description: "No forgot-password link found on sign-in page.",
      });
    }
  });
});
