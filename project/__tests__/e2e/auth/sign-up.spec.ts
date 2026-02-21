import { test, expect } from "@playwright/test";

test.describe("Sign Up (/sign-up)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/sign-up");
  });

  test("sign-up page loads", async ({ page }) => {
    const response = await page.goto("/sign-up");
    expect(response?.status()).toBe(200);
  });

  test("required form fields are visible", async ({ page }) => {
    const emailField = page.locator(
      'input[type="email"], input[name="email"], [data-testid="email-input"]'
    ).first();
    const passwordField = page.locator(
      'input[type="password"], [data-testid="password-input"]'
    ).first();

    await expect(emailField).toBeVisible();
    await expect(passwordField).toBeVisible();
  });

  test("sign-up submit button is visible", async ({ page }) => {
    const submitBtn = page.locator(
      'button[type="submit"], [data-testid="sign-up-button"], button:has-text("Sign up"), button:has-text("Create account"), button:has-text("Register")'
    ).first();
    await expect(submitBtn).toBeVisible();
  });

  test("has a link back to sign-in", async ({ page }) => {
    const signInLink = page.locator('a[href*="sign-in"]').first();
    await expect(signInLink).toBeVisible();
  });

  test("shows validation error when submitted empty", async ({ page }) => {
    const submitBtn = page.locator(
      'button[type="submit"], [data-testid="sign-up-button"], button:has-text("Sign up"), button:has-text("Create account")'
    ).first();
    await submitBtn.click();

    const errorMessage = page.locator(
      '[data-testid*="error"], [class*="error"], [role="alert"], text=/required|invalid/i'
    ).first();
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });

  test("shows error for weak or short password", async ({ page }) => {
    await page.fill(
      'input[type="email"], input[name="email"]',
      "test@example.com"
    );
    const passwordFields = page.locator('input[type="password"]');
    await passwordFields.first().fill("123");
    if ((await passwordFields.count()) > 1) {
      await passwordFields.nth(1).fill("123");
    }

    const submitBtn = page.locator(
      'button[type="submit"], button:has-text("Sign up"), button:has-text("Create account")'
    ).first();
    await submitBtn.click();

    const errorMessage = page.locator(
      '[data-testid*="error"], [class*="error"], [role="alert"], text=/password|weak|short/i'
    ).first();
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });

  test("shows error for mismatched passwords (if confirm field exists)", async ({
    page,
  }) => {
    const passwordFields = page.locator('input[type="password"]');
    if ((await passwordFields.count()) < 2) {
      test.skip(true, "No confirm-password field on this form.");
      return;
    }

    await page.fill('input[type="email"], input[name="email"]', "test@e.com");
    await passwordFields.first().fill("SecurePass123!");
    await passwordFields.nth(1).fill("DifferentPass456!");

    const submitBtn = page.locator(
      'button[type="submit"], button:has-text("Sign up")'
    ).first();
    await submitBtn.click();

    const errorMessage = page.locator(
      'text=/match|password/i, [data-testid*="error"]'
    ).first();
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });
});
