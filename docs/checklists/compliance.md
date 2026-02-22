# Compliance & Legal Checklist

**Review Frequency:** Quarterly or when regulations change

**References:** Data handling — `project/shared/services/db/prisma.ts`, auth/subscription flows. [Logging & monitoring](../AI_Orchastrator/architecture/core/logging-monitoring.md) (PII in logs). Legal pages — app routes for privacy/terms/cookies if present.

## Privacy & Data Protection

- [x] Privacy policy up to date — `app/(public)/privacy/page.tsx` fully implemented
- [x] Terms of service up to date — `app/(public)/terms/page.tsx` fully implemented
- [ ] Cookie policy implemented (if applicable)
- [ ] Cookie consent mechanism (if applicable)
- [ ] Data collection practices documented
- [ ] Data usage practices documented
- [ ] Third-party data sharing disclosed
- [ ] User data rights documented

## GDPR Compliance (if applicable)

- [ ] Data processing legal basis documented
- [ ] User consent mechanism implemented
- [ ] Right to access implemented
- [ ] Right to rectification implemented
- [x] Right to erasure implemented
- [ ] Right to data portability implemented
- [ ] Right to object implemented
- [ ] Data breach notification procedures
- [ ] Data Protection Impact Assessment (DPIA) completed
- [ ] Data Processing Agreement (DPA) with vendors

## Data Retention

- [ ] Data retention policy defined
- [x] Data deletion procedures implemented
- [ ] Automated data deletion configured
- [ ] Backup retention policy defined
- [ ] Log retention policy defined
- [ ] Compliance with retention requirements

## Security Compliance

- [ ] Security policies documented
- [x] Access control policies implemented
- [x] Encryption requirements met
- [ ] Security audit procedures
- [ ] Vulnerability management process
- [ ] Incident response procedures
- [ ] Security training requirements

## Financial Compliance (if applicable)

- [ ] Payment processing compliance (PCI DSS if applicable)
- [ ] Financial reporting requirements met
- [ ] Tax compliance (if applicable)
- [ ] Accounting standards followed
- [ ] Audit trail maintained

## Accessibility

- [ ] WCAG compliance (if required)
- [ ] Accessibility statement
- [ ] Keyboard navigation support
- [ ] Screen reader compatibility
- [ ] Color contrast requirements met
- [ ] Alt text for images
- [ ] Form labels associated

## Industry-Specific Compliance

- [ ] HIPAA compliance (if healthcare)
- [ ] FERPA compliance (if education)
- [ ] SOX compliance (if financial)
- [ ] Other industry-specific requirements

## Third-Party Compliance

- [ ] Vendor compliance verified
- [ ] Data Processing Agreements (DPAs) signed
- [ ] Service Level Agreements (SLAs) defined
- [ ] Vendor security assessments completed
- [ ] Third-party audit reports reviewed

## Legal Documentation

- [ ] Terms of service legally reviewed
- [ ] Privacy policy legally reviewed
- [ ] End User License Agreement (EULA) if applicable
- [ ] Intellectual property rights documented
- [ ] Liability disclaimers included
- [ ] Jurisdiction and governing law specified

## Data Breach Preparedness

- [ ] Data breach response plan
- [ ] Notification procedures defined
- [ ] Regulatory notification requirements known
- [ ] User notification procedures
- [ ] Incident documentation procedures

## International Compliance

- [ ] Cross-border data transfer compliance
- [ ] International data protection laws considered
- [ ] Localization requirements met
- [ ] Language requirements met (if applicable)

## Regular Reviews

- [ ] Compliance policies reviewed quarterly
- [ ] Legal documentation reviewed annually
- [ ] Compliance training completed
- [ ] Compliance audits scheduled
- [ ] Regulatory changes monitored
