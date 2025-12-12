/**
 * Data Access Layer - Service Index
 *
 * Central export point for all database service functions.
 * Used by both Server Components and API routes.
 *
 * @example
 * ```typescript
 * import { getUsers, getOrders, getAnalyticsData } from '@/shared/services/db/services';
 *
 * // In Server Component
 * const users = await getUsers({ page: 1, limit: 50 });
 *
 * // In API Route
 * const orders = await getOrders({ page, limit });
 * ```
 */

// User service
export * from "./user-service";

// Order service
export * from "./order-service";

// Analytics service
export * from "./analytics-service";

// Calculator service
export * from "./calculator-service";

// Contact service
export * from "./contact-service";

// Subscription service
export * from "./subscription-service";
export type { CurrentSubscription } from "./subscription-service";
