# Performance Checklist

**Review Frequency:** Quarterly or after major changes

**References:** DB — `project/shared/services/db/prisma.ts`. Caching — React Query / `project/shared/lib/query-keys.ts`. [API data caching](../AI_Orchastrator/consider/api-data-caching-swr-react-query.md).

## Frontend Performance

- [ ] Page load times optimized
- [ ] First Contentful Paint (FCP) < 1.8s
- [ ] Largest Contentful Paint (LCP) < 2.5s
- [ ] Time to Interactive (TTI) optimized
- [ ] Cumulative Layout Shift (CLS) < 0.1
- [ ] Images optimized and lazy-loaded
- [x] Code splitting implemented
- [ ] Bundle size optimized
- [ ] Unused code removed (tree-shaking)
- [ ] Font loading optimized
- [ ] CSS optimized and minified
- [ ] JavaScript optimized and minified
- [x] Caching strategy implemented
- [ ] Service worker configured (if applicable)

## Backend Performance

- [ ] API response times < 200ms (p95)
- [ ] Database queries optimized
- [ ] Database indexes created for frequent queries
- [ ] N+1 query problems eliminated
- [x] Database connection pooling configured
- [x] Caching implemented (Redis, etc.)
- [x] Rate limiting configured appropriately
- [ ] Background jobs optimized
- [ ] File uploads optimized
- [ ] Pagination implemented for large datasets

## Network Performance

- [ ] CDN configured (if applicable)
- [ ] Static assets served from CDN
- [ ] Gzip/Brotli compression enabled
- [ ] HTTP/2 or HTTP/3 enabled
- [ ] DNS optimization configured
- [ ] Keep-alive connections configured
- [ ] Request batching implemented (if applicable)

## Database Performance

- [ ] Database queries optimized
- [ ] Slow query log monitored
- [ ] Database indexes reviewed
- [ ] Unused indexes removed
- [ ] Database connection pooling optimized
- [ ] Query result caching implemented
- [ ] Database statistics updated
- [ ] Database maintenance scheduled

## Monitoring & Metrics

- [x] Performance metrics tracked
- [x] Web Vitals monitored
- [x] API response times monitored
- [x] Database query times monitored
- [x] Error rates monitored
- [ ] Performance budgets defined
- [ ] Performance alerts configured
- [ ] Performance dashboards available

## Load Testing

- [ ] Load testing performed
- [ ] Stress testing performed
- [ ] Capacity planning completed
- [ ] Bottlenecks identified and addressed
- [ ] Auto-scaling tested (if applicable)

## Optimization Opportunities

- [ ] Lazy loading implemented
- [ ] Code splitting optimized
- [ ] Unused dependencies removed
- [ ] Third-party scripts optimized
- [ ] API response payloads optimized
- [ ] Database query results optimized
- [ ] Caching strategy reviewed
