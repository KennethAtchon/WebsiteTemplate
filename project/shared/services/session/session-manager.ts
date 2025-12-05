/**
 * Session Management Service
 * Provides consistent session ID handling across client and server
 */

import { NextRequest } from "next/server";
import { randomBytes } from "crypto";

const SESSION_COOKIE_NAME = "session-id";
const SESSION_HEADER_NAME = "X-Session-ID";

/**
 * Generates a new session ID
 */
export function generateSessionId(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Extracts session ID from request (headers or cookies)
 */
export function getSessionId(request: NextRequest): string | null {
  // Check header first (explicit session management)
  const headerSessionId = request.headers.get(SESSION_HEADER_NAME);
  if (headerSessionId) {
    return headerSessionId;
  }

  // Fallback to cookie
  const cookieSessionId = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (cookieSessionId) {
    return cookieSessionId;
  }

  return null;
}

/**
 * Gets or creates a session ID from request
 */
export function getOrCreateSessionId(request: NextRequest): string {
  const existingSessionId = getSessionId(request);
  return existingSessionId || generateSessionId();
}

/**
 * Client-side session management
 */
export class ClientSessionManager {
  private sessionId: string | null = null;

  /**
   * Gets the current session ID, generating one if needed
   */
  getSessionId(): string {
    if (!this.sessionId) {
      // Try to get from localStorage first
      if (typeof window !== "undefined") {
        this.sessionId = localStorage.getItem("session-id");
      }

      // Generate new one if not found
      if (!this.sessionId) {
        this.sessionId = this.generateClientSessionId();
        if (typeof window !== "undefined") {
          localStorage.setItem("session-id", this.sessionId);
        }
      }
    }

    return this.sessionId;
  }

  /**
   * Sets a new session ID
   */
  setSessionId(sessionId: string): void {
    this.sessionId = sessionId;
    if (typeof window !== "undefined") {
      localStorage.setItem("session-id", sessionId);
    }
  }

  /**
   * Clears the current session
   */
  clearSession(): void {
    this.sessionId = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("session-id");
    }
  }

  /**
   * Generates a client-side session ID
   */
  private generateClientSessionId(): string {
    // Use crypto.getRandomValues if available, fallback to Math.random
    if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
      const array = new Uint8Array(32);
      window.crypto.getRandomValues(array);
      return Array.from(array, (byte) =>
        byte.toString(16).padStart(2, "0")
      ).join("");
    }

    // Fallback for environments without crypto.getRandomValues
    return Array.from({ length: 64 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join("");
  }
}

// Export singleton for client-side use
export const clientSessionManager = new ClientSessionManager();
