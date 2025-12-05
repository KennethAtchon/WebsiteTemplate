import nextJest from "next/jest.js";

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files
  dir: "./",
});

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  testEnvironment: "jsdom",
  testMatch: [
    "<rootDir>/__tests__/unit/**/*.test.{js,ts,tsx}",
    "<rootDir>/__tests__/integration/**/*.test.{js,ts,tsx}",
    "<rootDir>/__tests__/setup-verification.test.{js,ts,tsx}",
  ],
  testPathIgnorePatterns: [
    "<rootDir>/__tests__/e2e/",
    "<rootDir>/node_modules/",
    "<rootDir>/shared/components/ui/",
  ],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^@shared/(.*)$": "<rootDir>/shared/$1",
    "^@infrastructure/(.*)$": "<rootDir>/infrastructure/$1",
    "^@app/(.*)$": "<rootDir>/app/$1",
    "^@features/(.*)$": "<rootDir>/features/$1",
    "^@helper/(.*)$": "<rootDir>/helper/$1",
    "\\.(css|less|scss|sass)$": "identity-obj-proxy",
    "\\.(jpg|jpeg|png|gif|eot|otf|webp|svg|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga)$":
      "<rootDir>/__tests__/helpers/file-mock.js",
  },
  collectCoverageFrom: [
    "app/**/*.{ts,tsx}",
    "shared/**/*.{ts,tsx}",
    "infrastructure/**/*.{ts,tsx}",
    "features/**/*.{ts,tsx}",
    "helper/**/*.{ts,tsx}",
    "!**/*.d.ts",
    "!**/node_modules/**",
    "!**/__tests__/**",
    "!**/coverage/**",
    "!**/.next/**",
    "!**/dist/**",
    "!**/build/**",
    "!**/shared/components/ui/**",
  ],
  coverageDirectory: "coverage",
  coverageReporters: [
    "text",
    "text-summary",
    "html",
    "lcov",
    "json",
    "json-summary",
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 85,
      lines: 80,
      statements: 80,
    },
    // Critical paths require higher coverage
    "./app/api/customer/appointments/": {
      branches: 90,
      functions: 95,
      lines: 90,
      statements: 90,
    },
    "./app/api/customer/orders/": {
      branches: 90,
      functions: 95,
      lines: 90,
      statements: 90,
    },
    "./shared/services/": {
      branches: 85,
      functions: 90,
      lines: 85,
      statements: 85,
    },
  },
  testTimeout: 10000,
  // Handle ES modules
  preset: "ts-jest/presets/default-esm",
  extensionsToTreatAsEsm: [".ts", ".tsx"],
  globals: {
    "ts-jest": {
      useESM: true,
      tsconfig: {
        jsx: "react-jsx",
      },
    },
  },
  transformIgnorePatterns: [
    "node_modules/(?!(jose|jwks-rsa|@firebase|firebase-admin)/)",
  ],
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
export default createJestConfig(customJestConfig);
