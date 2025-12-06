/**
 * API Route Error Wrapper
 * Provides standardized error handling for all API routes
 * Ensures no unhandled promise rejections can crash the server
 */

import { NextRequest, NextResponse } from "next/server";
import {
  reportError,
  withTimeout,
  ErrorCategory as _ErrorCategory,
} from "./global-error-handler";
import debugLog from "@/shared/utils/debug/debug";

// Standard HTTP status codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  METHOD_NOT_ALLOWED: 405,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  RATE_LIMITED: 429,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
} as const;

// Standard error messages
export const ERROR_MESSAGES = {
  INTERNAL_ERROR: "An internal server error occurred",
  INVALID_REQUEST: "Invalid request data",
  UNAUTHORIZED: "Authentication required",
  FORBIDDEN: "Access denied",
  NOT_FOUND: "Resource not found",
  METHOD_NOT_ALLOWED: "Method not allowed",
  RATE_LIMITED: "Rate limit exceeded",
  SERVICE_UNAVAILABLE: "Service temporarily unavailable",
  TIMEOUT: "Request timeout",
  DATABASE_ERROR: "Database operation failed",
  EXTERNAL_SERVICE_ERROR: "External service error",
} as const;

// API route handler type
type ApiHandler = (
  request: NextRequest,
  context?: any
) => Promise<NextResponse>;

interface ApiWrapperOptions {
  timeoutMs?: number;
  allowedMethods?: string[];
  requireAuth?: boolean;
  rateLimit?: boolean;
  customErrorHandler?: (
    error: Error,
    request: NextRequest
  ) => NextResponse | null;
}

/**
 * Wraps an API route handler with comprehensive error handling
 */
export function withApiErrorHandling(
  handler: ApiHandler,
  options: ApiWrapperOptions = {}
): ApiHandler {
  const {
    timeoutMs = 30000, // 30 second default timeout
    allowedMethods,
    customErrorHandler,
  } = options;

  return async (request: NextRequest, context?: any): Promise<NextResponse> => {
    const requestId = generateRequestId();
    const startTime = Date.now();

    // Log request start
    debugLog.info(
      "API request started",
      {
        service: "api-wrapper",
        operation: "request-start",
      },
      {
        requestId,
        method: request.method,
        url: request.url,
        userAgent: request.headers.get("user-agent"),
        ip: getClientIp(request),
      }
    );

    try {
      // Method validation
      if (allowedMethods && !allowedMethods.includes(request.method)) {
        return createErrorResponse(
          ERROR_MESSAGES.METHOD_NOT_ALLOWED,
          HTTP_STATUS.METHOD_NOT_ALLOWED,
          { allowedMethods }
        );
      }

      // Wrap handler with timeout
      const responsePromise = handler(request, context);
      const response = await withTimeout(
        responsePromise,
        timeoutMs,
        "API request timeout"
      );

      // Log successful completion
      const duration = Date.now() - startTime;
      debugLog.info(
        "API request completed successfully",
        {
          service: "api-wrapper",
          operation: "request-success",
        },
        {
          requestId,
          method: request.method,
          url: request.url,
          statusCode: response.status,
          duration,
        }
      );

      return response;
    } catch (error) {
      const duration = Date.now() - startTime;
      const err = error instanceof Error ? error : new Error(String(error));

      // Try custom error handler first
      if (customErrorHandler) {
        const customResponse = customErrorHandler(err, request);
        if (customResponse) {
          return customResponse;
        }
      }

      // Report error for monitoring
      const structuredError = reportError(err, {
        requestId,
        path: new URL(request.url).pathname,
        method: request.method,
        userAgent: request.headers.get("user-agent") || undefined,
        ip: getClientIp(request),
      });

      // Log error details
      debugLog.error(
        "API request failed",
        {
          service: "api-wrapper",
          operation: "request-error",
        },
        {
          requestId,
          method: request.method,
          url: request.url,
          duration,
          errorId: structuredError.id,
          error: err.message,
          stack: err.stack,
        }
      );

      // Return appropriate error response
      return createErrorResponseFromError(err);
    }
  };
}

/**
 * Creates a standardized error response based on error type
 */
function createErrorResponseFromError(error: Error): NextResponse {
  const message = error.message.toLowerCase();

  // Database errors
  if (
    message.includes("prisma") ||
    message.includes("database") ||
    message.includes("connection pool")
  ) {
    return createErrorResponse(
      ERROR_MESSAGES.DATABASE_ERROR,
      HTTP_STATUS.SERVICE_UNAVAILABLE
    );
  }

  // Authentication errors
  if (message.includes("unauthorized") || message.includes("auth")) {
    return createErrorResponse(
      ERROR_MESSAGES.UNAUTHORIZED,
      HTTP_STATUS.UNAUTHORIZED
    );
  }

  // Authorization errors
  if (message.includes("forbidden") || message.includes("access denied")) {
    return createErrorResponse(ERROR_MESSAGES.FORBIDDEN, HTTP_STATUS.FORBIDDEN);
  }

  // Validation errors
  if (
    message.includes("validation") ||
    message.includes("invalid") ||
    message.includes("required") ||
    message.includes("schema")
  ) {
    return createErrorResponse(
      error.message, // Use specific validation message
      HTTP_STATUS.BAD_REQUEST
    );
  }

  // Rate limiting errors
  if (message.includes("rate limit") || message.includes("too many requests")) {
    return createErrorResponse(
      ERROR_MESSAGES.RATE_LIMITED,
      HTTP_STATUS.RATE_LIMITED
    );
  }

  // Timeout errors
  if (message.includes("timeout") || message.includes("timed out")) {
    return createErrorResponse(
      ERROR_MESSAGES.TIMEOUT,
      HTTP_STATUS.GATEWAY_TIMEOUT
    );
  }

  // External service errors
  if (
    message.includes("fetch") ||
    message.includes("network") ||
    message.includes("external") ||
    message.includes("api")
  ) {
    return createErrorResponse(
      ERROR_MESSAGES.EXTERNAL_SERVICE_ERROR,
      HTTP_STATUS.BAD_GATEWAY
    );
  }

  // Not found errors
  if (message.includes("not found") || message.includes("does not exist")) {
    return createErrorResponse(ERROR_MESSAGES.NOT_FOUND, HTTP_STATUS.NOT_FOUND);
  }

  // Default to internal server error
  return createErrorResponse(
    ERROR_MESSAGES.INTERNAL_ERROR,
    HTTP_STATUS.INTERNAL_SERVER_ERROR
  );
}

/**
 * Creates a standardized error response
 */
function createErrorResponse(
  message: string,
  status: number,
  additionalData: Record<string, unknown> = {}
): NextResponse {
  const response = {
    error: message,
    status,
    timestamp: new Date().toISOString(),
    ...additionalData,
  };

  return NextResponse.json(response, { status });
}

/**
 * Extracts client IP from request
 */
function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}

/**
 * Generates a unique request ID for tracking
 */
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Utility for handling async operations with proper error handling
 */
export async function safeAsyncOperation<T>(
  operation: () => Promise<T>,
  context: string,
  timeoutMs: number = 10000
): Promise<T> {
  try {
    return await withTimeout(operation(), timeoutMs, `${context} timeout`);
  } catch (error) {
    const err = error instanceof Error ? error : new Error(String(error));
    reportError(err, { additionalData: { context } });
    throw err;
  }
}

/**
 * Middleware for adding error handling to existing API routes
 */
export function withStandardErrorHandling(handler: ApiHandler) {
  return withApiErrorHandling(handler, {
    timeoutMs: 30000,
    customErrorHandler: (error, request) => {
      // Log all errors for monitoring
      debugLog.error(
        "Unhandled API error",
        {
          service: "api-error-handler",
          operation: "unhandled-error",
        },
        {
          method: request.method,
          url: request.url,
          error: error.message,
          stack: error.stack,
        }
      );

      return null; // Use default error handling
    },
  });
}

// Export commonly used utilities
export { withTimeout, reportError };
