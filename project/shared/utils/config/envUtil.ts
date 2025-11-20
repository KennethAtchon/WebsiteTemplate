/**
 * Centralized Environment Variable Access
 * 
 * Provides type-safe, validated access to all environment variables.
 * All process.env usage should go through this file for consistency and validation.
 */

function getEnvVar(name: string, required = true, defaultValue?: string): string {
  const value = process.env[name];
  if (required && (!value || value.length === 0)) {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Environment variable ${name} is required but not set.`);
  }
  return value || defaultValue || "";
}

function getEnvVarAsBoolean(name: string, defaultValue = false): boolean {
  const value = process.env[name];
  if (!value) return defaultValue;
  return value.toLowerCase() === 'true' || value === '1';
}

function getEnvVarAsNumber(name: string, defaultValue?: number): number | undefined {
  const value = process.env[name];
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

function getEnvVarAsArray(name: string, defaultValue: string[] = []): string[] {
  const value = process.env[name];
  if (!value) return defaultValue;
  return value.split(',').map(item => item.trim()).filter(Boolean);
}

// ============================================================================
// App & Environment
// ============================================================================
export const APP_ENV = getEnvVar("APP_ENV", false) || "development";
export const NODE_ENV = getEnvVar("NODE_ENV", false) || "development";
export const IS_PRODUCTION = NODE_ENV === 'production';
export const IS_DEVELOPMENT = NODE_ENV === 'development';
export const IS_TEST = NODE_ENV === 'test' || APP_ENV === 'test';

// ============================================================================
// Database
// ============================================================================
export const DATABASE_URL = getEnvVar("DATABASE_URL", false);
export const ENABLE_DB_HEALTH_CHECKS = getEnvVarAsBoolean("ENABLE_DB_HEALTH_CHECKS", false);

// ============================================================================
// Redis
// ============================================================================
export const REDIS_URL = getEnvVar("REDIS_URL", false);

// ============================================================================
// Firebase Client (NEXT_PUBLIC_*)
// ============================================================================
export const FIREBASE_API_KEY = getEnvVar("NEXT_PUBLIC_FIREBASE_API_KEY", false);
export const FIREBASE_AUTH_DOMAIN = getEnvVar("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN", false);
export const FIREBASE_PROJECT_ID = getEnvVar("NEXT_PUBLIC_FIREBASE_PROJECT_ID", false);
export const FIREBASE_STORAGE_BUCKET = getEnvVar("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET", false);
export const FIREBASE_MESSAGING_SENDER_ID = getEnvVar("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID", false);
export const FIREBASE_APP_ID = getEnvVar("NEXT_PUBLIC_FIREBASE_APP_ID", false);

// ============================================================================
// Firebase Admin (Server-side only)
// ============================================================================
export const FIREBASE_CLIENT_EMAIL = getEnvVar("FIREBASE_CLIENT_EMAIL", false);
export const FIREBASE_PRIVATE_KEY = getEnvVar("FIREBASE_PRIVATE_KEY", false);

// ============================================================================
// Security
// ============================================================================
export const CSRF_SECRET = getEnvVar("CSRF_SECRET", true);
export const ENCRYPTION_KEY = getEnvVar("ENCRYPTION_KEY", false);
export const ADMIN_SPECIAL_CODE_HASH = getEnvVar("ADMIN_SPECIAL_CODE_HASH", false);

// ============================================================================
// Stripe
// ============================================================================
export const STRIPE_WEBHOOK_SECRET = getEnvVar("STRIPE_WEBHOOK_SECRET", false);

// ============================================================================
// Email (Resend)
// ============================================================================
export const RESEND_API_KEY = getEnvVar("RESEND_API_KEY", false);
export const RESEND_FROM_EMAIL = getEnvVar("RESEND_FROM_EMAIL", false, "[FROM_EMAIL]");
export const RESEND_REPLY_TO_EMAIL = getEnvVar("RESEND_REPLY_TO_EMAIL", false, "[REPLY_TO_EMAIL]");

// ============================================================================
// Storage (Cloudflare R2)
// ============================================================================
export const R2_ACCOUNT_ID = getEnvVar("R2_ACCOUNT_ID", false);
export const R2_ACCESS_KEY_ID = getEnvVar("R2_ACCESS_KEY_ID", false);
export const R2_SECRET_ACCESS_KEY = getEnvVar("R2_SECRET_ACCESS_KEY", false);
export const R2_BUCKET_NAME = getEnvVar("R2_BUCKET_NAME", false);
export const R2_PUBLIC_URL = getEnvVar("R2_PUBLIC_URL", false);

// ============================================================================
// CORS
// ============================================================================
export const CORS_ALLOWED_ORIGINS = getEnvVarAsArray("CORS_ALLOWED_ORIGINS", [
  'https://calcpro.com',
  'https://www.calcpro.com',
  'https://calcpro-production.up.railway.app'
]);

// ============================================================================
// Debug & Logging
// ============================================================================
export const DEBUG_ENABLED = getEnvVarAsBoolean("NEXT_PUBLIC_DEBUG", false);
export const LOG_LEVEL = getEnvVar("NEXT_PUBLIC_LOG_LEVEL", false, "debug") as "debug" | "info" | "warn" | "error";

// ============================================================================
// SEO & Metadata
// ============================================================================
export const BASE_URL = getEnvVar("NEXT_PUBLIC_BASE_URL", false, "[BASE_URL]");
export const BUSINESS_NAME = getEnvVar("NEXT_PUBLIC_BUSINESS_NAME", false, "CalcPro");
export const BUSINESS_DESCRIPTION = getEnvVar("NEXT_PUBLIC_BUSINESS_DESCRIPTION", false, "Professional calculator suite with subscription-based access");
export const BUSINESS_EMAIL = getEnvVar("NEXT_PUBLIC_BUSINESS_EMAIL", false, "support@calcpro.com");

// ============================================================================
// Package Info
// ============================================================================
export const PACKAGE_VERSION = getEnvVar("npm_package_version", false, "unknown");

// ============================================================================
// Testing & CI
// ============================================================================
export const IS_CI = getEnvVarAsBoolean("CI", false);
export const E2E_BASE_URL = getEnvVar("E2E_BASE_URL", false, "http://localhost:3000");

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get allowed CORS origins based on environment
 */
export function getAllowedCorsOrigins(): string[] {
  if (IS_DEVELOPMENT || APP_ENV === 'development') {
    return [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://127.0.0.1:3000',
      'http://127.0.0.1:3001'
    ];
  }
  return CORS_ALLOWED_ORIGINS;
}

/**
 * Check if secure cookies should be used (production only)
 */
export function shouldUseSecureCookies(): boolean {
  return IS_PRODUCTION;
}
