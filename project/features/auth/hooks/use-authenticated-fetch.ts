import { useCallback } from "react";
import { useAuth } from "@/features/auth/components/firebase-provider";
import { TimeService } from "@/shared/services/timezone/TimeService";
import {
  authenticatedFetch as authFetch,
  authenticatedFetchJson as authFetchJson,
} from "@/shared/services/api/authenticated-fetch";

/**
 * Hook that provides authenticated fetch functions for React components
 * Uses the centralized authenticated-fetch service with built-in retry logic
 */
export function useAuthenticatedFetch() {
  const { user } = useAuth();

  const authenticatedFetch = useCallback(
    async (url: string, options: RequestInit = {}): Promise<Response> => {
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Add timezone header to options
      const headers = {
        ...options.headers,
        "x-timezone": TimeService.getBrowserTimezone(),
      } as Record<string, string>;

      return authFetch(url, {
        ...options,
        headers,
      });
    },
    [user]
  );

  const authenticatedFetchJson = useCallback(
    async <T = any>(url: string, options: RequestInit = {}): Promise<T> => {
      if (!user) {
        throw new Error("User not authenticated");
      }

      // Add timezone header to options
      const headers = {
        ...options.headers,
        "x-timezone": TimeService.getBrowserTimezone(),
      } as Record<string, string>;

      return authFetchJson<T>(url, {
        ...options,
        headers,
      });
    },
    [user]
  );

  return {
    authenticatedFetch,
    authenticatedFetchJson,
    isAuthenticated: !!user,
  };
}
