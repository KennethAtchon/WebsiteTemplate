# Production Readiness Checklist

**Review Frequency:** Before each deployment

**References:** Env vars — `project/shared/utils/config/envUtil.ts`, `project/example.env`. DB — `project/shared/services/db/prisma.ts`, `project/prisma/`. [AI_Orchastrator overview](../AI_Orchastrator/overview.md).

## Environment Configuration

- [ ] Production environment variables configured
- [x] `IS_PRODUCTION` flag set correctly
- [x] CORS origins configured for production domain
- [x] Database connection strings configured
- [x] Redis connection configured
- [x] Firebase credentials configured for production
- [x] Stripe API keys configured (live keys)
- [x] Email service configured
- [x] Storage service configured
- [x] All required environment variables present
- [ ] No development/test credentials in production

## Database

- [ ] Production database created and configured
- [ ] Database migrations applied
- [ ] Database backups configured
- [x] Database connection pooling configured
- [ ] Database performance optimized
- [ ] Database indexes created
- [x] Database monitoring enabled

## Infrastructure

- [ ] Server/hosting configured
- [ ] Domain name configured
- [ ] SSL/TLS certificates installed and valid
- [ ] CDN configured (if applicable)
- [ ] Load balancer configured (if applicable)
- [ ] Auto-scaling configured (if applicable)
- [x] Health check endpoints working
- [ ] Monitoring and alerting configured

## Application

- [ ] Application builds successfully
- [ ] All tests passing
- [ ] No console errors in production build
- [ ] Error handling tested
- [x] Logging configured and working
- [ ] Performance optimized
- [x] Security headers configured
- [x] Rate limiting configured
- [x] CORS configured correctly

## Monitoring & Observability

- [x] Application monitoring enabled
- [x] Error tracking configured
- [x] Performance monitoring enabled
- [ ] Uptime monitoring configured
- [ ] Log aggregation configured
- [ ] Alerting rules configured
- [ ] Dashboard configured
- [ ] On-call procedures documented

## Testing

- [ ] Unit tests passing
- [ ] Integration tests passing
- [ ] E2E tests passing (if applicable)
- [ ] Load testing performed (if applicable)
- [x] Security testing completed
- [ ] Browser compatibility tested
- [ ] Mobile responsiveness tested
- [ ] Accessibility tested (if applicable)

## Documentation

- [ ] README updated
- [ ] API documentation updated
- [ ] Deployment documentation updated
- [ ] Environment setup documented
- [ ] Troubleshooting guide available
- [ ] Runbooks available for operations team

## Rollback Plan

- [ ] Rollback procedure documented
- [ ] Previous version tagged in version control
- [ ] Database rollback procedure documented
- [ ] Rollback tested in staging

## Communication

- [ ] Deployment schedule communicated
- [ ] Stakeholders notified
- [ ] Maintenance window scheduled (if needed)
- [ ] User notifications prepared (if needed)

## Post-Deployment

- [ ] Health checks verified
- [ ] Key user flows tested
- [ ] Monitoring dashboards reviewed
- [ ] Error logs reviewed
- [ ] Performance metrics reviewed
- [ ] User feedback monitored
