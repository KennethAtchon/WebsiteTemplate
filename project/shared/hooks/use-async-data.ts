/**
 * useAsyncData Hook
 *
 * Generic hook for managing async data fetching with loading and error states.
 * Reduces boilerplate across components that fetch data.
 *
 * @example
 * const { data, loading, error, refetch } = useAsyncData(
 *   () => authenticatedFetchJson<UserData>('/api/user'),
 *   [userId]
 * );
 */

import { useState, useEffect, useCallback, useRef } from "react";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { debugLog } from "@/shared/utils/debug";

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export interface UseAsyncDataOptions {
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

const DEFAULT_OPTIONS: Required<UseAsyncDataOptions> = {
  immediate: true,
  formatError: (error) =>
    error instanceof Error ? error.message : "Unknown error occurred",
  serviceName: "use-async-data",
  enableLogging: true,
};

/**
 * Hook for managing async data fetching
 *
 * @param fetcher - Function that returns a promise with the data
 * @param dependencies - Array of dependencies that trigger refetch
 * @param options - Configuration options
 */
export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  dependencies: React.DependencyList = [],
  options: UseAsyncDataOptions = {}
): AsyncState<T> & {
  refetch: () => Promise<void>;
  reset: () => void;
} {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: opts.immediate,
    error: null,
  });

  const isMountedRef = useRef(true);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchData = useCallback(async () => {
    // Cancel previous request if still pending
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const data = await fetcher();

      // Check if component is still mounted and request wasn't aborted
      if (!isMountedRef.current || signal.aborted) {
        return;
      }

      if (opts.enableLogging) {
        debugLog.info(`Successfully fetched ${opts.serviceName} data`, {
          service: opts.serviceName,
          operation: "fetch",
        });
      }

      setState({
        data,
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
          `Failed to fetch ${opts.serviceName} data`,
          {
            service: opts.serviceName,
            operation: "fetch",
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
  }, [fetcher, opts.serviceName, opts.formatError, opts.enableLogging]);

  const refetch = useCallback(async () => {
    await fetchData();
  }, [fetchData]);

  const reset = useCallback(() => {
    setState({
      data: null,
      loading: false,
      error: null,
    });
  }, []);

  useEffect(() => {
    isMountedRef.current = true;

    if (opts.immediate) {
      fetchData();
    }

    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);

  return {
    ...state,
    refetch,
    reset,
  };
}
