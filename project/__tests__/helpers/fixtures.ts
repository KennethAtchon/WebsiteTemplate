import { test as base, type Page } from "@playwright/test";
import { AUTH_STATE_PATHS } from "./auth-helpers";

/**
 * Extended Playwright fixtures that provide pre-authenticated pages.
 *
 * Usage:
 *   import { test } from "../helpers/fixtures";
 *   test("my test", async ({ authenticatedPage }) => { ... });
 */

type Fixtures = {
  /** A page already logged in as a regular user (loads storageState from disk). */
  authenticatedPage: Page;
  /** A page already logged in as an admin user (loads storageState from disk). */
  adminPage: Page;
};

export const test = base.extend<Fixtures>({
  authenticatedPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: AUTH_STATE_PATHS.user,
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },

  adminPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: AUTH_STATE_PATHS.admin,
    });
    const page = await context.newPage();
    await use(page);
    await context.close();
  },
});

export { expect } from "@playwright/test";
