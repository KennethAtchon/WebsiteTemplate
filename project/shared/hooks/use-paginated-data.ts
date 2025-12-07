/**
 * usePaginatedData Hook
 *
 * Hook for managing paginated data fetching with loading, error, and pagination states.
 * Now powered by SWR for automatic caching, deduplication, and background revalidation.
 *
 * @example
 * // Simple usage with URL builder
 * const { data, loading, error, pagination, fetchPage } = usePaginatedData(
 *   (page, limit) => `/api/items?page=${page}&limit=${limit}`,
 *   { page: 1, limit: 20 }
 * );
 *
 * @example
 * // With response transformer for different API formats
 * const { data, loading, error, pagination, fetchPage } = usePaginatedData(
 *   (page, limit) => `/api/orders?page=${page}&limit=${limit}`,
 *   {
 *     page: 1,
 *     limit: 20,
 *     transformResponse: (response) => ({
 *       data: response.orders || [],
 *       pagination: response.pagination,
 *     }),
 *   }
 * );
 */

import { useState, useCallback, useMemo } from "react";
import useSWR from "swr";
import { useApp } from "@/shared/contexts/app-context";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { debugLog } from "@/shared/utils/debug";

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationInfo;
}

export interface UsePaginatedDataOptions {
  /**
   * Initial page number
   * @default 1
   */
  initialPage?: number;
  /**
   * Items per page
   * @default 20
   */
  initialLimit?: number;
  /**
   * Whether to fetch data immediately on mount
   * @default true
   */
  immediate?: boolean;
  /**
   * Custom error message formatter
   */
  formatError?: (error: unknown) => string;
  /**
   * Service name for logging
   */
  serviceName?: string;
  /**
   * Whether to log fetch operations
   * @default true
   */
  enableLogging?: boolean;
  /**
   * Transform the API response to match PaginatedResponse format
   * Useful when API returns different structure (e.g., { orders: [], pagination: {} })
   */
  transformResponse?: (response: unknown) => PaginatedResponse<unknown>;
}

const DEFAULT_OPTIONS: Required<
  Omit<UsePaginatedDataOptions, "formatError" | "transformResponse">
> = {
  initialPage: 1,
  initialLimit: 20,
  immediate: true,
  serviceName: "use-paginated-data",
  enableLogging: true,
};

export interface PaginatedState<T> {
  data: T[];
  loading: boolean;
  error: string | null;
  pagination: PaginationInfo | null;
}

/**
 * Hook for managing paginated data fetching with SWR
 *
 * @param urlBuilder - Function that builds the API URL from page and limit
 * @param options - Configuration options
 */
export function usePaginatedData<T>(
  urlBuilder: (page: number, limit: number) => string,
  options: UsePaginatedDataOptions = {}
): PaginatedState<T> & {
  fetchPage: (page: number) => Promise<void>;
  fetchNext: () => Promise<void>;
  fetchPrevious: () => Promise<void>;
  refetch: () => Promise<void>;
  reset: () => void;
} {
  const opts = {
    ...DEFAULT_OPTIONS,
    formatError: (error: unknown) =>
      error instanceof Error ? error.message : "Unknown error occurred",
    ...options,
  };

  const { user, authLoading } = useApp();

  // Page state management
  const [currentPage, setCurrentPage] = useState(opts.initialPage);
  const currentLimit = opts.initialLimit;

  // Build SWR key from URL builder
  const swrKey = useMemo(() => {
    if (!opts.immediate || authLoading || !user) {
      return null;
    }

    return urlBuilder(currentPage, currentLimit);
  }, [
    currentPage,
    currentLimit,
    opts.immediate,
    authLoading,
    user,
    urlBuilder,
  ]);

  // Create a fetcher that handles the paginated response format
  // Destructure opts properties to satisfy React Compiler memoization
  const { serviceName, enableLogging, transformResponse } = opts;
  const paginatedFetcher = useCallback(
    async (url: string): Promise<PaginatedResponse<T>> => {
      if (enableLogging) {
        debugLog.info(`Fetching ${serviceName} page ${currentPage}`, {
          service: serviceName,
          operation: "fetch-page",
          page: currentPage,
          limit: currentLimit,
          url,
        });
      }

      // Fetch the data - authenticatedFetchJson auto-unwraps { data: ... } responses
      const rawResponse = await authenticatedFetchJson<unknown>(url);

      // Transform response if transformer provided, otherwise assume it's already in the right format
      let response: PaginatedResponse<T>;
      if (transformResponse) {
        response = transformResponse(rawResponse) as PaginatedResponse<T>;
      } else {
        // Assume response is already in PaginatedResponse format
        response = rawResponse as PaginatedResponse<T>;
      }

      if (enableLogging) {
        debugLog.info(
          `Successfully fetched ${serviceName} page ${currentPage}`,
          {
            service: serviceName,
            operation: "fetch-page",
            page: currentPage,
            limit: currentLimit,
            itemCount: response?.data?.length || 0,
          }
        );
      }

      return response;
    },
    [currentPage, currentLimit, serviceName, enableLogging, transformResponse]
  );

  // Use SWR for data fetching with caching
  const {
    data: response,
    error,
    isLoading,
    mutate,
  } = useSWR<PaginatedResponse<T>>(swrKey, paginatedFetcher, {
    // Only fetch if immediate is true and user is authenticated
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    dedupingInterval: 2000,
    onError: (err) => {
      if (opts.enableLogging) {
        debugLog.error(
          `Failed to fetch ${opts.serviceName} page ${currentPage}`,
          {
            service: opts.serviceName,
            operation: "fetch-page",
            page: currentPage,
          },
          err
        );
      }
    },
  });

  // Extract data and pagination from response
  const data = response?.data || [];
  const pagination = response?.pagination || null;

  // Format error message
  const errorMessage = error ? opts.formatError(error) : null;

  // Navigation functions
  const fetchPage = useCallback(async (page: number) => {
    setCurrentPage(page);
    // SWR will automatically refetch when the key changes
  }, []);

  const fetchNext = useCallback(async () => {
    if (pagination?.hasMore) {
      await fetchPage(currentPage + 1);
    }
  }, [pagination, currentPage, fetchPage]);

  const fetchPrevious = useCallback(async () => {
    if (currentPage > 1) {
      await fetchPage(currentPage - 1);
    }
  }, [currentPage, fetchPage]);

  const refetch = useCallback(async () => {
    await mutate();
  }, [mutate]);

  const reset = useCallback(() => {
    setCurrentPage(opts.initialPage);
    // Clear SWR cache for this key
    mutate(undefined, { revalidate: false });
  }, [opts.initialPage, mutate]);

  return {
    data,
    loading: isLoading,
    error: errorMessage,
    pagination,
    fetchPage,
    fetchNext,
    fetchPrevious,
    refetch,
    reset,
  };
}
