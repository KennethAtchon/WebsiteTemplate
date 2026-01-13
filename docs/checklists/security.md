# Security Checklist

**Review Frequency:** Monthly or before major releases

## Authentication & Authorization

- [ ] All protected routes require authentication
- [ ] Firebase Auth tokens verified server-side
- [ ] Role-based access control (RBAC) implemented
- [ ] Admin routes require admin role verification
- [ ] Customer routes verify resource ownership
- [ ] No privilege escalation vulnerabilities
- [ ] Session management secure (expiration, invalidation)
- [ ] Tokens stored securely (httpOnly cookies where applicable)

## API Security

- [ ] CSRF protection on all mutation operations (POST, PUT, PATCH, DELETE)
- [ ] Rate limiting on all endpoints
- [ ] CORS properly configured (whitelist, no wildcard with credentials)
- [ ] Input validation with Zod on all endpoints
- [ ] Proper error handling (no sensitive data leaked)
- [ ] Authorization checks before sensitive operations
- [ ] All API routes use protection middleware

## Security Headers

- [ ] Content Security Policy configured (if applicable)
- [ ] X-Frame-Options set to DENY
- [ ] X-Content-Type-Options set to nosniff
- [ ] HSTS enabled in production
- [ ] Permissions Policy configured
- [ ] Referrer-Policy configured
- [ ] Cross-Origin-Opener-Policy configured

## Data Protection

- [ ] Sensitive data encrypted at rest (when required)
- [ ] HTTPS enforced in production
- [ ] Environment variables secured (not in code)
- [ ] No secrets hardcoded in code
- [ ] PII sanitization in logs
- [ ] Secure token storage
- [ ] Database credentials secured
- [ ] API keys stored securely

## Database Security

- [ ] Prisma ORM used (prevents SQL injection)
- [ ] Parameterized queries only (no string interpolation)
- [ ] Database credentials secured
- [ ] Connection pooling configured
- [ ] Least privilege database users
- [ ] Database backups configured
- [ ] Database access logs monitored

## Client-Side Security

- [ ] React escapes output by default
- [ ] DOMPurify used for user HTML content
- [ ] No `eval()` or `Function()` with user input
- [ ] localStorage used securely (no sensitive data)
- [ ] Sensitive tokens in httpOnly cookies
- [ ] Client-side validation (UX) + server-side validation (security)
- [ ] XSS protection measures in place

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
- [ ] Automated security tests in CI/CD
- [ ] OWASP Top 10 reviewed
- [ ] Security headers validated (securityheaders.com)
- [ ] CORS configuration tested
- [ ] Rate limiting tested
- [ ] CSRF protection tested
