/**
 * Portal Link Hook
 *
 * Fetches and caches Stripe Customer Portal link using SWR.
 * Automatically handles caching, deduplication, and revalidation.
 */

import useSWR from "swr";
import { authenticatedFetchJson } from "@/shared/services/api/authenticated-fetch";
import { useApp } from "@/shared/contexts/app-context";

interface PortalLinkResponse {
  url: string;
}

/**
 * Hook to get Stripe Customer Portal link with automatic caching
 * 
 * @returns Portal URL, loading state, error, and refresh function
 * 
 * @example
 * ```tsx
 * const { portalUrl, isLoading, error } = usePortalLink();
 * 
 * if (portalUrl) {
 *   window.location.href = portalUrl;
 * }
 * ```
 */
export function usePortalLink() {
  const { user } = useApp();

  // SWR key - null when no user (won't fetch)
  const key = user ? "/api/subscriptions/portal-link" : null;

  // Custom fetcher for POST request
  const fetcher = async (): Promise<string> => {
    const response = await authenticatedFetchJson<PortalLinkResponse>(
      "/api/subscriptions/portal-link",
      {
        method: "POST",
      }
    );
    return response.url;
  };

  const { data: portalUrl, error, isLoading, mutate } = useSWR(
    key,
    fetcher,
    {
      // Cache for 5 minutes (portal links are typically valid for a while)
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 300000, // 5 minutes
      // Don't revalidate automatically - portal links are one-time use
      revalidateIfStale: false,
    }
  );

  return {
    portalUrl: portalUrl || null,
    isLoading,
    error,
    refresh: mutate, // Manual refresh if needed
  };
}
