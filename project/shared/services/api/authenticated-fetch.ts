import { auth } from "@/shared/services/firebase/config";
import { debugLog } from "@/shared/utils/debug";
import { clientSessionManager } from "@/shared/services/session/session-manager";

const DEFAULT_HEADERS = {
  "Content-Type": "application/json",
} as const;

const HTTP_STATUS_ERROR_PREFIX = "HTTP";
const MAX_RETRY_ATTEMPTS = 2;
const INITIAL_RETRY_DELAY = 1000; // 1 second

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

  const response = await fetch('/api/csrf', {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-Session-ID': requestSessionId
    },
    credentials: 'include'
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch CSRF token: ${response.status}`);
  }

  const tokenData = await response.json();

  csrfTokenCache = {
    token: tokenData.csrfToken,
    expires: new Date(tokenData.expires)
  };

  debugLog.debug('CSRF token fetched and cached', { service: 'auth-fetch' }, {
    tokenLength: csrfTokenCache.token?.length || 0,
    hasToken: !!csrfTokenCache.token,
    expires: tokenData.expires
  });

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
  return !['GET', 'HEAD', 'OPTIONS'].includes(upperMethod);
}

/**
 * Checks if an error is retryable (5xx server errors)
 */
function isRetryableError(status: number): boolean {
  return status >= 500 && status <= 504;
}

/**
 * Sleep for a given duration
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Wrapper around fetch that automatically includes Firebase authentication token
 * Includes automatic retry logic for 5xx server errors
 */
export async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= MAX_RETRY_ATTEMPTS; attempt++) {
    try {
      const user = auth.currentUser;

      if (!user) {
        throw new Error("User not authenticated");
      }

      const token = await user.getIdToken();
      const sessionId = clientSessionManager.getSessionId();

      const headers = {
        ...DEFAULT_HEADERS,
        Authorization: `Bearer ${token}`,
        'X-Session-ID': sessionId,
        ...options.headers,
      } as Record<string, string>;

      // Add CSRF token for state-changing requests
      const method = options.method || 'GET';
      const needsToken = needsCSRFToken(method);
      console.log('CSRF DEBUG: needsCSRFToken check:', { method, needsToken });

      if (needsToken) {
        console.log('CSRF DEBUG: Fetching CSRF token for method:', method);
        try {
          const csrfToken = await getCSRFToken(sessionId);
          console.log('CSRF DEBUG: Got CSRF token, length:', csrfToken?.length || 0);
          debugLog.debug('Adding CSRF token to request', { service: 'auth-fetch' }, {
            tokenLength: csrfToken?.length || 0,
            hasToken: !!csrfToken,
            method: options.method || 'GET'
          });
          headers['X-CSRF-Token'] = csrfToken;
          console.log('CSRF DEBUG: Added CSRF token to headers');
        } catch (error) {
          console.log('CSRF DEBUG: Failed to get CSRF token:', error);
          debugLog.error("Failed to get CSRF token", { service: "auth-fetch" }, error);
          throw new Error("Failed to get CSRF token");
        }
      } else {
        console.log('CSRF DEBUG: Skipping CSRF token for method:', method);
      }

      const response = await fetch(url, {
        ...options,
        headers,
        credentials: 'include',
      });

      // Handle CSRF token invalidation
      if (response.status === 403) {
        try {
          const errorData = await response.clone().json();
          if (errorData.code === 'CSRF_TOKEN_INVALID') {
            clearCSRFToken();
            throw new Error("CSRF token invalid. Please retry your request.");
          }
        } catch (parseError) {
          // If we can't parse the error, continue with original response
        }
      }

      // Retry on 5xx errors
      if (!response.ok && isRetryableError(response.status)) {
        if (attempt < MAX_RETRY_ATTEMPTS) {
          const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
          debugLog.warn(`Request failed with ${response.status}, retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS})`, { service: 'auth-fetch' });
          await sleep(delay);
          continue; // Retry
        }
      }

      return response;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      // Don't retry on auth errors or CSRF errors
      if (lastError.message.includes("not authenticated") ||
          lastError.message.includes("CSRF token")) {
        throw lastError;
      }

      // Retry on network errors
      if (attempt < MAX_RETRY_ATTEMPTS) {
        const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
        debugLog.warn(`Request error, retrying in ${delay}ms (attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS})`, { service: 'auth-fetch' }, error);
        await sleep(delay);
        continue;
      }
    }
  }

  throw lastError || new Error("Request failed after retries");
}

/**
 * Authenticated fetch with JSON response parsing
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
  
  return response.json() as Promise<T>;
}

/**
 * Hook-friendly authenticated fetch for use in React components
 */
export async function safeAuthenticatedFetch<T = unknown>(
  url: string, 
  options: RequestInit = {}
): Promise<{ data: T | null; error: string | null }> {
  try {
    const data = await authenticatedFetchJson<T>(url, options);
    return { data, error: null };
  } catch (error) {
    debugLog.error("Authenticated fetch error", { service: "auth-fetch" }, error);
    return { 
      data: null, 
      error: error instanceof Error ? error.message : "Unknown error" 
    };
  }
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