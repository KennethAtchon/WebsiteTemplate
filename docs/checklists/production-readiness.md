# Production Readiness Checklist

**Review Frequency:** Before each deployment

## Environment Configuration

- [ ] Production environment variables configured
- [ ] `IS_PRODUCTION` flag set correctly
- [ ] CORS origins configured for production domain
- [ ] Database connection strings configured
- [ ] Redis connection configured
- [ ] Firebase credentials configured for production
- [ ] Stripe API keys configured (live keys)
- [ ] Email service configured
- [ ] Storage service configured
- [ ] All required environment variables present
- [ ] No development/test credentials in production

## Database

- [ ] Production database created and configured
- [ ] Database migrations applied
- [ ] Database backups configured
- [ ] Database connection pooling configured
- [ ] Database performance optimized
- [ ] Database indexes created
- [ ] Database monitoring enabled

## Infrastructure

- [ ] Server/hosting configured
- [ ] Domain name configured
- [ ] SSL/TLS certificates installed and valid
- [ ] CDN configured (if applicable)
- [ ] Load balancer configured (if applicable)
- [ ] Auto-scaling configured (if applicable)
- [ ] Health check endpoints working
- [ ] Monitoring and alerting configured

## Application

- [ ] Application builds successfully
- [ ] All tests passing
- [ ] No console errors in production build
- [ ] Error handling tested
- [ ] Logging configured and working
- [ ] Performance optimized
- [ ] Security headers configured
- [ ] Rate limiting configured
- [ ] CORS configured correctly

## Monitoring & Observability

- [ ] Application monitoring enabled
- [ ] Error tracking configured
- [ ] Performance monitoring enabled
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
- [ ] Security testing completed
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
