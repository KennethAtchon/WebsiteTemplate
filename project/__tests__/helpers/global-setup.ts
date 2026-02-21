import type { FullConfig } from "@playwright/test";

/**
 * Global setup runs once before all E2E tests.
 * The dev server is started automatically by playwright.config.ts (webServer).
 * This file handles any additional setup: waiting for readiness, seeding auth state, etc.
 */
async function globalSetup(_config: FullConfig) {
  // Dev server is managed by playwright.config.ts webServer config.
  // Nothing additional needed right now — auth state is handled per-test
  // via auth-helpers.ts storageState approach.
  console.log("[global-setup] E2E environment ready.");
}

export default globalSetup;
