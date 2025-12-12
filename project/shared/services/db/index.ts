/**
 * Database Services - Main Export
 *
 * Re-exports all database services and utilities.
 *
 * @example
 * ```typescript
 * import { getUsers, getOrders, prisma } from '@/shared/services/db';
 * ```
 */

// Re-export all services
export * from "./services";

// Re-export prisma client
export { prisma } from "./prisma";
