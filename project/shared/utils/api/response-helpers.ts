/**
 * API Response Helpers
 *
 * Utilities for creating standardized API responses.
 * Ensures consistency across all API routes.
 */

import { NextResponse } from "next/server";

/**
 * Standard API response structure
 */
export interface ApiResponse<T> {
  data: T;
  meta?: {
    timestamp: string;
    [key: string]: unknown;
  };
}

/**
 * Standard API error response structure
 */
export interface ApiError {
  error: string;
  code?: string;
  details?: unknown;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

/**
 * Paginated response structure
 */
export interface PaginatedApiResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

/**
 * Create a successful API response
 *
 * @param data - The response data
 * @param meta - Optional metadata
 * @param status - HTTP status code (default: 200)
 */
export function createSuccessResponse<T>(
  data: T,
  meta?: Record<string, unknown>,
  status: number = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      data,
      ...(meta && { meta: { ...meta, timestamp: new Date().toISOString() } }),
    },
    { status }
  );
}

/**
 * Create a paginated API response
 *
 * @param data - Array of items
 * @param page - Current page number
 * @param limit - Items per page
 * @param total - Total number of items
 * @param status - HTTP status code (default: 200)
 */
export function createPaginatedResponse<T>(
  data: T[],
  page: number,
  limit: number,
  total: number,
  status: number = 200
): NextResponse<PaginatedApiResponse<T>> {
  const totalPages = Math.ceil(total / limit);
  const skip = (page - 1) * limit;

  return NextResponse.json(
    {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasMore: skip + data.length < total,
      },
    },
    { status }
  );
}

/**
 * Create an error API response
 *
 * @param message - Error message
 * @param status - HTTP status code (default: 500)
 * @param code - Optional error code
 * @param details - Optional error details
 */
export function createErrorResponse(
  message: string,
  status: number = 500,
  code?: string,
  details?: unknown
): NextResponse<ApiError> {
  return NextResponse.json(
    {
      error: message,
      ...(code && { code }),
      ...(details && { details }),
    },
    { status }
  );
}

/**
 * Create a 400 Bad Request response
 */
export function createBadRequestResponse(
  message: string = "Bad Request",
  details?: unknown
): NextResponse<ApiError> {
  return createErrorResponse(message, 400, "BAD_REQUEST", details);
}

/**
 * Create a 401 Unauthorized response
 */
export function createUnauthorizedResponse(
  message: string = "Unauthorized"
): NextResponse<ApiError> {
  return createErrorResponse(message, 401, "UNAUTHORIZED");
}

/**
 * Create a 403 Forbidden response
 */
export function createForbiddenResponse(
  message: string = "Forbidden"
): NextResponse<ApiError> {
  return createErrorResponse(message, 403, "FORBIDDEN");
}

/**
 * Create a 404 Not Found response
 */
export function createNotFoundResponse(
  message: string = "Not Found"
): NextResponse<ApiError> {
  return createErrorResponse(message, 404, "NOT_FOUND");
}

/**
 * Create a 500 Internal Server Error response
 */
export function createInternalErrorResponse(
  message: string = "Internal Server Error",
  details?: unknown
): NextResponse<ApiError> {
  return createErrorResponse(message, 500, "INTERNAL_ERROR", details);
}
