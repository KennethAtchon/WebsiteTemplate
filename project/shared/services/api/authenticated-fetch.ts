import { auth } from "@/shared/services/firebase/config";
import { debugLog } from "@/shared/utils/debug";
import { clientSessionManager } from "@/shared/services/session/session-manager";
import { safeFetch, SafeFetchOptions } from "@/shared/services/api/safe-fetch";

const DEFAULT_HEADERS = {
  "Content-Type": "application/json",
} as const;

const HTTP_STATUS_ERROR_PREFIX = "HTTP";
const DEFAULT_TIMEOUT = 10000; // 10 seconds

// CSRF token cache
let csrfTokenCache: { token: string; expires: Date } | null = null;

/**
 * Gets a valid CSRF token, fetching if needed
 */
async function getCSRFToken(sessionId?: string): Promise<string> {
  // Return cached token if still valid
  if (csrfTokenCache && csrfTokenCache.expires > new Date()) {
    return csrfTokenCache.token;
  }

  // Use provided session ID or get from session manager
  const requestSessionId = sessionId || clientSessionManager.getSessionId();

  const response = await fetch("/api/csrf", {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Session-ID": requestSessionId,
    },
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch CSRF token: ${response.status}`);
  }

  const tokenData = await response.json();

  csrfTokenCache = {
    token: tokenData.csrfToken,
    expires: new Date(tokenData.expires),
  };

  debugLog.debug(
    "CSRF token fetched and cached",
    { service: "auth-fetch" },
    {
      tokenLength: csrfTokenCache.token?.length || 0,
      hasToken: !!csrfTokenCache.token,
      expires: tokenData.expires,
    }
  );

  return csrfTokenCache.token;
}

/**
 * Clears CSRF token cache (useful when token becomes invalid)
 */
function clearCSRFToken(): void {
  csrfTokenCache = null;
}

/**
 * Checks if request needs CSRF protection
 */
function needsCSRFToken(method: string): boolean {
  const upperMethod = method.toUpperCase();
  return !["GET", "HEAD", "OPTIONS"].includes(upperMethod);
}

/**
 * Custom retry condition that doesn't retry on auth/CSRF errors
 */
function shouldRetryAuthenticatedRequest(error: Error): boolean {
  // Don't retry on auth errors
  if (
    error.message.includes("not authenticated") ||
    error.message.includes("User not authenticated")
  ) {
    return false;
  }

  // Don't retry on CSRF errors
  if (error.message.includes("CSRF token")) {
    return false;
  }

  // Retry on network errors, timeouts, and 5xx server errors
  return true;
}

/**
 * Wrapper around fetch that automatically includes Firebase authentication token
 * Uses safe-fetch internally for timeout and retry logic
 */
export async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const user = auth.currentUser;

  if (!user) {
    throw new Error("User not authenticated");
  }

  const token = await user.getIdToken();
  const sessionId = clientSessionManager.getSessionId();

  const headers = {
    ...DEFAULT_HEADERS,
    Authorization: `Bearer ${token}`,
    "X-Session-ID": sessionId,
    ...options.headers,
  } as Record<string, string>;

  // Add CSRF token for state-changing requests
  const method = options.method || "GET";
  const needsToken = needsCSRFToken(method);
  
  if (needsToken) {
    try {
      const csrfToken = await getCSRFToken(sessionId);
      debugLog.debug(
        "Adding CSRF token to request",
        { service: "auth-fetch" },
        {
          tokenLength: csrfToken?.length || 0,
          hasToken: !!csrfToken,
          method: options.method || "GET",
        }
      );
      headers["X-CSRF-Token"] = csrfToken;
    } catch (error) {
      debugLog.error(
        "Failed to get CSRF token",
        { service: "auth-fetch" },
        error
      );
      throw new Error("Failed to get CSRF token");
    }
  }

  // Use safe-fetch with custom retry logic
  const safeFetchOptions: SafeFetchOptions = {
    ...options,
    headers,
    credentials: "include",
    timeout: DEFAULT_TIMEOUT,
    retryAttempts: 2,
    retryOn: (error: Error) => shouldRetryAuthenticatedRequest(error),
    validateResponse: (_response: Response) => {
      // Allow all responses through - we'll handle CSRF errors after
      return true;
    },
    logRequests: true,
  };

  try {
    const response = await safeFetch(url, safeFetchOptions);

    // Handle CSRF token invalidation after response
    if (response.status === 403) {
      try {
        const errorData = await response.clone().json();
        if (errorData.code === "CSRF_TOKEN_INVALID") {
          clearCSRFToken();
          throw new Error("CSRF token invalid. Please retry your request.");
        }
      } catch {
        // If we can't parse the error, continue with original response
      }
    }

    return response;
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));

    // Don't retry on auth errors or CSRF errors (safe-fetch already respects retryOn)
    // But we still need to throw them immediately
    if (
      err.message.includes("not authenticated") ||
      err.message.includes("CSRF token")
    ) {
      throw err;
    }

    // Re-throw other errors (safe-fetch already handled retries)
    throw err;
  }
}

/**
 * Authenticated fetch with JSON response parsing
 * Automatically unwraps responses with { data: ... } structure from createSuccessResponse
 * System APIs (health, csrf, etc.) that return unwrapped responses are handled transparently
 */
export async function authenticatedFetchJson<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await authenticatedFetch(url, options);

  if (!response.ok) {
    const errorMessage = await parseErrorMessage(response);
    throw new Error(errorMessage);
  }

  const jsonData = await response.json();

  // Auto-unwrap standardized API responses that use createSuccessResponse
  // These have the structure: { data: T, meta?: {...} }
  // System APIs (health, csrf, etc.) return unwrapped data and are passed through as-is
  if (
    jsonData &&
    typeof jsonData === "object" &&
    "data" in jsonData &&
    Object.keys(jsonData).length <= 2 && // Only 'data' or 'data' + 'meta'
    (Object.keys(jsonData).length === 1 || "meta" in jsonData)
  ) {
    return jsonData.data as T;
  }

  // Return unwrapped data for system APIs or non-standard responses
  return jsonData as T;
}

/**
 * Parse error message from response
 */
async function parseErrorMessage(response: Response): Promise<string> {
  const errorText = await response.text();
  let errorMessage = `${HTTP_STATUS_ERROR_PREFIX} ${response.status}`;

  try {
    const errorJson = JSON.parse(errorText);
    errorMessage = errorJson.error || errorMessage;
  } catch {
    errorMessage = response.statusText || errorMessage;
  }

  return errorMessage;
}
