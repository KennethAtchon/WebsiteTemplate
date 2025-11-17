/**
 * Safe Fetch Wrapper
 * Adds timeout, retry logic, and comprehensive error handling to fetch calls
 * Prevents hanging requests that could crash the application
 */

import { withTimeout, reportError } from './global-error-handler';
import debugLog from './debug';

interface SafeFetchOptions extends RequestInit {
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
  retryOn?: (error: Error) => boolean;
  validateResponse?: (response: Response) => boolean;
  logRequests?: boolean;
}

interface RetryConfig {
  attempts: number;
  delay: number;
  backoffMultiplier: number;
  maxDelay: number;
}

const DEFAULT_TIMEOUT = 10000; // 10 seconds
const DEFAULT_RETRY_CONFIG: RetryConfig = {
  attempts: 3,
  delay: 1000, // 1 second
  backoffMultiplier: 2,
  maxDelay: 10000 // 10 seconds
};

/**
 * Enhanced fetch with timeout, retry, and error handling
 */
export async function safeFetch(
  url: string,
  options: SafeFetchOptions = {}
): Promise<Response> {
  const {
    timeout = DEFAULT_TIMEOUT,
    retryAttempts = 3,
    retryDelay = 1000,
    retryOn = defaultRetryCondition,
    validateResponse = defaultResponseValidator,
    logRequests = true,
    ...fetchOptions
  } = options;

  const requestId = generateRequestId();
  const startTime = Date.now();

  if (logRequests) {
    debugLog.info('External API request started', {
      service: 'safe-fetch',
      operation: 'request-start'
    }, {
      requestId,
      url: sanitizeUrl(url),
      method: fetchOptions.method || 'GET',
      timeout,
      retryAttempts
    });
  }

  let lastError: Error | null = null;
  let attempt = 0;

  while (attempt <= retryAttempts) {
    try {
      // Create abort controller for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      // Combine signals if one was already provided
      const signal = fetchOptions.signal
        ? combineAbortSignals([fetchOptions.signal, controller.signal])
        : controller.signal;

      try {
        const response = await fetch(url, {
          ...fetchOptions,
          signal
        });

        clearTimeout(timeoutId);

        // Validate response
        if (!validateResponse(response)) {
          throw new Error(`Invalid response: ${response.status} ${response.statusText}`);
        }

        const duration = Date.now() - startTime;

        if (logRequests) {
          debugLog.info('External API request completed', {
            service: 'safe-fetch',
            operation: 'request-success'
          }, {
            requestId,
            url: sanitizeUrl(url),
            method: fetchOptions.method || 'GET',
            statusCode: response.status,
            duration,
            attempt: attempt + 1
          });
        }

        return response;

      } catch (fetchError) {
        clearTimeout(timeoutId);
        throw fetchError;
      }

    } catch (error) {
      attempt++;
      const err = error instanceof Error ? error : new Error(String(error));
      lastError = err;

      const isTimeout = err.name === 'AbortError' || err.message.includes('timeout');
      const shouldRetry = attempt < retryAttempts + 1 && retryOn(err);

      // Log attempt failure
      if (logRequests) {
        debugLog.warn('External API request attempt failed', {
          service: 'safe-fetch',
          operation: 'request-retry'
        }, {
          requestId,
          url: sanitizeUrl(url),
          method: fetchOptions.method || 'GET',
          attempt,
          maxAttempts: retryAttempts + 1,
          error: err.message,
          isTimeout,
          willRetry: shouldRetry
        });
      }

      if (!shouldRetry) {
        break;
      }

      // Wait before retry with exponential backoff
      const delay = Math.min(
        retryDelay * Math.pow(2, attempt - 1),
        DEFAULT_RETRY_CONFIG.maxDelay
      );
      await sleep(delay);
    }
  }

  // All attempts failed
  const duration = Date.now() - startTime;
  const finalError = lastError || new Error('All fetch attempts failed with unknown errors');

  const structuredError = reportError(finalError, {
    additionalData: {
      url: sanitizeUrl(url),
      method: fetchOptions.method || 'GET',
      attempts: attempt,
      duration
    }
  });

  debugLog.error('External API request failed after all retries', {
    service: 'safe-fetch',
    operation: 'request-failed'
  }, {
    requestId,
    url: sanitizeUrl(url),
    method: fetchOptions.method || 'GET',
    attempts: attempt,
    duration,
    errorId: structuredError.id,
    error: finalError.message
  });

  throw finalError;
}

/**
 * Safe fetch for JSON responses with automatic parsing
 */
export async function safeFetchJson<T = any>(
  url: string,
  options: SafeFetchOptions = {}
): Promise<T> {
  const response = await safeFetch(url, {
    ...options,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...options.headers
    }
  });

  try {
    return await response.json();
  } catch (error) {
    const err = new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    reportError(err, {
      additionalData: {
        url: sanitizeUrl(url),
        contentType: response.headers.get('content-type'),
        statusCode: response.status
      }
    });
    throw err;
  }
}

/**
 * Safe fetch for text responses
 */
export async function safeFetchText(
  url: string,
  options: SafeFetchOptions = {}
): Promise<string> {
  const response = await safeFetch(url, options);

  try {
    return await response.text();
  } catch (error) {
    const err = new Error(`Failed to read text response: ${error instanceof Error ? error.message : 'Unknown error'}`);
    reportError(err, {
      additionalData: {
        url: sanitizeUrl(url),
        statusCode: response.status
      }
    });
    throw err;
  }
}

/**
 * Default retry condition - retry on network errors and 5xx responses
 */
function defaultRetryCondition(error: Error): boolean {
  // Retry on network errors
  if (error.name === 'TypeError' && error.message.includes('fetch')) {
    return true;
  }

  // Retry on timeout
  if (error.name === 'AbortError' || error.message.includes('timeout')) {
    return true;
  }

  // Retry on 5xx server errors (but not 4xx client errors)
  if (error.message.includes('500') ||
      error.message.includes('502') ||
      error.message.includes('503') ||
      error.message.includes('504')) {
    return true;
  }

  return false;
}

/**
 * Default response validator - considers 2xx and 3xx as valid
 */
function defaultResponseValidator(response: Response): boolean {
  return response.status < 400;
}

/**
 * Combines multiple AbortSignals into one
 */
function combineAbortSignals(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();

  const onAbort = () => controller.abort();

  signals.forEach(signal => {
    if (signal.aborted) {
      controller.abort();
      return;
    }
    signal.addEventListener('abort', onAbort);
  });

  return controller.signal;
}

/**
 * Sanitizes URL for logging (removes sensitive query parameters)
 */
function sanitizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const sensitiveParams = ['key', 'token', 'secret', 'password', 'auth', 'api_key'];

    sensitiveParams.forEach(param => {
      if (urlObj.searchParams.has(param)) {
        urlObj.searchParams.set(param, '[REDACTED]');
      }
    });

    return urlObj.toString();
  } catch {
    // If URL parsing fails, return a generic placeholder
    return '[URL_PARSE_ERROR]';
  }
}

/**
 * Sleep utility for retry delays
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Generates a unique request ID for tracking
 */
function generateRequestId(): string {
  return `fetch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Pre-configured fetch for common external services
 */
export const externalServiceFetch = {
  /**
   * Fetch for Stripe API calls
   */
  stripe: (url: string, options: SafeFetchOptions = {}) =>
    safeFetch(url, {
      timeout: 15000, // Stripe can be slow
      retryAttempts: 2,
      ...options
    }),

  /**
   * Fetch for Zoom API calls
   */
  zoom: (url: string, options: SafeFetchOptions = {}) =>
    safeFetch(url, {
      timeout: 10000,
      retryAttempts: 3,
      ...options
    }),

  /**
   * Fetch for Firebase API calls
   */
  firebase: (url: string, options: SafeFetchOptions = {}) =>
    safeFetch(url, {
      timeout: 8000,
      retryAttempts: 2,
      ...options
    }),

  /**
   * Fetch for general external APIs
   */
  general: (url: string, options: SafeFetchOptions = {}) =>
    safeFetch(url, {
      timeout: 5000,
      retryAttempts: 1,
      ...options
    })
};

// Export the main functions
export default safeFetch;