/**
 * SWR Fetcher Hook
 *
 * Provides a fetcher function for SWR that integrates with:
 * - authenticatedFetchJson (handles auth, CSRF, timezone headers)
 * - useApp() for authentication state
 * - TimeService for timezone headers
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
import { useApp } from "@/shared/contexts/app-context";
import { TimeService } from "@/shared/services/timezone/TimeService";

/**
 * SWR fetcher function type
 */
export type SWRFetcher<T = unknown> = (url: string) => Promise<T>;

/**
 * Hook that returns an SWR-compatible fetcher function
 * Automatically includes authentication and timezone headers
 *
 * @returns Fetcher function for use with useSWR
 */
export function useSWRFetcher<T = unknown>(): SWRFetcher<T> {
  const { user } = useApp();

  const fetcher = useCallback(
    async (url: string): Promise<T> => {
      if (!user) {
        throw new Error("User not authenticated");
      }

      // authenticatedFetchJson already handles:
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
    [user]
  );

  return fetcher;
}
