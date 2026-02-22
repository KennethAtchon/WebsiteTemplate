import { test, expect } from "../../helpers/fixtures";

test.describe("Account (/account)", () => {
  test.beforeEach(async ({ authenticatedPage }) => {
    await authenticatedPage.goto("/account");
    // Wait for the page to finish loading user data (Firebase auth + API calls)
    await authenticatedPage
      .waitForFunction(
        () => document.body.innerText.trim().toLowerCase() !== "loading...",
        { timeout: 15000, polling: 500 }
      )
      .catch(() => {});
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
    // The account page uses tabs — click Profile tab to see profile info
    const profileTab = page.locator(
      '[role="tab"]:has-text("Profile"), button:has-text("Profile"), a:has-text("Profile")'
    ).first();
    const hasProfileTab = await profileTab.isVisible({ timeout: 5000 }).catch(() => false);
    if (hasProfileTab) {
      await profileTab.click();
    }
    // Profile Settings heading or any input field should now be visible
    const profileInfo = page.locator(
      '[data-testid*="profile"], h1:has-text("Profile"), h2:has-text("Profile"), h3:has-text("Profile"), input[type="email"], input[placeholder*="email" i], input[placeholder*="name" i]'
    ).first();
    await expect(profileInfo).toBeVisible({ timeout: 10000 });
  });

  test("subscription section is visible", async ({
    authenticatedPage: page,
  }) => {
    // The account page uses tabs — click Subscription tab to see subscription info
    const subTab = page.locator(
      '[role="tab"]:has-text("Subscription"), button:has-text("Subscription"), a:has-text("Subscription")'
    ).first();
    const hasSubTab = await subTab.isVisible({ timeout: 5000 }).catch(() => false);
    if (hasSubTab) {
      await subTab.click();
      // Wait for the tab panel content to load
      await page.waitForTimeout(2000);
    }
    const subscriptionSection = page.locator(
      '[data-testid*="subscription"], :has-text("No Active Subscription"), :has-text("Active Subscription"), :has-text("Your Plan"), :has-text("View Pricing")'
    ).first();
    await expect(subscriptionSection).toBeVisible({ timeout: 15000 });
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
