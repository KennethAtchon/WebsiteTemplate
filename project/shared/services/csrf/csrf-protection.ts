import { NextRequest } from "next/server";
import { randomBytes, createHmac } from "crypto";
import { debugLog } from "@/shared/utils/debug";
import { CSRF_SECRET } from "@/shared/utils/config/envUtil";

/**
 * CSRF Protection Service
 * Provides protection against Cross-Site Request Forgery attacks
 * by generating and validating CSRF tokens for state-changing operations
 */

const csrfSecret = CSRF_SECRET;
const TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

interface CSRFTokenData {
  token: string;
  timestamp: number;
  sessionId?: string;
}

/**
 * Generates a secure CSRF token
 */
export function generateCSRFToken(sessionId?: string): string {
  const timestamp = Date.now();
  const randomValue = randomBytes(32).toString("hex");
  const payload = `${timestamp}:${randomValue}:${sessionId || ""}`;

  const hmac = createHmac("sha256", csrfSecret);
  hmac.update(payload);
  const signature = hmac.digest("hex");

  const token = Buffer.from(`${payload}:${signature}`).toString("base64");
  return token;
}

/**
 * Validates a CSRF token
 */
export function validateCSRFToken(token: string, sessionId?: string): boolean {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");

    if (parts.length !== 4) {
      debugLog.debug(
        "CSRF token validation failed - Invalid token format",
        { service: "csrf-protection" },
        { partsLength: parts.length }
      );
      return false;
    }

    const [timestamp, randomValue, tokenSessionId, signature] = parts;
    const payload = `${timestamp}:${randomValue}:${tokenSessionId}`;

    debugLog.debug(
      "CSRF token validation details",
      { service: "csrf-protection" },
      {
        tokenSessionId,
        providedSessionId: sessionId,
      }
    );

    // Verify signature
    const hmac = createHmac("sha256", csrfSecret);
    hmac.update(payload);
    const expectedSignature = hmac.digest("hex");

    if (signature !== expectedSignature) {
      debugLog.debug("CSRF token validation failed - Signature mismatch", {
        service: "csrf-protection",
      });
      return false;
    }

    // Check expiry
    const tokenTime = parseInt(timestamp, 10);
    if (Date.now() - tokenTime > TOKEN_EXPIRY) {
      debugLog.debug(
        "CSRF token validation failed - Token expired",
        { service: "csrf-protection" },
        {
          tokenTime,
          currentTime: Date.now(),
          expiry: TOKEN_EXPIRY,
        }
      );
      return false;
    }

    // Check session ID if provided
    if (sessionId && tokenSessionId !== sessionId) {
      debugLog.debug(
        "CSRF token validation failed - Session ID mismatch",
        { service: "csrf-protection" },
        {
          expected: sessionId,
          actual: tokenSessionId,
        }
      );
      return false;
    }

    debugLog.debug("CSRF token validation successful", {
      service: "csrf-protection",
    });
    return true;
  } catch (error) {
    debugLog.error(
      "CSRF token validation error",
      { service: "csrf-protection" },
      error
    );
    return false;
  }
}

/**
 * Extracts CSRF token from request headers or body
 */
export async function extractCSRFToken(
  request: NextRequest
): Promise<string | null> {
  // Check X-CSRF-Token header first
  const headerToken = request.headers.get("X-CSRF-Token");
  if (headerToken && headerToken.trim()) {
    return headerToken.trim();
  }

  // Check for token in request body for form submissions
  const contentType = request.headers.get("content-type");
  if (contentType?.includes("application/x-www-form-urlencoded")) {
    try {
      // Clone the request to avoid consuming the body
      const clonedRequest = request.clone();
      const formData = await clonedRequest.formData();
      const token = formData.get("_token");
      return typeof token === "string" ? token : null;
    } catch (error) {
      // If we can't parse form data, continue checking other methods
    }
  }

  // Check for token in JSON body
  if (contentType?.includes("application/json")) {
    try {
      // Clone the request to avoid consuming the body
      const clonedRequest = request.clone();
      const body = await clonedRequest.json();
      return body._token || body.csrfToken || null;
    } catch (error) {
      // If we can't parse JSON, token not found in body
    }
  }

  return null;
}

/**
 * Middleware helper to validate CSRF for state-changing operations
 */
export async function requireCSRFToken(
  request: NextRequest,
  sessionId?: string
): Promise<boolean> {
  const method = request.method.toUpperCase();

  // Skip CSRF validation for safe methods
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return true;
  }

  const token = await extractCSRFToken(request);
  debugLog.debug(
    "CSRF token extraction",
    { service: "csrf-protection" },
    {
      tokenFound: !!token,
      sessionId,
      method,
    }
  );

  if (!token) {
    debugLog.debug("CSRF validation failed - No token found in request", {
      service: "csrf-protection",
    });
    return false;
  }

  const isValid = validateCSRFToken(token, sessionId);
  debugLog.debug(
    "CSRF token validation complete",
    { service: "csrf-protection" },
    { isValid }
  );

  return isValid;
}

/**
 * API route helper to get CSRF token
 */
export function getCSRFTokenResponse(sessionId?: string) {
  const token = generateCSRFToken(sessionId);
  return {
    csrfToken: token,
    expires: new Date(Date.now() + TOKEN_EXPIRY).toISOString(),
  };
}
