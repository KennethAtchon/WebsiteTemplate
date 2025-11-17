// Centralized environment variable access for type safety and validation

function getEnvVar(name: string, required = true): string {
  const value = process.env[name];
  if (required && (!value || value.length === 0)) {
    throw new Error(`Environment variable ${name} is required but not set.`);
  }
  return value || "";
}

export const APP_ENV = getEnvVar("APP_ENV", false) || "development";
// Removed NextAuth variables - now using Clerk

export const ADMIN_SPECIAL_CODE_HASH = getEnvVar("ADMIN_SPECIAL_CODE_HASH", false);

// Cloudflare R2 Configuration
export const R2_ACCOUNT_ID = getEnvVar("R2_ACCOUNT_ID", false);
export const R2_ACCESS_KEY_ID = getEnvVar("R2_ACCESS_KEY_ID", false);
export const R2_SECRET_ACCESS_KEY = getEnvVar("R2_SECRET_ACCESS_KEY", false);
export const R2_BUCKET_NAME = getEnvVar("R2_BUCKET_NAME", false);
export const R2_PUBLIC_URL = getEnvVar("R2_PUBLIC_URL", false);

