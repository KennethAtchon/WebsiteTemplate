# Security Checklist

**Review Frequency:** Monthly or before major releases

**References:** Auth — `project/features/auth/`, `project/shared/services/api/authenticated-fetch.ts`. API protection — `project/features/auth/services/firebase-middleware.ts`, rate limiter. Env — `project/shared/utils/config/envUtil.ts`. [AI_Orchastrator security role](../AI_Orchastrator/roles/security-engineer.md).

## Authentication & Authorization

- [x] All protected routes require authentication
- [x] Firebase Auth tokens verified server-side
- [x] Role-based access control (RBAC) implemented
- [x] Admin routes require admin role verification
- [x] Customer routes verify resource ownership
- [ ] No privilege escalation vulnerabilities
- [ ] Session management secure (expiration, invalidation)
- [ ] Tokens stored securely (httpOnly cookies where applicable)

## API Security

- [x] CSRF protection on all mutation operations (POST, PUT, PATCH, DELETE)
- [x] Rate limiting on all endpoints
- [x] CORS properly configured (whitelist, no wildcard with credentials)
- [x] Input validation with Zod on all endpoints
- [x] Proper error handling (no sensitive data leaked)
- [x] Authorization checks before sensitive operations
- [x] All API routes use protection middleware

## Security Headers

- [x] Content Security Policy configured (if applicable)
- [x] X-Frame-Options set to DENY
- [x] X-Content-Type-Options set to nosniff
- [x] HSTS enabled in production
- [x] Permissions Policy configured
- [x] Referrer-Policy configured
- [x] Cross-Origin-Opener-Policy configured

## Data Protection

- [x] Sensitive data encrypted at rest (when required)
- [x] HTTPS enforced in production
- [x] Environment variables secured (not in code)
- [x] No secrets hardcoded in code
- [x] PII sanitization in logs
- [ ] Secure token storage
- [x] Database credentials secured
- [x] API keys stored securely

## Database Security

- [x] Prisma ORM used (prevents SQL injection)
- [x] Parameterized queries only (no string interpolation)
- [x] Database credentials secured
- [x] Connection pooling configured
- [ ] Least privilege database users
- [ ] Database backups configured
- [ ] Database access logs monitored

## Client-Side Security

- [x] React escapes output by default
- [x] DOMPurify used for user HTML content
- [x] No `eval()` or `Function()` with user input
- [x] localStorage used securely (no sensitive data) — Firebase uses IndexedDB for auth tokens, no sensitive data in localStorage
- [ ] Sensitive tokens in httpOnly cookies — Firebase auth tokens managed by Firebase SDK (IndexedDB), not httpOnly cookies
- [x] Client-side validation (UX) + server-side validation (security)
- [x] XSS protection measures in place

## Dependencies

- [ ] Dependencies up to date
- [ ] Security vulnerabilities scanned (npm audit, etc.)
- [ ] No known CVEs in dependencies
- [ ] Dependency versions pinned
- [ ] Regular dependency updates scheduled

## Infrastructure Security

- [ ] Server security patches up to date
- [ ] Firewall rules configured
- [ ] Network security groups configured
- [ ] SSL/TLS certificates valid
- [ ] Secrets management system in place
- [ ] Access logs monitored
- [ ] Intrusion detection configured (if applicable)

## Incident Response

- [ ] Security incident response plan documented
- [ ] Security contact information available
- [ ] Logging and monitoring for security events
- [ ] Backup and recovery procedures tested
- [ ] Security breach notification procedures defined

## Compliance

- [ ] GDPR compliance verified (if applicable)
- [ ] Data retention policies implemented
- [ ] User data deletion procedures in place
- [ ] Privacy policy up to date
- [ ] Terms of service up to date
- [ ] Cookie consent implemented (if applicable)

## Security Testing

- [ ] Penetration testing performed (if applicable)
- [ ] Security code review completed
- [x] Automated security tests in CI/CD
- [ ] OWASP Top 10 reviewed
- [ ] Security headers validated (securityheaders.com)
- [x] CORS configuration tested
- [x] Rate limiting tested
- [x] CSRF protection tested
