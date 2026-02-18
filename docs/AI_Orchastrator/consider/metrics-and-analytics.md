# Metrics and Analytics Implementation Plan

## Executive Summary

This document outlines strategies for implementing comprehensive metrics and analytics for CalcPro, considering the current Railway deployment (which provides logs but not metrics) and the existing Firebase infrastructure. The plan covers both technical metrics (performance, errors, infrastructure) and user analytics (behavior, conversions, feature usage).

**Current State:**
- ✅ Railway provides built-in logs
- ✅ Firebase infrastructure already in place
- ❌ No metrics collection system
- ❌ No user analytics tracking

**Goal:**
Implement a comprehensive observability stack that provides:
1. **Technical Metrics** - Performance, errors, infrastructure health
2. **User Analytics** - Behavior tracking, conversion funnels, feature usage
3. **Business Metrics** - Subscription conversions, revenue, user engagement

---

## 1. Metrics for Railway Deployment

### Current Situation

Railway provides:
- ✅ **Logs** - Application logs, error logs, build logs
- ❌ **Metrics** - No built-in metrics collection or dashboards
- ❌ **APM** - No Application Performance Monitoring

### Recommended Solutions

#### Option 1: Custom Metrics Endpoint + External Service (Recommended)

**Approach:**
- Create a `/api/metrics` endpoint that exposes metrics in Prometheus format
- Use an external service to scrape and visualize metrics

**Pros:**
- Works with any deployment platform
- Industry-standard Prometheus format
- Flexible visualization options
- Can integrate with multiple services

**Cons:**
- Requires external service setup
- Additional cost (though many have free tiers)

**Recommended Services:**

1. **Grafana Cloud** (Recommended)
   - Free tier: 10k series, 50GB logs, 14-day retention
   - Easy Prometheus integration
   - Beautiful dashboards
   - Alerting included
   - **Cost:** Free for small apps, $8/month for starter plan

2. **Datadog**
   - Free tier: 1-day metric retention, 1 host
   - Excellent APM features
   - Built-in integrations
   - **Cost:** Free tier limited, $15/month per host

3. **New Relic**
   - Free tier: 100GB/month data, 1 user
   - Good APM and error tracking
   - **Cost:** Free tier available, $25/month for paid

**Implementation Steps:**
1. ~~Install `prom-client` package~~ ✅ Done: `bun add prom-client`
2. ~~Create `/api/metrics` route~~ ✅ Done: `GET /api/metrics` in `project/app/api/metrics/route.ts`
3. Set up Grafana Cloud (or alternative) account
4. Configure your host to allow scraping (see **Grafana Cloud: Scraping This App** below)
5. Create dashboards for key metrics

**Grafana Cloud: Scraping This App**

The app exposes Prometheus-format metrics at `GET /api/metrics`. To scrape with Grafana Cloud:

1. **Environment:** Set `METRICS_SECRET` to a long random string (e.g. `openssl rand -hex 32`). In production, set `METRICS_ENABLED=true` (default when `APP_ENV=production`).
2. **Scrape URL:** Your app’s public base URL + `/api/metrics`, e.g. `https://your-app.up.railway.app/api/metrics`.
3. **Authentication:** In Grafana Cloud → Prometheus → Add data source (or Configure → Remote Write / Scrape), set the scrape URL and add an HTTP header: `Authorization: Bearer <METRICS_SECRET>`.
4. **Scrape interval:** 15–60 seconds is typical. Grafana Cloud will store the metrics; create dashboards and alerts from there.

If your app is not publicly reachable, use [Grafana Agent](https://grafana.com/docs/grafana-cloud/data-configuration/agent/) or push gateway in your network to scrape and forward.

**Metrics to Track (implemented in this template):**
- `http_requests_total` – counter by method, route, status_class (2xx/4xx/5xx)
- `http_request_duration_seconds` – histogram by method, route
- `errors_total` – counter by category, severity
- `unhandled_rejections_total`, `uncaught_exceptions_total` – counters
- `db_query_duration_seconds` – histogram by model, operation, status
- `db_connection_pool_active`, `db_connection_pool_idle`, `db_connection_pool_max` – gauges
- `app_uptime_seconds` – gauge

**Optional (add as needed):** Redis latency/health gauges, active users, subscription conversion counters.

#### Option 2: Application Performance Monitoring (APM)

**Recommended: Sentry** (Best for error tracking + performance)

**Pros:**
- Free tier: 5k errors/month, performance monitoring
- Excellent error tracking with stack traces
- Performance monitoring included
- Source maps support
- Release tracking
- **Cost:** Free tier generous, $26/month for team plan

**Features:**
- Error tracking with full context
- Performance monitoring (transaction tracing)
- Release tracking
- User feedback
- Breadcrumbs for debugging

**Implementation:**
- Install `@sentry/nextjs` package
- Configure in `next.config.ts`
- Add error boundaries
- Track custom events

#### Option 3: Custom Metrics with Time-Series Database

**Approach:**
- Use InfluxDB or TimescaleDB (PostgreSQL extension)
- Send custom metrics from application
- Build dashboards with Grafana

**Pros:**
- Full control over data
- Can store business metrics alongside technical metrics
- No external service dependency

**Cons:**
- Requires database setup and management
- More complex to implement
- Need to manage Grafana separately

**When to Use:**
- If you need to store business metrics long-term
- If you want complete data ownership
- If you're already using PostgreSQL (TimescaleDB is an extension)

---

## 2. Firebase Analytics

### Overview

Firebase Analytics is a free, unlimited analytics solution that integrates seamlessly with Firebase Auth and other Firebase services.

### Pros

✅ **Free** - No cost, unlimited events
✅ **Firebase Integration** - Automatic user tracking with Firebase Auth
✅ **Real-time Dashboard** - See events as they happen
✅ **Custom Events** - Track any user action
✅ **Conversion Tracking** - Track signup → subscription funnel
✅ **Audience Segmentation** - Create user segments
✅ **A/B Testing** - Built-in experimentation
✅ **Easy Setup** - Already have Firebase configured

### Cons

⚠️ **Client-side Only** - No server-side metrics
⚠️ **Privacy Considerations** - May need GDPR consent banner
⚠️ **Less Detailed** - Not as granular as APM tools for performance
⚠️ **Google Dependency** - Data stored in Google's infrastructure

### Implementation

**Setup Steps:**
1. Enable Firebase Analytics in Firebase Console
2. Install `firebase` package (already installed)
3. Initialize Analytics in app
4. Add consent banner if required (GDPR/CCPA)
5. Track key events (signup, subscription, calculator usage)

**Key Events to Track:**
- `sign_up` - User registration
- `login` - User sign in
- `subscription_started` - Subscription purchase
- `subscription_cancelled` - Subscription cancellation
- `calculator_used` - Calculator calculation performed
- `checkout_started` - User starts checkout
- `checkout_completed` - Checkout completed
- `page_view` - Page views (automatic)
- `purchase` - Revenue tracking

**Custom Parameters:**
- `subscription_tier` - Which tier was purchased
- `calculator_type` - Which calculator was used
- `billing_cycle` - Monthly vs annual
- `trial_used` - Whether free trial was used

### Privacy & Compliance

**GDPR Considerations:**
- Firebase Analytics may require user consent in EU
- Consider implementing consent banner
- Document data collection in Privacy Policy
- Provide opt-out mechanism

**CCPA Considerations:**
- Similar consent requirements for California users
- Provide "Do Not Sell" option if applicable

---

## 3. Recommended Stack

### Primary Recommendation: Three-Tier Approach

#### Tier 1: Firebase Analytics (User Analytics)
**Purpose:** User behavior, conversions, feature usage
**Cost:** Free
**Setup:** Easy (already have Firebase)

**Tracks:**
- User actions and events
- Conversion funnels (signup → subscription)
- Feature usage patterns
- User demographics (if enabled)
- Revenue tracking

#### Tier 2: Sentry (Error Tracking + Performance)
**Purpose:** Technical errors, performance monitoring
**Cost:** Free tier (5k errors/month)
**Setup:** Moderate (install package, configure)

**Tracks:**
- Application errors with full context
- Performance issues (slow queries, API calls)
- Release tracking
- User feedback on errors
- Source maps for debugging

#### Tier 3: Custom Metrics Endpoint (Business Metrics)
**Purpose:** Business-specific metrics, infrastructure health
**Cost:** Free (if using Grafana Cloud free tier)
**Setup:** Moderate (create endpoint, set up Grafana)

**Tracks:**
- API response times
- Database query performance
- Redis cache hit/miss rates
- Subscription conversion rates
- Active user counts
- Revenue metrics

### Alternative: Simplified Two-Tier Approach

If you want to minimize setup:

1. **Firebase Analytics** - User analytics
2. **Sentry** - Errors + basic performance

This gives you 80% of the value with less setup.

---

## 4. Implementation Priority

### Phase 1: Quick Wins (Week 1)
**Priority: High**

1. **Firebase Analytics Setup**
   - Enable in Firebase Console
   - Initialize in app
   - Track key events (signup, subscription, calculator usage)
   - **Effort:** 2-4 hours
   - **Value:** High - immediate user insights

2. **Sentry Setup**
   - Install and configure
   - Add error boundaries
   - Track critical errors
   - **Effort:** 2-3 hours
   - **Value:** High - catch errors in production

### Phase 2: Metrics Infrastructure (Week 2-3)
**Priority: Medium**

3. **Custom Metrics Endpoint**
   - Install `prom-client`
   - Create `/api/metrics` route
   - Track basic metrics (request count, duration, errors)
   - **Effort:** 4-6 hours
   - **Value:** Medium - infrastructure visibility

4. **Grafana Cloud Setup**
   - Create account
   - Configure Prometheus scraping
   - Create basic dashboards
   - **Effort:** 2-3 hours
   - **Value:** Medium - visualization

### Phase 3: Advanced Metrics (Week 4+)
**Priority: Low**

5. **Business Metrics**
   - Track subscription conversions
   - Revenue metrics
   - User engagement metrics
   - **Effort:** 4-8 hours
   - **Value:** Low initially, high long-term

6. **Advanced Dashboards**
   - Create comprehensive dashboards
   - Set up alerts
   - Custom visualizations
   - **Effort:** Ongoing
   - **Value:** Medium - operational insights

---

## 5. Specific Metrics to Track

### Technical Metrics

**Application Performance:**
- HTTP request duration (p50, p95, p99)
- API endpoint response times
- Database query duration
- Redis operation duration
- Error rate by endpoint
- Request rate (requests per second)

**Infrastructure Health:**
- Database connection pool usage
- Redis memory usage
- Server CPU and memory usage
- Active connections
- Cache hit/miss rates

**Error Metrics:**
- Error count by type
- Error rate percentage
- Failed requests
- 4xx vs 5xx errors
- Critical errors requiring attention

### User Analytics (Firebase)

**User Behavior:**
- Daily/Monthly Active Users (DAU/MAU)
- User retention (Day 1, Day 7, Day 30)
- Session duration
- Pages per session
- Bounce rate

**Conversion Funnel:**
- Signup → Email verification
- Email verification → First calculator use
- First calculator use → Subscription checkout
- Checkout start → Checkout completion
- Free trial → Paid subscription

**Feature Usage:**
- Calculator usage by type
- Most popular calculators
- Feature adoption rates
- Subscription tier distribution

### Business Metrics

**Revenue:**
- Monthly Recurring Revenue (MRR)
- Annual Recurring Revenue (ARR)
- Revenue by subscription tier
- Average Revenue Per User (ARPU)
- Customer Lifetime Value (LTV)

**Subscriptions:**
- New subscriptions per day/week/month
- Subscription cancellations
- Subscription upgrades/downgrades
- Churn rate
- Trial conversion rate

**Engagement:**
- Active subscribers
- Calculator calculations per user
- Feature usage by tier
- User satisfaction (if tracking)

---

## 6. Cost Analysis

### Free Tier Options

**Firebase Analytics:**
- Cost: **Free** (unlimited)
- Best for: User analytics

**Sentry:**
- Cost: **Free** (5k errors/month, performance monitoring)
- Best for: Error tracking + performance

**Grafana Cloud:**
- Cost: **Free** (10k series, 50GB logs, 14-day retention)
- Best for: Metrics visualization

**Total Free Tier Cost: $0/month**

### Paid Options (When You Outgrow Free Tiers)

**Sentry Team Plan:**
- Cost: $26/month
- Includes: 50k errors/month, advanced features

**Grafana Cloud Starter:**
- Cost: $8/month
- Includes: 100k series, longer retention

**Datadog:**
- Cost: $15/month per host
- Includes: Full APM, logs, metrics

**Total Estimated Cost (when needed): $34-50/month**

---

## 7. Implementation Checklist

### Firebase Analytics
- [ ] Enable Firebase Analytics in Firebase Console
- [ ] Install/verify `firebase` package
- [ ] Initialize Analytics in app
- [ ] Add consent banner (if required for GDPR/CCPA)
- [ ] Track key events (signup, login, subscription, calculator usage)
- [ ] Set up conversion events
- [ ] Create custom dashboards in Firebase Console
- [ ] Document events in code comments

### Sentry
- [ ] Create Sentry account
- [ ] Install `@sentry/nextjs` package
- [ ] Configure Sentry in `next.config.ts`
- [ ] Add DSN to environment variables
- [ ] Add error boundaries to app
- [ ] Test error reporting
- [ ] Set up release tracking
- [ ] Configure alerts for critical errors

### Custom Metrics
- [ ] Install `prom-client` package
- [ ] Create `/api/metrics` route
- [ ] Add metrics collection middleware
- [ ] Track HTTP request metrics
- [ ] Track database query metrics
- [ ] Track Redis operation metrics
- [ ] Test metrics endpoint
- [ ] Document metrics in code

### Grafana Cloud
- [ ] Create Grafana Cloud account
- [ ] Set up Prometheus data source
- [ ] Configure Railway to expose metrics endpoint
- [ ] Set up scraping (or push metrics)
- [ ] Create basic dashboards
- [ ] Set up alerts
- [ ] Document dashboard access

---

## 8. Code Organization

### Recommended Structure

```
project/
├── shared/
│   ├── services/
│   │   ├── analytics/
│   │   │   ├── firebase-analytics.ts      # Firebase Analytics wrapper
│   │   │   ├── sentry-config.ts           # Sentry configuration
│   │   │   └── metrics-collector.ts       # Custom metrics collection
│   │   └── observability/
│   │       └── metrics-endpoint.ts         # /api/metrics route
```

### Environment Variables

Add to `envUtil.ts`:
- `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` - Firebase Analytics ID
- `SENTRY_DSN` - Sentry Data Source Name
- `SENTRY_ENVIRONMENT` - Environment (production, staging, development)
- `METRICS_ENABLED` - Enable/disable metrics collection

---

## 9. Best Practices

### Metrics Collection

1. **Don't Over-Instrument**
   - Track what matters, not everything
   - Focus on business-critical metrics first

2. **Use Consistent Naming**
   - Follow naming conventions (e.g., `event_name`, `metric_name`)
   - Document all custom events/metrics

3. **Respect User Privacy**
   - Don't track PII (personally identifiable information)
   - Implement consent banners where required
   - Allow opt-out mechanisms

4. **Monitor Costs**
   - Watch for unexpected spikes in metric volume
   - Set up billing alerts
   - Optimize metric collection if needed

### Error Tracking

1. **Categorize Errors**
   - Critical (immediate attention)
   - High (fix soon)
   - Medium (fix when possible)
   - Low (informational)

2. **Include Context**
   - User ID (if available)
   - Request ID
   - Environment
   - Release version

3. **Set Up Alerts**
   - Alert on critical errors
   - Alert on error rate spikes
   - Alert on new error types

### Analytics

1. **Track User Journey**
   - Signup → Verification → First Use → Subscription
   - Identify drop-off points
   - Optimize conversion funnel

2. **A/B Testing**
   - Use Firebase A/B testing for feature experiments
   - Test pricing pages, checkout flows
   - Measure impact of changes

3. **Regular Review**
   - Weekly review of key metrics
   - Monthly deep dive into analytics
   - Quarterly strategy review based on data

---

## 10. Monitoring and Alerts

### Critical Alerts

**Set up alerts for:**
- Error rate > 1% of requests
- P95 latency > 2 seconds
- Database connection failures
- Payment processing failures (Stripe webhook failures)
- Critical service outages (Firebase, Redis)
- Subscription conversion drop > 20%

### Recommended Alert Channels

- **Email** - For all alerts
- **Slack/Discord** - For critical alerts (if using team chat)
- **SMS/PagerDuty** - For critical production issues (if needed)

---

## 11. Dashboard Recommendations

### Firebase Analytics Dashboards

**User Overview:**
- Daily/Monthly Active Users
- User retention (cohort analysis)
- User demographics

**Conversion Funnel:**
- Signup → Verification → First Use → Subscription
- Conversion rates at each step
- Drop-off analysis

**Feature Usage:**
- Calculator usage by type
- Most popular features
- Feature adoption over time

### Sentry Dashboards

**Error Overview:**
- Error count by type
- Error rate trends
- Most common errors
- Affected users

**Performance:**
- Slowest transactions
- API endpoint performance
- Database query performance

### Grafana Dashboards

**Infrastructure:**
- Request rate and duration
- Error rate
- Database performance
- Redis performance
- Server resource usage

**Business Metrics:**
- Subscription conversions
- Revenue trends
- Active users
- User engagement

---

## 12. Next Steps

### Immediate Actions (This Week)

1. **Enable Firebase Analytics**
   - 30 minutes setup
   - Immediate user insights

2. **Set up Sentry**
   - 1-2 hours setup
   - Start catching production errors

### Short Term (Next 2 Weeks)

3. **Implement Custom Metrics**
   - Create metrics endpoint
   - Track basic application metrics

4. **Set up Grafana Cloud**
   - Visualize metrics
   - Create basic dashboards

### Long Term (Next Month+)

5. **Advanced Analytics**
   - Conversion funnel optimization
   - A/B testing setup
   - Business metrics tracking

6. **Refinement**
   - Optimize metric collection
   - Create comprehensive dashboards
   - Set up advanced alerts

---

## 13. Resources

### Documentation

- [Firebase Analytics Docs](https://firebase.google.com/docs/analytics)
- [Sentry Next.js Docs](https://docs.sentry.io/platforms/javascript/guides/nextjs/)
- [Prometheus Client (prom-client) Docs](https://github.com/siimon/prom-client)
- [Grafana Cloud Docs](https://grafana.com/docs/grafana-cloud/)

### Tools

- [Firebase Console](https://console.firebase.google.com/)
- [Sentry Dashboard](https://sentry.io/)
- [Grafana Cloud](https://grafana.com/products/cloud/)

---

## Conclusion

**Recommended Starting Point:**
1. **Firebase Analytics** - Free, easy setup, immediate value
2. **Sentry** - Free tier, excellent error tracking
3. **Custom Metrics + Grafana Cloud** - When you need infrastructure visibility

This three-tier approach gives you:
- ✅ User behavior insights (Firebase)
- ✅ Error tracking and performance (Sentry)
- ✅ Infrastructure metrics (Custom + Grafana)

**Total Cost:** $0/month (free tiers)
**Total Setup Time:** 1-2 days
**Ongoing Maintenance:** Minimal

Start with Firebase Analytics and Sentry for quick wins, then add custom metrics as needed.
