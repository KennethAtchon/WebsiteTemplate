/**
 * usePaginatedData Hook
 *
 * Hook for managing paginated data fetching with loading, error, and pagination states.
 * Useful for list components that need pagination.
 *
 * @example
 * const { data, loading, error, pagination, fetchPage } = usePaginatedData(
 *   (page, limit) => authenticatedFetchJson(`/api/items?page=${page}&limit=${limit}`),
 *   { page: 1, limit: 20 }
 * );
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { authenticatedFetchJson as _authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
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
}

const DEFAULT_OPTIONS: Required<UsePaginatedDataOptions> = {
  initialPage: 1,
  initialLimit: 20,
  immediate: true,
  formatError: (error) =>
    error instanceof Error ? error.message : "Unknown error occurred",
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
 * Hook for managing paginated data fetching
 *
 * @param fetcher - Function that accepts page and limit, returns paginated response
 * @param options - Configuration options
 */
export function usePaginatedData<T>(
  fetcher: (page: number, limit: number) => Promise<PaginatedResponse<T>>,
  options: UsePaginatedDataOptions = {}
): PaginatedState<T> & {
  fetchPage: (page: number) => Promise<void>;
  fetchNext: () => Promise<void>;
  fetchPrevious: () => Promise<void>;
  refetch: () => Promise<void>;
  reset: () => void;
} {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const [state, setState] = useState<PaginatedState<T>>({
    data: [],
    loading: opts.immediate,
    error: null,
    pagination: null,
  });

  const currentPageRef = useRef(opts.initialPage);
  const currentLimitRef = useRef(opts.initialLimit);
  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchPage = useCallback(
    async (page: number) => {
      // Cancel previous request if still pending
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;

      currentPageRef.current = page;
      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const response = await fetcher(page, currentLimitRef.current);

        // Check if component is still mounted and request wasn't aborted
        if (!isMountedRef.current || signal.aborted) {
          return;
        }

        if (opts.enableLogging) {
          debugLog.info(
            `Successfully fetched ${opts.serviceName} page ${page}`,
            {
              service: opts.serviceName,
              operation: "fetch-page",
              page,
              limit: currentLimitRef.current,
            }
          );
        }

        setState({
          data: response.data,
          pagination: response.pagination,
          loading: false,
          error: null,
        });
      } catch (error) {
        // Ignore aborted requests
        if (signal.aborted || !isMountedRef.current) {
          return;
        }

        const errorMessage = opts.formatError(error);

        if (opts.enableLogging) {
          debugLog.error(
            `Failed to fetch ${opts.serviceName} page ${page}`,
            {
              service: opts.serviceName,
              operation: "fetch-page",
              page,
            },
            error
          );
        }

        setState((prev) => ({
          ...prev,
          loading: false,
          error: errorMessage,
        }));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fetcher, opts.serviceName, opts.formatError, opts.enableLogging]
  );

  const fetchNext = useCallback(async () => {
    if (state.pagination?.hasMore) {
      await fetchPage(currentPageRef.current + 1);
    }
  }, [state.pagination, fetchPage]);

  const fetchPrevious = useCallback(async () => {
    if (currentPageRef.current > 1) {
      await fetchPage(currentPageRef.current - 1);
    }
  }, [fetchPage]);

  const refetch = useCallback(async () => {
    await fetchPage(currentPageRef.current);
  }, [fetchPage]);

  const reset = useCallback(() => {
    currentPageRef.current = opts.initialPage;
    setState({
      data: [],
      loading: false,
      error: null,
      pagination: null,
    });
  }, [opts.initialPage]);

  // Initial fetch - moved to useEffect to avoid accessing refs during render
  useEffect(() => {
    if (opts.immediate && state.pagination === null && !state.loading) {
      // fetchPage uses refs, so it's safe to call in useEffect
      fetchPage(opts.initialPage);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.immediate, state.pagination, state.loading, opts.initialPage]);

  return {
    ...state,
    fetchPage,
    fetchNext,
    fetchPrevious,
    refetch,
    reset,
  };
}
