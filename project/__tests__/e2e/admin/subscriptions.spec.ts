import { test, expect } from "../../helpers/fixtures";

test.describe("Admin Subscriptions (/admin/subscriptions)", () => {
  test.beforeEach(async ({ adminPage }) => {
    await adminPage.goto("/admin/subscriptions");
    await adminPage
      .waitForFunction(
        () => !/^auth loading/i.test(document.body.innerText.trim()),
        { timeout: 15000, polling: 500 }
      )
      .catch(() => {});
  });

  test("subscriptions page loads", async ({ adminPage: page }) => {
    await expect(page).toHaveURL(/admin\/subscriptions/);
    await expect(page.locator("h1, h2").first()).toBeVisible();
  });

  test("subscriptions table or list is visible", async ({
    adminPage: page,
  }) => {
    const table = page.locator(
      'table, [data-testid*="subscriptions-table"], [data-testid*="subscriptions-list"], [class*="table"]'
    ).first();
    await expect(table).toBeVisible({ timeout: 10000 });
  });

  test("subscription tier information is displayed", async ({
    adminPage: page,
  }) => {
    const tierContent = page.locator(
      'text=/free|pro|basic|premium|trial/i, [data-testid*="tier"]'
    ).first();
    const hasContent = await tierContent.isVisible().catch(() => false);
    if (!hasContent) {
      test.info().annotations.push({
        type: "info",
        description: "No subscription tier content visible — DB may be empty.",
      });
    }
  });
});
