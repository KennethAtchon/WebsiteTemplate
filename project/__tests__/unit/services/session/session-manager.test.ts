/**
 * Unit tests for Session Manager Service
 * Tests session ID generation, extraction, and client-side management
 */

import { NextRequest } from "next/server";
import {
  generateSessionId,
  getSessionId,
  getOrCreateSessionId,
  ClientSessionManager,
  clientSessionManager,
} from "@/shared/services/session/session-manager";

describe("Session Manager Service - Unit Tests", () => {
  describe("1. generateSessionId", () => {
    it("should generate a session ID", () => {
      const sessionId = generateSessionId();

      expect(sessionId).toBeDefined();
      expect(typeof sessionId).toBe("string");
      expect(sessionId.length).toBe(64); // 32 bytes = 64 hex characters
    });

    it("should generate unique session IDs", () => {
      const id1 = generateSessionId();
      const id2 = generateSessionId();

      expect(id1).not.toBe(id2);
    });

    it("should generate valid hex strings", () => {
      const sessionId = generateSessionId();

      expect(sessionId).toMatch(/^[0-9a-f]{64}$/);
    });
  });

  describe("2. getSessionId", () => {
    it("should extract session ID from header", () => {
      const sessionId = "test-session-id-123";
      const headers = new Headers();
      headers.set("X-Session-ID", sessionId);

      const request = new NextRequest("http://localhost", { headers });

      expect(getSessionId(request)).toBe(sessionId);
    });

    it("should extract session ID from cookie when header not present", () => {
      const sessionId = "test-session-id-456";
      const headers = new Headers();
      const cookies = new Map();
      cookies.set("session-id", { value: sessionId });

      const request = {
        headers,
        cookies: {
          get: (name: string) => cookies.get(name),
        },
      } as unknown as NextRequest;

      expect(getSessionId(request)).toBe(sessionId);
    });

    it("should prefer header over cookie", () => {
      const headerSessionId = "header-session-id";
      const cookieSessionId = "cookie-session-id";
      const headers = new Headers();
      headers.set("X-Session-ID", headerSessionId);
      const cookies = new Map();
      cookies.set("session-id", { value: cookieSessionId });

      const request = {
        headers,
        cookies: {
          get: (name: string) => cookies.get(name),
        },
      } as unknown as NextRequest;

      expect(getSessionId(request)).toBe(headerSessionId);
    });

    it("should return null when no session ID found", () => {
      const headers = new Headers();
      const request = new NextRequest("http://localhost", { headers });

      expect(getSessionId(request)).toBeNull();
    });

    it("should return null when cookie exists but is empty", () => {
      const headers = new Headers();
      const cookies = new Map();
      cookies.set("session-id", { value: "" });

      const request = {
        headers,
        cookies: {
          get: (name: string) => cookies.get(name),
        },
      } as unknown as NextRequest;

      expect(getSessionId(request)).toBeNull();
    });
  });

  describe("3. getOrCreateSessionId", () => {
    it("should return existing session ID from header", () => {
      const sessionId = "existing-session-id";
      const headers = new Headers();
      headers.set("X-Session-ID", sessionId);

      const request = new NextRequest("http://localhost", { headers });

      const result = getOrCreateSessionId(request);

      expect(result).toBe(sessionId);
    });

    it("should return existing session ID from cookie", () => {
      const sessionId = "existing-cookie-session-id";
      const headers = new Headers();
      const cookies = new Map();
      cookies.set("session-id", { value: sessionId });

      const request = {
        headers,
        cookies: {
          get: (name: string) => cookies.get(name),
        },
      } as unknown as NextRequest;

      const result = getOrCreateSessionId(request);

      expect(result).toBe(sessionId);
    });

    it("should generate new session ID when none exists", () => {
      const headers = new Headers();
      const request = new NextRequest("http://localhost", { headers });

      const result = getOrCreateSessionId(request);

      expect(result).toBeDefined();
      expect(typeof result).toBe("string");
      expect(result.length).toBe(64);
    });
  });

  describe("4. ClientSessionManager", () => {
    let manager: ClientSessionManager;
    let mockLocalStorage: Storage;

    beforeEach(() => {
      manager = new ClientSessionManager();
      mockLocalStorage = {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn(),
        clear: jest.fn(),
        length: 0,
        key: jest.fn(),
      };

      // Mock window and localStorage
      Object.defineProperty(window, "localStorage", {
        value: mockLocalStorage,
        writable: true,
      });

      Object.defineProperty(window, "crypto", {
        value: {
          getRandomValues: jest.fn((arr: Uint8Array) => {
            for (let i = 0; i < arr.length; i++) {
              arr[i] = Math.floor(Math.random() * 256);
            }
            return arr;
          }),
        },
        writable: true,
      });
    });

    afterEach(() => {
      jest.clearAllMocks();
    });

    it("should get session ID from localStorage if available", () => {
      const storedSessionId = "stored-session-id";
      (mockLocalStorage.getItem as jest.Mock).mockReturnValue(storedSessionId);

      const sessionId = manager.getSessionId();

      expect(sessionId).toBe(storedSessionId);
      expect(mockLocalStorage.getItem).toHaveBeenCalledWith("session-id");
    });

    it("should generate and store new session ID when not in localStorage", () => {
      (mockLocalStorage.getItem as jest.Mock).mockReturnValue(null);

      const sessionId = manager.getSessionId();

      expect(sessionId).toBeDefined();
      expect(typeof sessionId).toBe("string");
      expect(sessionId.length).toBe(64);
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        "session-id",
        sessionId
      );
    });

    it("should reuse cached session ID on subsequent calls", () => {
      const sessionId1 = manager.getSessionId();
      const sessionId2 = manager.getSessionId();

      expect(sessionId1).toBe(sessionId2);
      expect(mockLocalStorage.setItem).toHaveBeenCalledTimes(1);
    });

    it("should set session ID", () => {
      const newSessionId = "new-session-id";

      manager.setSessionId(newSessionId);

      expect(manager.getSessionId()).toBe(newSessionId);
      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        "session-id",
        newSessionId
      );
    });

    it("should clear session ID", () => {
      manager.getSessionId(); // Initialize with a session ID
      manager.clearSession();

      expect(mockLocalStorage.removeItem).toHaveBeenCalledWith("session-id");
      // Next call should generate a new ID
      const newSessionId = manager.getSessionId();
      expect(newSessionId).toBeDefined();
      expect(newSessionId.length).toBe(64);
    });

    it("should use crypto.getRandomValues for client session ID generation", () => {
      (mockLocalStorage.getItem as jest.Mock).mockReturnValue(null);
      const mockGetRandomValues = window.crypto.getRandomValues as jest.Mock;

      manager.getSessionId();

      expect(mockGetRandomValues).toHaveBeenCalled();
      const callArg = mockGetRandomValues.mock.calls[0][0];
      expect(callArg).toBeInstanceOf(Uint8Array);
      expect(callArg.length).toBe(32);
    });

    it("should fallback to Math.random when crypto.getRandomValues unavailable", () => {
      // Remove crypto
      Object.defineProperty(window, "crypto", {
        value: undefined,
        writable: true,
      });

      (mockLocalStorage.getItem as jest.Mock).mockReturnValue(null);

      const sessionId = manager.getSessionId();

      expect(sessionId).toBeDefined();
      expect(typeof sessionId).toBe("string");
      expect(sessionId.length).toBe(64);
    });

    it("should handle server-side environment (no window)", () => {
      const originalWindow = global.window;
      // @ts-expect-error - removing window for test
      delete global.window;

      const manager = new ClientSessionManager();
      const sessionId = manager.getSessionId();

      expect(sessionId).toBeDefined();
      expect(typeof sessionId).toBe("string");

      global.window = originalWindow;
    });
  });

  describe("5. clientSessionManager singleton", () => {
    it("should export a singleton instance", () => {
      expect(clientSessionManager).toBeInstanceOf(ClientSessionManager);
    });

    it("should be the same instance on multiple imports", () => {
      const {
        clientSessionManager: manager2,
        // eslint-disable-next-line @typescript-eslint/no-require-imports
      } = require("@/shared/services/session/session-manager");
      expect(clientSessionManager).toBe(manager2);
    });
  });
});
