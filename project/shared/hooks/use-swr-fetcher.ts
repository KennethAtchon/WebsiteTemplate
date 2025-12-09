/**
 * SWR Fetcher Hook
 *
 * Provides a fetcher function for SWR that integrates with:
 * - authenticatedFetchJson (handles auth, CSRF, timezone headers)
 * - TimeService for timezone headers
 *
 * Note: Authentication is checked by authenticatedFetchJson using auth.currentUser directly.
 * The SWR key should be null when user is not authenticated to prevent unnecessary fetches.
 *
 * @example
 * const fetcher = useSWRFetcher();
 * const { data, error, isLoading } = useSWR(
 *   user ? "/api/users/me" : null,
 *   fetcher
 * );
 */

import { useCallback } from "react";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { TimeService } from "@/shared/services/timezone/TimeService";

/**
 * SWR fetcher function type
 */
export type SWRFetcher<T = unknown> = (url: string) => Promise<T>;

/**
 * Hook that returns an SWR-compatible fetcher function
 * Automatically includes authentication and timezone headers
 *
 * Authentication is handled by authenticatedFetchJson which checks auth.currentUser directly,
 * eliminating race conditions between React state and Firebase auth state.
 *
 * @returns Fetcher function for use with useSWR
 */
export function useSWRFetcher<T = unknown>(): SWRFetcher<T> {
  const fetcher = useCallback(
    async (url: string): Promise<T> => {
      // authenticatedFetchJson already handles:
      // - Authentication check (auth.currentUser - source of truth)
      // - Firebase auth token
      // - CSRF tokens for mutations
      // - Session ID
      // - Timezone headers (via add-timezone-header utility)
      return authenticatedFetchJson<T>(url, {
        headers: {
          "x-timezone": TimeService.getBrowserTimezone(),
        },
      });
    },
    []
  );

  return fetcher;
}
