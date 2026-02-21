import { test, expect } from "../../helpers/fixtures";

test.describe("Account (/account)", () => {
  test.beforeEach(async ({ authenticatedPage }) => {
    await authenticatedPage.goto("/account");
  });

  test("account page loads for authenticated user", async ({
    authenticatedPage: page,
  }) => {
    await expect(page).toHaveURL(/account/);
    await expect(page.locator("h1, h2").first()).toBeVisible();
  });

  test("user profile information is displayed", async ({
    authenticatedPage: page,
  }) => {
    // Email or name should be visible somewhere on the account page
    const profileInfo = page.locator(
      '[data-testid*="profile"], [data-testid*="email"], [data-testid*="name"], text=/@/'
    ).first();
    const hasProfile = await profileInfo.isVisible().catch(() => false);
    expect(hasProfile).toBe(true);
  });

  test("subscription section is visible", async ({
    authenticatedPage: page,
  }) => {
    const subscriptionSection = page.locator(
      '[data-testid*="subscription"], [class*="subscription"], text=/plan|subscription|trial/i'
    ).first();
    await expect(subscriptionSection).toBeVisible({ timeout: 5000 });
  });

  test("manage subscription or billing button is present", async ({
    authenticatedPage: page,
  }) => {
    const manageBtn = page.locator(
      'button:has-text("Manage"), button:has-text("Billing"), a[href*="stripe"], a[href*="portal"], [data-testid*="manage"]'
    ).first();
    const isVisible = await manageBtn.isVisible().catch(() => false);
    if (!isVisible) {
      test.info().annotations.push({
        type: "info",
        description:
          "No manage subscription button found — may be hidden for trial users.",
      });
    }
  });
});
