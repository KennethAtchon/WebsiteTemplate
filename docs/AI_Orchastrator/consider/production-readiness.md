# Production Readiness Checklist

A comprehensive checklist of items that MUST be completed before launching CalcPro to production.

---

## 1. Observability & Monitoring

**Status:** ⚠️ Partially planned - Firebase mentioned

### Logs and Metrics
- [x] **Set up centralized logging system**
  - Configure Firebase/Cloud Logging or alternative (Datadog, Sentry, LogRocket) ✅
  - Implement structured logging with correlation IDs ✅
  - Set log levels appropriately (info, warn, error, debug) ✅
  - Ensure sensitive data (passwords, tokens) is never logged ✅
  - **Firebase logging service created:** `project/shared/services/observability/firebase-logging.ts`
  - **Note:** Railway has built-in observability; Firebase logging provides additional capabilities
  - **Install required package:** `pnpm add @google-cloud/logging`

- [ ] **Application metrics collection**
  - Response times and latency tracking
  - Request rates and throughput
  - Error rates by endpoint
  - Database query performance
  - Redis cache hit/miss rates
  - API endpoint usage statistics

- [ ] **Real-time alerting**
  - Set up alerts for error rate spikes (>1% error rate)
  - Alert on high latency (>2s p95)
  - Alert on database connection failures
  - Alert on payment processing failures (Stripe webhook failures)
  - Alert on critical service outages (Firebase, Redis)

- [ ] **User analytics**
  - Track user actions and feature usage
  - Monitor conversion funnel (signup → subscription)
  - Track calculator usage patterns
  - Monitor subscription churn indicators

- [ ] **Performance monitoring**
  - Web Vitals tracking (LCP, FID, CLS, FCP, TTFB)
  - Core Web Vitals dashboard
  - Real User Monitoring (RUM) setup

---

## 2. Infrastructure & Scaling

**Status:** ⚠️ Using Railway, planning AWS migration

### Current Infrastructure (Railway)
- [ ] **Verify Railway production configuration**
  - Ensure production environment variables are set
  - Configure resource limits (CPU, memory)
  - Set up auto-scaling rules (if available)
  - Configure health check endpoints
  - Set up Railway monitoring and alerts

- [ ] **Database scaling preparation**
  - Verify PostgreSQL connection pooling is configured
  - Set up database read replicas (if needed)
  - Configure connection limits
  - Monitor database size and plan for growth
  - Set up database backups (automated daily backups)

- [ ] **Redis configuration**
  - Verify Redis persistence settings
  - Configure Redis memory limits
  - Set up Redis monitoring
  - Plan for Redis failover/high availability

### Future Migration Planning (AWS)
- [ ] **AWS migration strategy**
  - Document migration plan and timeline
  - Identify AWS services needed:
    - ECS/EKS for containerized deployment
    - RDS PostgreSQL (managed database)
    - ElastiCache for Redis
    - S3 for file storage
    - CloudFront for CDN
    - Route 53 for DNS
  - Estimate AWS costs vs Railway
  - Plan migration window and rollback strategy

- [ ] **Alternative mid-tier options**
  - Research alternatives (Render, Fly.io, DigitalOcean App Platform)
  - Compare pricing and features
  - Evaluate migration effort for each option

---

## 3. Security

### Authentication & Authorization
- [ ] **Firebase Auth security**
  - Verify production Firebase project is separate from dev
  - Enable email verification requirement
  - Configure password strength requirements
  - Set up account lockout after failed attempts
  - Enable 2FA/MFA (if applicable)
  - Review Firebase security rules

- [ ] **API security**
  - Verify all API routes have authentication checks
  - Ensure admin routes require admin role verification
  - Test CSRF protection is working
  - Verify rate limiting is enabled on all public endpoints
  - Review and test API route authorization logic

### Data Protection
- [ ] **Secrets management**
  - Verify all secrets are in environment variables (never in code)
  - Use secure secret management (Railway secrets, AWS Secrets Manager, etc.)
  - Rotate all API keys and secrets before production
  - Never commit `.env` files or secrets to Git
  - Verify `.env.example` has no real secrets

- [ ] **Encryption**
  - Verify `ENCRYPTION_KEY` is set and secure (32+ characters)
  - Test encryption/decryption of sensitive data
  - Ensure HTTPS/TLS is enforced everywhere
  - Verify database connections use SSL

- [x] **Input validation**
  - Verify all user inputs are validated (Zod schemas) ✅
  - Test SQL injection prevention (Prisma handles this, but verify) ✅
  - Test XSS prevention ✅
  - Verify file upload validation and sanitization ✅
  - **Tests created:** `project/__tests__/unit/validation/input-validation.test.ts`
  - **Auth validation added:** `project/shared/utils/validation/auth-validation.ts`

### Network Security
- [ ] **CORS configuration**
  - Verify `CORS_ALLOWED_ORIGINS` only includes production domains
  - Remove localhost and test domains from production CORS
  - Test CORS headers are working correctly

- [ ] **Headers security**
  - Configure security headers (CSP, HSTS, X-Frame-Options, etc.)
  - Verify `next.config.ts` has security headers
  - Test headers using security header checker tools

- [x] **DDoS protection**
  - Configure rate limiting on all endpoints ✅
  - Set up DDoS protection (Railway/Cloudflare/AWS Shield) - Railway provides basic DDoS protection
  - Monitor for unusual traffic patterns ✅
  - **Rate limit config created:** `project/shared/constants/rate-limit.config.ts` with TPS calculations
  - **All endpoints have rate limiting configured with TPS metrics**

---

## 4. Database & Data Management

### Database Migrations
- [ ] **Migration strategy**
  - Verify all migrations are tested in staging
  - Ensure `prisma migrate deploy` runs in production build
  - Document rollback procedures for each migration
  - Test migration rollback in staging environment

- [ ] **Database backups**
  - Set up automated daily backups
  - Test backup restoration process
  - Configure backup retention policy (30+ days)
  - Store backups in separate location/region
  - Document backup restoration procedure

- [ ] **Database performance**
  - Review and optimize slow queries
  - Add database indexes where needed
  - Configure connection pooling (Prisma connection pool)
  - Set up query performance monitoring
  - Plan for database scaling (vertical/horizontal)

- [ ] **Data integrity**
  - Verify foreign key constraints are in place
  - Test data validation at database level
  - Set up data retention policies (GDPR compliance)
  - Plan for data archival strategy

---

## 5. Error Handling & Resilience

### Error Handling
- [ ] **Global error handling**
  - Verify `global-error-handler.ts` is properly configured
  - Test error boundary components are in place
  - Ensure all API routes use `withApiErrorHandling` wrapper
  - Verify errors are logged but not exposed to users

- [ ] **Error tracking**
  - Set up error tracking service (Sentry, Rollbar, etc.)
  - Configure error alerts for critical errors
  - Test error reporting is working
  - Set up error grouping and deduplication

- [ ] **User-friendly error messages**
  - Replace technical error messages with user-friendly ones
  - Test error messages in production-like environment
  - Ensure sensitive information is never exposed in errors

### Resilience
- [ ] **Circuit breakers**
  - Implement circuit breakers for external services (Stripe, Firebase, etc.)
  - Test service degradation gracefully
  - Set up fallback mechanisms

- [ ] **Retry logic**
  - Configure retry logic for transient failures
  - Set exponential backoff for retries
  - Test retry behavior under failure conditions

- [ ] **Health checks**
  - Verify `/api/health` endpoint is working
  - Test health check includes all critical services (DB, Redis, etc.)
  - Set up health check monitoring
  - Configure automated restarts on health check failures

---

## 6. Payment Processing (Stripe)

### Stripe Configuration
- [ ] **Production Stripe account**
  - Switch from test mode to live mode
  - Verify live API keys are in production environment
  - Test payment processing with real cards (small amounts)
  - Verify webhook endpoints are configured correctly

- [ ] **Webhook security**
  - Verify `STRIPE_WEBHOOK_SECRET` is set and validated
  - Test webhook signature verification
  - Set up webhook retry handling
  - Monitor webhook delivery success rates

- [ ] **Subscription management**
  - Test subscription creation flow end-to-end
  - Test subscription cancellation
  - Test subscription upgrades/downgrades
  - Verify proration calculations are correct
  - Test subscription renewal process

- [ ] **Payment security**
  - Verify PCI compliance (Stripe handles this)
  - Test 3D Secure (SCA) requirements
  - Verify payment method validation
  - Test refund processing

---

## 7. Performance Optimization

### Frontend Performance
- [ ] **Next.js optimization**
  - Verify static generation is used where possible
  - Test ISR (Incremental Static Regeneration) settings
  - Optimize images (Next.js Image component)
  - Verify code splitting is working
  - Test bundle size and optimize if needed

- [ ] **Caching strategy**
  - Configure Redis caching for API responses
  - Set appropriate cache TTLs
  - Test cache invalidation logic
  - Verify CDN caching for static assets

- [ ] **Database query optimization**
  - Review N+1 query problems
  - Optimize database queries with proper indexes
  - Use Prisma query optimization features
  - Monitor slow query logs

- [ ] **API performance**
  - Test API response times
  - Optimize slow endpoints
  - Implement request batching where applicable
  - Test concurrent request handling

---

## 8. Testing

### Test Coverage
- [ ] **Unit tests**
  - Achieve minimum 70% code coverage
  - Test critical business logic (calculator functions, payment logic)
  - Test utility functions and services
  - Run tests in CI/CD pipeline

- [ ] **Integration tests**
  - Test API endpoints end-to-end
  - Test database operations
  - Test external service integrations (Stripe, Firebase)
  - Test authentication flows

- [ ] **E2E tests**
  - Test critical user flows (signup, subscription, calculator usage)
  - Test payment checkout flow
  - Test admin dashboard functionality
  - Run E2E tests before production deployments

- [ ] **Load testing**
  - Perform load testing on critical endpoints
  - Test database under load
  - Identify bottlenecks and optimize
  - Set up performance benchmarks

---

## 9. CI/CD Pipeline

### Continuous Integration
- [ ] **Automated testing**
  - Run tests on every PR
  - Block merges if tests fail
  - Run linter and type checking
  - Run security scanning (npm audit, Snyk, etc.)

- [ ] **Code quality**
  - Enforce code formatting (Prettier)
  - Run ESLint on all code
  - Enforce TypeScript strict mode
  - Set up pre-commit hooks (Husky)

### Continuous Deployment
- [ ] **Deployment automation**
  - Set up automated deployments from main branch
  - Configure staging environment
  - Test deployment process multiple times
  - Set up deployment notifications

- [ ] **Deployment safety**
  - Implement blue-green or canary deployments
  - Set up automatic rollback on health check failures
  - Test rollback procedure
  - Document deployment runbook

---

## 10. Environment Configuration

### Environment Variables
- [ ] **Production environment**
  - Verify all required environment variables are set
  - Remove all test/development values
  - Verify no placeholder values remain
  - Document all environment variables

- [ ] **Environment separation**
  - Ensure production uses separate Firebase project
  - Use separate Stripe account (or at least separate keys)
  - Use separate database instance
  - Use separate Redis instance

- [ ] **Build-time variables**
  - Verify all `NEXT_PUBLIC_*` variables are set correctly
  - Test build succeeds with production variables
  - Verify Dockerfile build args are configured

---

## 11. Legal & Compliance

### Terms & Policies
- [ ] **Terms of Service**
  - Create and publish Terms of Service
  - Link Terms of Service in footer and signup flow
  - Get legal review if handling financial data

- [ ] **Privacy Policy**
  - Create comprehensive Privacy Policy
  - Document all data collection and usage
  - Comply with GDPR (if serving EU users)
  - Comply with CCPA (if serving California users)
  - Link Privacy Policy in footer and signup

- [ ] **Cookie Policy**
  - Document cookie usage
  - Implement cookie consent banner (if required)
  - Link Cookie Policy in footer

### Data Protection
- [ ] **GDPR compliance** (if applicable)
  - Implement user data export functionality
  - Implement user data deletion functionality
  - Document data processing activities
  - Set up data breach notification procedures

- [ ] **Data retention**
  - Define data retention policies
  - Implement automatic data deletion for inactive accounts
  - Document data archival procedures

---

## 12. Documentation

### Technical Documentation
- [ ] **API documentation**
  - Document all API endpoints
  - Include request/response examples
  - Document authentication requirements
  - Document error responses

- [ ] **Deployment documentation**
  - Document deployment process
  - Document rollback procedure
  - Document environment setup
  - Document troubleshooting guide

- [ ] **Runbooks**
  - Create runbook for common issues
  - Document incident response procedures
  - Document escalation procedures
  - Create on-call rotation schedule

### User Documentation
- [ ] **User guides**
  - Create user documentation for calculators
  - Document subscription management
  - Create FAQ section
  - Provide support contact information

---

## 13. Backup & Disaster Recovery

### Backup Strategy
- [ ] **Database backups**
  - Automated daily backups (already mentioned, but critical)
  - Test backup restoration monthly
  - Store backups in multiple locations
  - Encrypt backups at rest

- [ ] **Application backups**
  - Backup application configuration
  - Backup environment variables (securely)
  - Document all infrastructure components
  - Version control all infrastructure as code

### Disaster Recovery
- [ ] **Recovery procedures**
  - Document disaster recovery plan
  - Test disaster recovery procedures
  - Define RTO (Recovery Time Objective) and RPO (Recovery Point Objective)
  - Set up monitoring for disaster scenarios

---

## 14. SSL/TLS & Domain

### SSL Certificate
- [ ] **HTTPS configuration**
  - Verify SSL certificate is valid and auto-renewing
  - Test HTTPS redirect from HTTP
  - Verify HSTS header is set
  - Test SSL configuration (SSL Labs test)

- [ ] **Domain configuration**
  - Configure production domain
  - Set up DNS records correctly
  - Verify domain ownership
  - Test domain from multiple locations

---

## 15. Email & Notifications

### Email Configuration
- [ ] **Email service (Resend)**
  - Verify Resend API key is set
  - Test email delivery
  - Set up email templates
  - Test transactional emails (signup, password reset, etc.)

- [ ] **Email deliverability**
  - Configure SPF records
  - Configure DKIM records
  - Configure DMARC policy
  - Test email deliverability

- [ ] **Notification system**
  - Set up user notification preferences
  - Test email notifications
  - Test in-app notifications (if applicable)

---

## 16. Pre-Launch Testing

### Final Checks
- [ ] **End-to-end testing**
  - Test complete user journey (signup → subscription → calculator usage)
  - Test payment flow with real payment methods (small amounts)
  - Test admin dashboard functionality
  - Test all calculator types

- [ ] **Cross-browser testing**
  - Test on Chrome, Firefox, Safari, Edge
  - Test on mobile browsers (iOS Safari, Chrome Mobile)
  - Test responsive design on various screen sizes

- [ ] **Performance testing**
  - Test page load times
  - Test API response times
  - Test under moderate load
  - Verify Core Web Vitals scores

- [ ] **Security testing**
  - Run security scan (OWASP ZAP, Snyk, etc.)
  - Test authentication and authorization
  - Test input validation
  - Review security headers

---

## 17. Post-Launch Monitoring

### Initial Monitoring Period
- [ ] **First 24 hours**
  - Monitor error rates closely
  - Monitor payment processing
  - Monitor user signups and conversions
  - Be available for immediate issue resolution

- [ ] **First week**
  - Review error logs daily
  - Monitor performance metrics
  - Collect user feedback
  - Address critical issues immediately

- [ ] **Ongoing**
  - Weekly review of metrics and errors
  - Monthly security review
  - Quarterly performance optimization review
  - Regular backup restoration testing

---

## 18. Support & Communication

### Support System
- [ ] **Support channels**
  - Set up support email (support@yourdomain.com)
  - Configure contact form
  - Set up support ticket system (if needed)
  - Document support procedures

- [ ] **Communication plan**
  - Plan for outage communication
  - Set up status page (if applicable)
  - Prepare user communication templates
  - Plan for feature announcements

---

## Priority Levels

### 🔴 Critical (Must have before launch)
- Security (authentication, authorization, secrets)
- Payment processing (Stripe production setup)
- Database backups
- Error handling and monitoring
- SSL/HTTPS
- Environment configuration
- Basic testing

### 🟡 Important (Should have before launch)
- Comprehensive logging and metrics
- Performance optimization
- CI/CD pipeline
- Legal documents (Terms, Privacy Policy)
- Load testing
- Disaster recovery plan

### 🟢 Nice to have (Can add post-launch)
- Advanced monitoring dashboards
- Comprehensive E2E test coverage
- Advanced caching strategies
- AWS migration planning
- Advanced analytics

---

## Notes

- Review this checklist before every major production deployment
- Update this checklist as new requirements are identified
- Mark items as complete with dates and notes
- Regular review and update of this checklist
