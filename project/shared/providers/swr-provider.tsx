/**
 * SWR Provider
 *
 * Global configuration provider for SWR.
 * Provides default settings for all SWR hooks in the application.
 */

"use client";

import { SWRConfig } from "swr";
import { ReactNode } from "react";
import { debugLog } from "@/shared/utils/debug";

interface SWRProviderProps {
  children: ReactNode;
}

/**
 * Global SWR configuration
 */
const swrConfig = {
  // Revalidate on window focus (keeps data fresh)
  revalidateOnFocus: true,
  // Revalidate when network reconnects
  revalidateOnReconnect: true,
  // Dedupe requests within 2 seconds (multiple components = one request)
  dedupingInterval: 2000,
  // Don't automatically refetch on mount if data exists (stale-while-revalidate)
  revalidateIfStale: true,
  // Error retry configuration
  errorRetryCount: 2,
  errorRetryInterval: 1000,
  // Custom error handler for logging
  onError: (error: Error, key: string) => {
    debugLog.error(
      `SWR fetch error for key: ${key}`,
      { service: "swr", operation: "fetch" },
      error
    );
  },
  // Custom success handler for logging (optional, can be removed if too verbose)
  onSuccess: (data: unknown, key: string) => {
    debugLog.debug(
      `SWR fetch success for key: ${key}`,
      { service: "swr", operation: "fetch" },
      { key, hasData: !!data }
    );
  },
};

/**
 * SWR Provider component
 * Wraps the app to provide global SWR configuration
 */
export function SWRProvider({ children }: SWRProviderProps) {
  return <SWRConfig value={swrConfig}>{children}</SWRConfig>;
}
