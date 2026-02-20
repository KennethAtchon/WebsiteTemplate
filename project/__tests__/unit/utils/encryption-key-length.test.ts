/**
 * Covers getEncryptionKey invalid length branch.
 * Must run before encryption.test.ts so encryption loads with mocked envUtil.
 */
import { describe, expect, test, mock } from "bun:test";

const envUtil = await import("@/shared/utils/config/envUtil");
mock.module("@/shared/utils/config/envUtil", () => ({
  ...envUtil,
  ENCRYPTION_KEY: "short",
}));
const { encrypt } = await import("@/shared/utils/security/encryption");

describe("encryption key length", () => {
  test("encrypt throws when ENCRYPTION_KEY length is not 32", () => {
    expect(() => encrypt("x")).toThrow(
      "ENCRYPTION_KEY must be 32 characters (256 bits) for AES-256-GCM"
    );
  });
});
