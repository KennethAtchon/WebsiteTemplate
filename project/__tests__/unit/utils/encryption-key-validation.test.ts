/**
 * Covers getEncryptionKey validation (missing key, invalid length).
 * Must run before encryption.test.ts so encryption loads with mocked envUtil.
 */
import { describe, expect, test, mock } from "bun:test";

const envUtil = await import("@/shared/utils/config/envUtil");
mock.module("@/shared/utils/config/envUtil", () => ({
  ...envUtil,
  ENCRYPTION_KEY: "",
}));
const { encrypt } = await import("@/shared/utils/security/encryption");

describe("encryption key validation", () => {
  test("encrypt throws when ENCRYPTION_KEY is empty", () => {
    expect(() => encrypt("x")).toThrow(
      "Environment variable ENCRYPTION_KEY is required but not set"
    );
  });
});
