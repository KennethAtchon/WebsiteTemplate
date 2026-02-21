import { type Page, type BrowserContext } from "@playwright/test";
import path from "path";

/**
 * Paths where Playwright storageState (cookies + localStorage) is saved
 * after a successful login. Reused across tests to skip re-logging in.
 */
export const AUTH_STATE_PATHS = {
  user: path.join(
    process.cwd(),
    "test-results",
    "auth",
    "user-storage-state.json"
  ),
  admin: path.join(
    process.cwd(),
    "test-results",
    "auth",
    "admin-storage-state.json"
  ),
} as const;

export interface TestCredentials {
  email: string;
  password: string;
}

/**
 * Test user credentials. Set via environment variables or fall back to defaults.
 * In CI, provide E2E_USER_EMAIL / E2E_USER_PASSWORD / E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD.
 */
export const TEST_USERS = {
  user: {
    email: process.env.E2E_USER_EMAIL ?? "e2e-user@test.example.com",
    password: process.env.E2E_USER_PASSWORD ?? "TestPassword123!",
  },
  admin: {
    email: process.env.E2E_ADMIN_EMAIL ?? "e2e-admin@test.example.com",
    password: process.env.E2E_ADMIN_PASSWORD ?? "TestPassword123!",
  },
} satisfies Record<string, TestCredentials>;

/**
 * Sign in via the UI and save storageState for reuse.
 * Call this once in a setup spec or beforeAll; subsequent tests load from file.
 */
export async function loginAs(
  page: Page,
  credentials: TestCredentials
): Promise<void> {
  await page.goto("/sign-in");
  await page.waitForSelector('[data-testid="sign-in-form"]', { timeout: 15000 });

  await page.fill('[data-testid="email-input"]', credentials.email);
  await page.fill('[data-testid="password-input"]', credentials.password);
  await page.click('[data-testid="sign-in-button"]');

  // Wait for redirect away from sign-in page after successful login
  await page.waitForURL((url) => !url.pathname.includes("/sign-in"), {
    timeout: 15000,
  });
}

/**
 * Save the current browser context's auth state to disk for reuse.
 */
export async function saveAuthState(
  context: BrowserContext,
  role: "user" | "admin"
): Promise<void> {
  const fs = await import("fs");
  const dir = path.dirname(AUTH_STATE_PATHS[role]);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  await context.storageState({ path: AUTH_STATE_PATHS[role] });
}

/**
 * Check whether a saved auth state file exists for the given role.
 */
export function authStateExists(role: "user" | "admin"): boolean {
  const fs = require("fs");
  return fs.existsSync(AUTH_STATE_PATHS[role]);
}
