/**
 * Unit tests for Firebase Sync Service
 * Tests user synchronization between database and Firebase Auth
 */

// Mock dependencies BEFORE imports
jest.mock("@/shared/services/firebase/admin", () => ({
  adminAuth: {
    updateUser: jest.fn(),
    deleteUser: jest.fn(),
    createUser: jest.fn(),
    setCustomUserClaims: jest.fn(),
  },
}));

jest.mock("@/shared/services/db/prisma", () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

jest.mock("@/shared/utils/debug/debug", () => ({
  debugLog: {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
  },
}));

import { adminAuth } from "@/shared/services/firebase/admin";
import { FirebaseUserSync } from "@/shared/services/firebase/sync";

const mockAdminAuth = adminAuth as jest.Mocked<typeof adminAuth>;

describe("Firebase Sync Service - Unit Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("1. syncUserUpdate", () => {
    it("should update Firebase user successfully", async () => {
      mockAdminAuth.updateUser.mockResolvedValue({} as any);

      const result = await FirebaseUserSync.syncUserUpdate("firebase-uid-123", {
        email: "newemail@example.com",
        name: "New Name",
        isActive: true,
      });

      expect(result.success).toBe(true);
      expect(result.action).toBe("update");
      expect(result.firebaseUid).toBe("firebase-uid-123");
      expect(mockAdminAuth.updateUser).toHaveBeenCalledWith(
        "firebase-uid-123",
        {
          email: "newemail@example.com",
          displayName: "New Name",
          disabled: false,
        }
      );
    });

    it("should update custom claims when role changes", async () => {
      mockAdminAuth.updateUser.mockResolvedValue({} as any);
      mockAdminAuth.setCustomUserClaims.mockResolvedValue(undefined);

      const result = await FirebaseUserSync.syncUserUpdate("firebase-uid-123", {
        role: "admin",
      });

      expect(result.success).toBe(true);
      expect(mockAdminAuth.setCustomUserClaims).toHaveBeenCalledWith(
        "firebase-uid-123",
        {
          role: "admin",
        }
      );
    });

    it("should handle invalid Firebase UID", async () => {
      const result = await FirebaseUserSync.syncUserUpdate("", {
        email: "test@example.com",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid Firebase UID");
      expect(mockAdminAuth.updateUser).not.toHaveBeenCalled();
    });

    it("should handle empty updates", async () => {
      const result = await FirebaseUserSync.syncUserUpdate(
        "firebase-uid-123",
        {}
      );

      expect(result.success).toBe(true);
      // Should not call updateUser if no updates provided
      expect(mockAdminAuth.updateUser).not.toHaveBeenCalled();
    });

    it("should handle Firebase update errors", async () => {
      const error = new Error("Firebase update failed");
      mockAdminAuth.updateUser.mockRejectedValue(error);

      const result = await FirebaseUserSync.syncUserUpdate("firebase-uid-123", {
        email: "test@example.com",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Firebase update failed");
    });

    it("should disable user when isActive is false", async () => {
      mockAdminAuth.updateUser.mockResolvedValue({} as any);

      const result = await FirebaseUserSync.syncUserUpdate("firebase-uid-123", {
        isActive: false,
      });

      expect(result.success).toBe(true);
      expect(mockAdminAuth.updateUser).toHaveBeenCalledWith(
        "firebase-uid-123",
        {
          disabled: true,
        }
      );
    });
  });

  describe("2. syncUserDelete", () => {
    it("should hard delete Firebase user", async () => {
      mockAdminAuth.deleteUser.mockResolvedValue(undefined);

      const result = await FirebaseUserSync.syncUserDelete(
        "firebase-uid-123",
        true
      );

      expect(result.success).toBe(true);
      expect(result.action).toBe("delete");
      expect(mockAdminAuth.deleteUser).toHaveBeenCalledWith("firebase-uid-123");
    });

    it("should disable Firebase user (soft delete)", async () => {
      mockAdminAuth.updateUser.mockResolvedValue({} as any);

      const result = await FirebaseUserSync.syncUserDelete(
        "firebase-uid-123",
        false
      );

      expect(result.success).toBe(true);
      expect(result.action).toBe("disable");
      expect(mockAdminAuth.updateUser).toHaveBeenCalledWith(
        "firebase-uid-123",
        {
          disabled: true,
        }
      );
    });

    it("should handle delete errors", async () => {
      const error = new Error("Delete failed");
      mockAdminAuth.deleteUser.mockRejectedValue(error);

      const result = await FirebaseUserSync.syncUserDelete(
        "firebase-uid-123",
        true
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe("Delete failed");
    });

    it("should handle disable errors", async () => {
      const error = new Error("Disable failed");
      mockAdminAuth.updateUser.mockRejectedValue(error);

      const result = await FirebaseUserSync.syncUserDelete(
        "firebase-uid-123",
        false
      );

      expect(result.success).toBe(false);
      expect(result.error).toBe("Disable failed");
    });
  });

  describe("3. syncUserCreate", () => {
    it("should create Firebase user successfully", async () => {
      const mockFirebaseUser = {
        uid: "firebase-uid-123",
        email: "test@example.com",
      };
      mockAdminAuth.createUser.mockResolvedValue(mockFirebaseUser as any);

      const result = await FirebaseUserSync.syncUserCreate({
        email: "test@example.com",
        name: "Test User",
        role: "user",
        password: "password123",
      });

      expect(result.success).toBe(true);
      expect(result.action).toBe("create");
      expect(result.firebaseUid).toBe("firebase-uid-123");
      expect(mockAdminAuth.createUser).toHaveBeenCalled();
      const callArgs = mockAdminAuth.createUser.mock.calls[0][0];
      expect(callArgs.email).toBe("test@example.com");
      expect(callArgs.displayName).toBe("Test User");
      expect(callArgs.password).toBe("password123");
    });

    it("should set custom claims when role is provided", async () => {
      const mockFirebaseUser = {
        uid: "firebase-uid-123",
        email: "test@example.com",
      };
      mockAdminAuth.createUser.mockResolvedValue(mockFirebaseUser as any);
      mockAdminAuth.setCustomUserClaims.mockResolvedValue(undefined);

      const result = await FirebaseUserSync.syncUserCreate({
        email: "test@example.com",
        name: "Test User",
        role: "admin",
      });

      expect(result.success).toBe(true);
      expect(mockAdminAuth.setCustomUserClaims).toHaveBeenCalledWith(
        "firebase-uid-123",
        {
          role: "admin",
        }
      );
    });

    it("should create user without password", async () => {
      const mockFirebaseUser = {
        uid: "firebase-uid-123",
        email: "test@example.com",
      };
      mockAdminAuth.createUser.mockResolvedValue(mockFirebaseUser as any);

      const result = await FirebaseUserSync.syncUserCreate({
        email: "test@example.com",
        name: "Test User",
      });

      expect(result.success).toBe(true);
      // Verify createUser was called (may include password: undefined or omit it)
      expect(mockAdminAuth.createUser).toHaveBeenCalled();
      const callArgs = mockAdminAuth.createUser.mock.calls[0][0];
      expect(callArgs.email).toBe("test@example.com");
      expect(callArgs.displayName).toBe("Test User");
    });

    it("should handle create errors", async () => {
      const error = new Error("Create failed");
      mockAdminAuth.createUser.mockRejectedValue(error);

      const result = await FirebaseUserSync.syncUserCreate({
        email: "test@example.com",
        name: "Test User",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Create failed");
    });
  });

  describe("4. Error Handling", () => {
    it("should handle unknown error types", async () => {
      mockAdminAuth.updateUser.mockRejectedValue("String error");

      const result = await FirebaseUserSync.syncUserUpdate("firebase-uid-123", {
        email: "test@example.com",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Unknown error");
    });

    it("should handle whitespace-only Firebase UID", async () => {
      const result = await FirebaseUserSync.syncUserUpdate("   ", {
        email: "test@example.com",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid Firebase UID");
    });
  });
});
