import { test, expect } from "@playwright/test";

test.describe("Contact Form (/contact)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/contact");
  });

  test("contact page loads", async ({ page }) => {
    const response = await page.goto("/contact");
    expect(response?.status()).toBe(200);
  });

  test("form fields are visible", async ({ page }) => {
    // Name, email, and message fields must be present
    const nameField = page.locator(
      'input[name="name"], [data-testid="name-input"], input[placeholder*="name" i]'
    ).first();
    const emailField = page.locator(
      'input[type="email"], input[name="email"], [data-testid="email-input"]'
    ).first();
    const messageField = page.locator(
      'textarea, [data-testid="message-input"]'
    ).first();

    await expect(nameField).toBeVisible();
    await expect(emailField).toBeVisible();
    await expect(messageField).toBeVisible();
  });

  test("submit button is visible", async ({ page }) => {
    const submitBtn = page.locator(
      'button[type="submit"], [data-testid="submit-button"], button:has-text("Send")'
    ).first();
    await expect(submitBtn).toBeVisible();
  });

  test("shows validation errors when submitted empty", async ({ page }) => {
    const submitBtn = page.locator(
      'button[type="submit"], [data-testid="submit-button"], button:has-text("Send")'
    ).first();
    await submitBtn.click();

    // At least one error message should appear
    const errorMessage = page.locator(
      '[data-testid*="error"], [class*="error"], [role="alert"], text=/required|invalid/i'
    ).first();
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });

  test("shows error for invalid email format", async ({ page }) => {
    const nameField = page.locator(
      'input[name="name"], [data-testid="name-input"], input[placeholder*="name" i]'
    ).first();
    const emailField = page.locator(
      'input[type="email"], input[name="email"], [data-testid="email-input"]'
    ).first();

    await nameField.fill("Test User");
    await emailField.fill("not-a-valid-email");

    const submitBtn = page.locator(
      'button[type="submit"], [data-testid="submit-button"], button:has-text("Send")'
    ).first();
    await submitBtn.click();

    const errorMessage = page.locator(
      '[data-testid*="error"], [class*="error"], [role="alert"], text=/email|invalid/i'
    ).first();
    await expect(errorMessage).toBeVisible({ timeout: 5000 });
  });

  test("valid submission shows success message", async ({ page }) => {
    const nameField = page.locator(
      'input[name="name"], [data-testid="name-input"], input[placeholder*="name" i]'
    ).first();
    const emailField = page.locator(
      'input[type="email"], input[name="email"], [data-testid="email-input"]'
    ).first();
    const messageField = page.locator(
      'textarea, [data-testid="message-input"]'
    ).first();
    const subjectField = page.locator(
      'input[name="subject"], [data-testid="subject-input"]'
    ).first();

    await nameField.fill("E2E Test User");
    await emailField.fill("e2e@test.example.com");
    if (await subjectField.isVisible().catch(() => false)) {
      await subjectField.fill("E2E Test Subject");
    }
    await messageField.fill(
      "This is an automated E2E test message. Please ignore."
    );

    const submitBtn = page.locator(
      'button[type="submit"], [data-testid="submit-button"], button:has-text("Send")'
    ).first();
    await submitBtn.click();

    // Success state: either a success message or the form disappears
    const successMessage = page.locator(
      '[data-testid*="success"], [class*="success"], [role="alert"], text=/sent|success|thank/i'
    ).first();
    await expect(successMessage).toBeVisible({ timeout: 10000 });
  });
});
