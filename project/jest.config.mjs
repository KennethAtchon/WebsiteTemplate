import nextJest from "next/jest.js";

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: "./",
});

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  testEnvironment: "jsdom",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^@shared/(.*)$": "<rootDir>/shared/$1",
    "^@infrastructure/(.*)$": "<rootDir>/infrastructure/$1",
    "^@app/(.*)$": "<rootDir>/app/$1",
    "^@features/(.*)$": "<rootDir>/features/$1",
    "^@helper/(.*)$": "<rootDir>/helper/$1",
  },
  testMatch: [
    "**/__tests__/unit/**/*.{test,spec}.{js,ts,tsx}",
    "**/__tests__/integration/**/*.{test,spec}.{js,ts,tsx}",
    "**/__tests__/setup-verification.{test,spec}.{js,ts,tsx}",
  ],
  collectCoverageFrom: [
    "app/**/*.{ts,tsx}",
    "shared/**/*.{ts,tsx}",
    "infrastructure/**/*.{ts,tsx}",
    "features/**/*.{ts,tsx}",
    "!**/*.d.ts",
    "!**/node_modules/**",
    "!**/__tests__/**",
    "!**/coverage/**",
    "!**/.next/**",
    "!**/dist/**",
    "!**/build/**",
    "!**/shared/components/ui/**",
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 85,
      lines: 80,
      statements: 80,
    },
  },
  testTimeout: 10000,
  moduleDirectories: ["node_modules", "<rootDir>"],
  transformIgnorePatterns: [
    // Transform ES modules in jose and jwks-rsa (used by firebase-admin)
    // Pattern works with both npm/yarn and pnpm structures
    "node_modules/(?!(jose|jwks-rsa))",
  ],
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
export default createJestConfig(customJestConfig);
