/**
 * Prometheus metrics for Grafana Cloud (or any Prometheus-compatible scraper).
 * Used for observability: request rate, latency, error spikes, DB and pool metrics.
 * Only runs server-side; METRICS_ENABLED gates collection and /api/metrics.
 */

import {
  Registry,
  Counter,
  Histogram,
  Gauge,
} from "prom-client";
import { METRICS_ENABLED } from "@/shared/utils/config/envUtil";

// Use a dedicated registry so we don't mix with default Node metrics
const registry = new Registry();

// -----------------------------------------------------------------------------
// HTTP
// -----------------------------------------------------------------------------
const httpRequestsTotal = new Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_class"] as const,
  registers: [registry],
});

const httpRequestDurationSeconds = new Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "route"] as const,
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [registry],
});

// -----------------------------------------------------------------------------
// Errors
// -----------------------------------------------------------------------------
const errorsTotal = new Counter({
  name: "errors_total",
  help: "Total number of reported errors",
  labelNames: ["category", "severity"] as const,
  registers: [registry],
});

const unhandledRejectionsTotal = new Counter({
  name: "unhandled_rejections_total",
  help: "Total number of unhandled promise rejections",
  registers: [registry],
});

const uncaughtExceptionsTotal = new Counter({
  name: "uncaught_exceptions_total",
  help: "Total number of uncaught exceptions",
  registers: [registry],
});

// -----------------------------------------------------------------------------
// Database
// -----------------------------------------------------------------------------
const dbQueryDurationSeconds = new Histogram({
  name: "db_query_duration_seconds",
  help: "Database query duration in seconds",
  labelNames: ["model", "operation", "status"] as const,
  buckets: [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5],
  registers: [registry],
});

const dbConnectionPoolActive = new Gauge({
  name: "db_connection_pool_active",
  help: "Number of active database connections",
  registers: [registry],
});

const dbConnectionPoolIdle = new Gauge({
  name: "db_connection_pool_idle",
  help: "Number of idle database connections",
  registers: [registry],
});

const dbConnectionPoolMax = new Gauge({
  name: "db_connection_pool_max",
  help: "Maximum database connections in pool",
  registers: [registry],
});

// -----------------------------------------------------------------------------
// Application
// -----------------------------------------------------------------------------
const appUptimeSeconds = new Gauge({
  name: "app_uptime_seconds",
  help: "Application uptime in seconds",
  registers: [registry],
});

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
/** Status class for low-cardinality labels: 2xx, 4xx, 5xx */
function statusClass(status: number): string {
  if (status >= 200 && status < 300) return "2xx";
  if (status >= 400 && status < 500) return "4xx";
  if (status >= 500 && status < 600) return "5xx";
  return "other";
}

/** Normalize pathname to a route label to limit cardinality (max 4 segments, collapse IDs). */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function normalizeRouteLabel(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean).slice(0, 4);
  const normalized = segments.map((seg) => {
    if (UUID_REGEX.test(seg) || /^\d+$/.test(seg)) return ":id";
    return seg;
  });
  return "/" + normalized.join("/");
}

// -----------------------------------------------------------------------------
// Public API (no-op when METRICS_ENABLED is false or in browser)
// -----------------------------------------------------------------------------
function serverOnly(): boolean {
  return typeof window === "undefined" && METRICS_ENABLED;
}

export function recordHttpRequest(
  method: string,
  route: string,
  status: number,
  durationMs: number
): void {
  if (!serverOnly()) return;
  const routeLabel = normalizeRouteLabel(route);
  const statusLabel = statusClass(status);
  httpRequestsTotal.labels(method, routeLabel, statusLabel).inc();
  httpRequestDurationSeconds
    .labels(method, routeLabel)
    .observe(durationMs / 1000);
}

export function recordError(category: string, severity: string): void {
  if (!serverOnly()) return;
  errorsTotal.labels(category, severity).inc();
}

export function recordUnhandledRejection(): void {
  if (!serverOnly()) return;
  unhandledRejectionsTotal.inc();
}

export function recordUncaughtException(): void {
  if (!serverOnly()) return;
  uncaughtExceptionsTotal.inc();
}

export function recordDbQuery(
  model: string,
  operation: string,
  durationMs: number,
  status: "ok" | "error"
): void {
  if (!serverOnly()) return;
  dbQueryDurationSeconds
    .labels(model, operation, status)
    .observe(durationMs / 1000);
}

export function recordConnectionPool(
  active: number,
  idle: number,
  max: number
): void {
  if (!serverOnly()) return;
  dbConnectionPoolActive.set(active);
  dbConnectionPoolIdle.set(idle);
  dbConnectionPoolMax.set(max);
}

/** Call before generating /api/metrics output to set uptime. */
export function setUptimeSeconds(seconds: number): void {
  if (!serverOnly()) return;
  appUptimeSeconds.set(seconds);
}

/** Returns Prometheus text format for GET /api/metrics. */
export async function getMetricsContent(): Promise<string> {
  if (!serverOnly()) return "";
  setUptimeSeconds(process.uptime());
  return registry.metrics();
}

export function isMetricsEnabled(): boolean {
  return typeof window === "undefined" && METRICS_ENABLED;
}

export { registry };
