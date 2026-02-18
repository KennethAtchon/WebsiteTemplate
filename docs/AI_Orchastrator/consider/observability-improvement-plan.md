# Observability Improvement Plan

**Implementation status:** Phase 1–2 are implemented. The app exposes `GET /api/metrics` (Prometheus format), HTTP and error metrics, and DB/connection-pool metrics. See [Logging & Monitoring](../architecture/core/logging-monitoring.md#metrics-and-observability) and [Metrics and Analytics](./metrics-and-analytics.md) for Grafana Cloud setup.

---

## Summary

We have **structured logging** (DebugLogger, SystemLogger) and **in-memory error/DB metrics**, but no **exported metrics** or **time-series visibility**. That makes it hard to detect error spikes, latency degradation, or request-rate changes. This plan outlines how to add a metrics layer and improve observability without replacing existing logging.

**Related docs:** [Logging & Monitoring](../architecture/core/logging-monitoring.md), [Metrics and Analytics](./metrics-and-analytics.md), [Production Readiness](./production-readiness.md).

---

## 1. Current State

### What We Have

| Area | Current | Limitation |
|------|---------|------------|
| **Logging** | DebugLogger + SystemLogger; PII sanitization; structured context | Logs only; no aggregation by time or dimension. Hard to answer “are errors spiking?” |
| **Errors** | In-memory counts in `global-error-handler.ts` (unhandledRejections, uncaughtExceptions, errorsByCategory, errorsBySeverity) | No time windows; reset on restart; only exposed via `/api/health/error-monitoring` (pull, no history). |
| **DB** | Prisma middleware records query duration + connection pool metrics in memory (`prisma.ts`, `performance-monitor.ts`) | Used for slow-query logs and in-memory stats; not exported; no percentiles over time. |
| **API** | `api-error-wrapper` and route-level `debugLog` / error handling | No request count, latency, or error rate by route/method. |
| **Health** | `/api/health`, `/api/ready`, `/api/health/error-monitoring` | Good for liveness/readiness and a snapshot of errors; not a metrics backend. |
| **Client** | Web Vitals → GA4 + `/api/analytics/web-vitals` | RUM for LCP/FID/CLS; no server-side request/latency/error metrics. |

### What We’re Missing

- **Metrics export** – Counters, gauges, histograms that can be scraped or pushed (e.g. Prometheus, OTLP).
- **Time-windowed metrics** – Error rate in last 5m, p95 latency over time, request rate by route.
- **Alerting** – Notifications when error rate spikes, latency exceeds threshold, or critical services fail.
- **Single place for “request handled”** – One instrumentation point for HTTP method, path (or route label), status, duration so we can derive rate and error spike.

---

## 2. Goals

1. **Detect error spikes** – e.g. “errors in last 5 minutes” or “5xx rate by route” without scraping logs.
2. **Track latency** – p50/p95/p99 (or similar) for API and, where useful, DB.
3. **Track throughput** – Request rate (and optionally by route/method).
4. **Reuse existing data** – Expose or forward existing in-memory error/DB metrics where possible.
5. **Stay consistent with stack** – Prefer a small set of patterns (e.g. Prometheus + Grafana, or OTLP) as in [Metrics and Analytics](./metrics-and-analytics.md).

---

## 3. Proposed Metrics Layer

### 3.1 Metrics to Expose

- **HTTP**
  - `http_requests_total` – counter by method, path/route, status (e.g. 2xx, 4xx, 5xx).
  - `http_request_duration_seconds` – histogram by method, path/route (for latency percentiles).
- **Errors**
  - `errors_total` – counter by category and severity (align with `ErrorCategory` / `ErrorSeverity` in `global-error-handler.ts`).
  - `unhandled_rejections_total`, `uncaught_exceptions_total` – counters (already tracked in memory; expose as metrics).
- **Database**
  - `db_query_duration_seconds` – histogram by model and operation (success vs error).
  - `db_connection_pool_*` – gauges: active, idle, total (or equivalent from current connection monitoring).
- **Application**
  - `app_uptime_seconds` – gauge.
  - Optional: Redis latency/health gauges if we already measure them in `app-initialization.ts`.

### 3.2 Where to Instrument

| Metric | Where |
|--------|--------|
| HTTP count + duration | Single place: middleware or wrapper that runs for every API request. Ideal candidate: extend or call into a metrics helper from `api-error-wrapper.ts` (or Next.js middleware) so every route is covered without per-route code. |
| Errors (handled) | Where we already log: e.g. inside `reportError()` or the catch path in `api-error-wrapper` – increment `errors_total` (and optionally `http_requests_total` with 5xx). |
| Unhandled / uncaught | In `global-error-handler.ts`: when updating `errorMetrics`, also increment Prometheus (or OTLP) counters. |
| DB query duration | In Prisma middleware (`prisma.ts`): where we call `recordQueryMetric()`, also observe duration (and optionally success/error) into a histogram. |
| Connection pool | Where we call `recordConnectionPoolMetric()`: expose current values as gauges. |

### 3.3 Export Format and Backend

- **Option A (recommended for simplicity):** Prometheus text format at `GET /api/metrics` (or `/api/observability/metrics`), scraped by Grafana Cloud (or self-hosted Prometheus) as in [Metrics and Analytics](./metrics-and-analytics.md).
- **Option B:** Push via OpenTelemetry (OTLP) to a vendor that supports it (e.g. Grafana Cloud, Datadog, Honeycomb). Same metrics, different transport.
- Keep **one** client library in the app (e.g. `prom-client` for Option A) and a thin `metrics` module so the rest of the app only calls something like `metrics.incrementCounter()`, `metrics.observeDuration()`.

---

## 4. Implementation Phases

### Phase 1: Metrics API and HTTP + Error Metrics (MVP)

**Goal:** Expose a metrics endpoint and add request + error metrics so we can see “errors in last 5m” and “request rate / latency” in a dashboard.

1. **Add metrics dependency and module**
   - Add `prom-client` (or chosen client).
   - Create `project/shared/services/observability/metrics.ts` (or `metrics/`):
     - Singleton registry.
     - Counters: `http_requests_total`, `errors_total`, `unhandled_rejections_total`, `uncaught_exceptions_total`.
     - Histogram: `http_request_duration_seconds`.
     - Gauge: `app_uptime_seconds` (updated on scrape or on a timer).
2. **Implement `GET /api/metrics`**
   - Server-only route that returns `Content-Type: text/plain; charset=utf-8` with Prometheus exposition format.
   - Protect route (e.g. admin-only or internal network or bearer token) so it’s not public.
   - Use `envUtil`: e.g. `METRICS_ENABLED` to gate registration and endpoint behavior.
3. **Instrument HTTP requests**
   - In the same path that runs for every API request (e.g. inside `withStandardErrorHandling` / `api-error-wrapper` or Next.js middleware):
     - Before handler: record start time.
     - On response: increment `http_requests_total` with labels method, route (or path), status group (2xx/4xx/5xx); observe `http_request_duration_seconds`.
   - Prefer a small set of route labels (e.g. `/api/customer/:path*` → `route="/api/customer"`) to avoid high cardinality.
4. **Instrument errors**
   - In `reportError()` (or the shared catch path that reports errors): increment `errors_total` with category and severity from existing classification.
   - In `global-error-handler.ts`: when incrementing `unhandledRejections` / `uncaughtExceptions`, also increment the corresponding Prometheus counters.
5. **Document**
   - Update [Logging & Monitoring](../architecture/core/logging-monitoring.md): add “Metrics” subsection and link to this plan and to `consider/metrics-and-analytics.md`.
   - Add env vars to `envUtil.ts`: e.g. `METRICS_ENABLED`, and any URL/token for push if used later.

**Outcome:** Scraper can hit `/api/metrics` and get request count, latency, and error counts. Dashboards can show error spike (e.g. rate of `errors_total` or 5xx in last 5m).

### Phase 2: Database and Connection Pool Metrics

**Goal:** Add DB and pool metrics to the same endpoint so we can correlate latency and pool usage with errors.

1. **DB query duration**
   - In `prisma.ts` where `recordQueryMetric()` is called, also call a metrics helper to observe duration (e.g. `db_query_duration_seconds`) with labels model, operation, and status (ok/error).
2. **Connection pool**
   - Where `recordConnectionPoolMetric()` runs, set gauges: e.g. `db_connection_pool_active`, `db_connection_pool_idle`, `db_connection_pool_max`.
3. **Optional: Redis**
   - If we already have Redis health/latency in `app-initialization.ts`, expose them as gauges (e.g. `redis_latency_ms`, `redis_connected`).

**Outcome:** Same `/api/metrics` endpoint includes DB and pool metrics; dashboards can show slow queries and pool exhaustion.

### Phase 3: Dashboards and Alerting

**Goal:** Use the metrics to see trends and get notified on anomalies.

1. **Dashboards**
   - In Grafana (or chosen backend): create panels for:
     - Error rate (e.g. `rate(errors_total[5m])`) and by category/severity.
     - HTTP request rate and latency (p50, p95, p99 from `http_request_duration_seconds`).
     - 5xx rate by route if cardinality allows.
     - DB query duration and connection pool usage.
2. **Alerting**
   - Define rules (e.g. in Grafana or Prometheus):
     - Error rate above threshold (e.g. > 1% of requests or > N/min).
     - p95 latency above threshold (e.g. > 2s).
     - Unhandled rejections or uncaught exceptions > 0 in a window.
     - DB pool usage above threshold (e.g. > 80%).
   - Wire alerts to a channel (email, Slack, PagerDuty) as in [Metrics and Analytics](./metrics-and-analytics.md).

### Phase 4 (Optional): Time-Windowed Aggregates and Retention

- If the backend supports it (e.g. Prometheus recording rules or Grafana Cloud), add pre-aggregated series (e.g. “errors in last 5m”) so dashboards and alerts stay fast.
- If we need longer retention than the default, configure it in the metrics backend; keep cardinality low so retention stays affordable.

---

## 5. Design Decisions

- **Logs vs metrics:** Keep using logs for debugging and audit; use metrics for rates, percentiles, and alerts. Do not try to derive metrics from log search in production if we can instrument once.
- **Cardinality:** Limit label values (e.g. route groups, status buckets) to avoid explosion of time series.
- **Security:** Do not expose `/api/metrics` publicly; restrict by auth or network.
- **Existing code:** Prefer a single metrics module that existing code (error handler, Prisma middleware, API wrapper) calls into, rather than changing many call sites to a new API.
- **Consistency:** Align metric names and labels with [Metrics and Analytics](./metrics-and-analytics.md) (e.g. Prometheus naming: `_total` for counters, `_seconds` for duration).

---

## 6. Success Criteria

- We can answer in a dashboard (without log search):
  - “Is the error rate elevated in the last 5/15/60 minutes?”
  - “Which route or category is driving errors?”
  - “What is p95 latency for API (and optionally DB)?”
  - “Are unhandled rejections or uncaught exceptions occurring?”
- Alerts fire when error rate or latency exceeds defined thresholds.
- Logging remains the primary tool for debugging and audit; metrics complement it for trends and alerting.

---

## 7. Checklist (for implementation)

- [x] Add `prom-client` and create `shared/services/observability/metrics.ts`.
- [x] Implement `GET /api/metrics` with optional `METRICS_SECRET` bearer token and `METRICS_ENABLED`.
- [x] Instrument HTTP: request count + duration in `withApiProtection` (api-route-protection.ts).
- [x] Instrument errors: `structureError` + global error handlers → counters.
- [x] Instrument DB: Prisma middleware → histogram; connection pool → gauges.
- [x] Add `METRICS_ENABLED` and `METRICS_SECRET` to `envUtil.ts` and document in logging-monitoring.md.
- [ ] Set up scraper (e.g. Grafana Cloud) and basic dashboard (adopter).
- [ ] Add alert rules and notification channel (adopter).
- [ ] Update Production Readiness checklist for “Application metrics collection” and “Real-time alerting” when dashboards/alerts are in place.

---

*Last updated: February 2026*
