import { NextRequest, NextResponse } from 'next/server';
import { debugLog } from '@/shared/utils/debug';

/**
 * SQL Injection Detection and Prevention Middleware
 *
 * This middleware provides comprehensive protection against SQL injection attacks
 * by analyzing request parameters, headers, and body content for malicious patterns.
 */

interface SecurityValidationOptions {
  enableQueryParameterValidation?: boolean;
  enableBodyValidation?: boolean;
  enableHeaderValidation?: boolean;
  logSuspiciousActivity?: boolean;
  blockSuspiciousRequests?: boolean;
}

interface SecurityThreat {
  type: 'SQL_INJECTION' | 'XSS' | 'PATH_TRAVERSAL' | 'COMMAND_INJECTION';
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  pattern: string;
  location: 'query' | 'body' | 'header' | 'path';
  field?: string;
  value: string;
}

/**
 * SQL Injection Detection Middleware
 */
export function createSecurityValidationMiddleware(
  options: SecurityValidationOptions = {}
) {
  const {
    enableQueryParameterValidation = true,
    enableBodyValidation = true,
    enableHeaderValidation = true,
    logSuspiciousActivity = true,
    blockSuspiciousRequests = true
  } = options;

  return async function securityValidationMiddleware(
    request: NextRequest,
    context: { params?: any }
  ): Promise<NextResponse | null> {
    const threats: SecurityThreat[] = [];
    const clientInfo = getClientInfo(request);

    try {
      // Validate query parameters
      if (enableQueryParameterValidation) {
        const url = new URL(request.url);
        const queryThreats = validateQueryParameters(url.searchParams);
        threats.push(...queryThreats);
      }

      // Validate request body for POST/PUT/PATCH requests
      if (enableBodyValidation && ['POST', 'PUT', 'PATCH'].includes(request.method)) {
        const bodyThreats = await validateRequestBody(request);
        threats.push(...bodyThreats);
      }

      // Validate headers
      if (enableHeaderValidation) {
        const headerThreats = validateHeaders(request.headers);
        threats.push(...headerThreats);
      }

      // Check for critical threats
      const criticalThreats = threats.filter(t => t.severity === 'CRITICAL');
      const highThreats = threats.filter(t => t.severity === 'HIGH');

      // Log all suspicious activity
      if (logSuspiciousActivity && threats.length > 0) {
        debugLog.warn('Security threats detected', {
          service: 'security-validation-middleware',
          operation: 'threat-detection'
        }, {
          clientInfo,
          threatCount: threats.length,
          criticalThreats: criticalThreats.length,
          highThreats: highThreats.length,
          threats: threats.map(t => ({
            type: t.type,
            severity: t.severity,
            location: t.location,
            field: t.field,
            pattern: t.pattern
          }))
        });
      }

      // Block requests with critical or multiple high-severity threats
      if (blockSuspiciousRequests && (
        criticalThreats.length > 0 ||
        highThreats.length >= 2
      )) {
        debugLog.error('Blocking malicious request', {
          service: 'security-validation-middleware',
          operation: 'request-blocked'
        }, {
          clientInfo,
          criticalThreats: criticalThreats.length,
          highThreats: highThreats.length,
          blockedPatterns: criticalThreats.map(t => t.pattern)
        });

        return NextResponse.json(
          {
            error: 'Request blocked for security reasons',
            requestId: generateRequestId()
          },
          { status: 400 }
        );
      }

      // Log warnings for medium/low threats but allow request
      if (threats.length > 0) {
        debugLog.info('Security warning - suspicious patterns detected but request allowed', {
          service: 'security-validation-middleware',
          operation: 'warning'
        }, {
          clientInfo,
          threatCount: threats.length,
          patterns: threats.map(t => t.pattern)
        });
      }

      return null; // Allow request to continue
    } catch (error) {
      debugLog.error('Security validation middleware error', {
        service: 'security-validation-middleware',
        operation: 'error'
      }, error);

      // Fail open - allow request to continue if middleware fails
      return null;
    }
  };
}

/**
 * Validates query parameters for SQL injection patterns
 */
function validateQueryParameters(searchParams: URLSearchParams): SecurityThreat[] {
  const threats: SecurityThreat[] = [];

  for (const [key, value] of searchParams.entries()) {
    const sqlThreats = detectSqlInjection(value, 'query', key);
    threats.push(...sqlThreats);

    const xssThreats = detectXss(value, 'query', key);
    threats.push(...xssThreats);

    const pathThreats = detectPathTraversal(value, 'query', key);
    threats.push(...pathThreats);
  }

  return threats;
}

/**
 * Validates request body for security threats
 */
async function validateRequestBody(request: NextRequest): Promise<SecurityThreat[]> {
  const threats: SecurityThreat[] = [];

  try {
    const contentType = request.headers.get('content-type') || '';

    if (contentType.includes('application/json')) {
      const body = await request.clone().json();
      const bodyThreats = validateObjectRecursively(body, 'body');
      threats.push(...bodyThreats);
    } else if (contentType.includes('application/x-www-form-urlencoded')) {
      const formData = await request.clone().formData();
      for (const [key, value] of formData.entries()) {
        if (typeof value === 'string') {
          const formThreats = detectAllThreats(value, 'body', key);
          threats.push(...formThreats);
        }
      }
    }
  } catch (error) {
    // If we can't parse the body, log but don't block
    debugLog.warn('Could not parse request body for validation', {
      service: 'security-validation-middleware'
    }, error);
  }

  return threats;
}

/**
 * Validates headers for security threats
 */
function validateHeaders(headers: Headers): SecurityThreat[] {
  const threats: SecurityThreat[] = [];
  const suspiciousHeaders = ['user-agent', 'referer', 'x-forwarded-for'];

  for (const headerName of suspiciousHeaders) {
    const value = headers.get(headerName);
    if (value) {
      const headerThreats = detectAllThreats(value, 'header', headerName);
      threats.push(...headerThreats);
    }
  }

  return threats;
}

/**
 * Recursively validates object properties
 */
function validateObjectRecursively(obj: any, location: string, path = ''): SecurityThreat[] {
  const threats: SecurityThreat[] = [];

  if (typeof obj === 'string') {
    const objThreats = detectAllThreats(obj, location as any, path);
    threats.push(...objThreats);
  } else if (typeof obj === 'object' && obj !== null) {
    for (const [key, value] of Object.entries(obj)) {
      const currentPath = path ? `${path}.${key}` : key;
      const childThreats = validateObjectRecursively(value, location, currentPath);
      threats.push(...childThreats);
    }
  }

  return threats;
}

/**
 * Detects all types of threats in a value
 */
function detectAllThreats(
  value: string,
  location: 'query' | 'body' | 'header' | 'path',
  field?: string
): SecurityThreat[] {
  const threats: SecurityThreat[] = [];

  threats.push(...detectSqlInjection(value, location, field));
  threats.push(...detectXss(value, location, field));
  threats.push(...detectPathTraversal(value, location, field));
  threats.push(...detectCommandInjection(value, location, field));

  return threats;
}

/**
 * Detects SQL injection patterns
 */
function detectSqlInjection(
  value: string,
  location: 'query' | 'body' | 'header' | 'path',
  field?: string
): SecurityThreat[] {
  if (!value || typeof value !== 'string') return [];

  const threats: SecurityThreat[] = [];
  const normalizedValue = value.toLowerCase().replace(/\s+/g, ' ');

  const sqlPatterns = [
    // Critical patterns
    { pattern: /('|(\\')|(;)|(--)|(\*)|(\/\*)|\*\/)/g, severity: 'CRITICAL' as const },
    { pattern: /\bunion\b.*\bselect\b/g, severity: 'CRITICAL' as const },
    { pattern: /\bselect\b.*\bfrom\b/g, severity: 'HIGH' as const },
    { pattern: /\binsert\b.*\binto\b/g, severity: 'HIGH' as const },
    { pattern: /\bdelete\b.*\bfrom\b/g, severity: 'HIGH' as const },
    { pattern: /\bupdate\b.*\bset\b/g, severity: 'HIGH' as const },
    { pattern: /\bdrop\b.*\btable\b/g, severity: 'CRITICAL' as const },

    // Boolean-based patterns
    { pattern: /\b(or|and)\b.*=.*\b(or|and)\b/g, severity: 'HIGH' as const },
    { pattern: /\b1\s*=\s*1\b/g, severity: 'HIGH' as const },
    { pattern: /\b0\s*=\s*0\b/g, severity: 'HIGH' as const },

    // Information gathering
    { pattern: /\binformation_schema\b/g, severity: 'MEDIUM' as const },
    { pattern: /\bsysobjects\b/g, severity: 'MEDIUM' as const },

    // Function-based attacks
    { pattern: /\b(char|ascii|concat|substring)\s*\(/g, severity: 'MEDIUM' as const },
    { pattern: /\b(waitfor|delay|sleep|benchmark)\b/g, severity: 'HIGH' as const },

    // Hex/binary data
    { pattern: /0x[0-9a-f]+/g, severity: 'MEDIUM' as const }
  ];

  for (const { pattern, severity } of sqlPatterns) {
    const matches = normalizedValue.match(pattern);
    if (matches) {
      for (const match of matches) {
        threats.push({
          type: 'SQL_INJECTION',
          severity,
          pattern: match,
          location,
          field,
          value: value.substring(0, 100) // Limit logged value length
        });
      }
    }
  }

  return threats;
}

/**
 * Detects XSS patterns
 */
function detectXss(
  value: string,
  location: 'query' | 'body' | 'header' | 'path',
  field?: string
): SecurityThreat[] {
  if (!value || typeof value !== 'string') return [];

  const threats: SecurityThreat[] = [];
  const normalizedValue = value.toLowerCase();

  const xssPatterns = [
    { pattern: /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, severity: 'CRITICAL' as const },
    { pattern: /javascript:/gi, severity: 'HIGH' as const },
    { pattern: /on\w+\s*=/gi, severity: 'HIGH' as const },
    { pattern: /<iframe\b/gi, severity: 'HIGH' as const },
    { pattern: /<embed\b/gi, severity: 'MEDIUM' as const },
    { pattern: /<object\b/gi, severity: 'MEDIUM' as const }
  ];

  for (const { pattern, severity } of xssPatterns) {
    const matches = value.match(pattern);
    if (matches) {
      for (const match of matches) {
        threats.push({
          type: 'XSS',
          severity,
          pattern: match,
          location,
          field,
          value: value.substring(0, 100)
        });
      }
    }
  }

  return threats;
}

/**
 * Detects path traversal patterns
 */
function detectPathTraversal(
  value: string,
  location: 'query' | 'body' | 'header' | 'path',
  field?: string
): SecurityThreat[] {
  if (!value || typeof value !== 'string') return [];

  const threats: SecurityThreat[] = [];

  const pathPatterns = [
    { pattern: /\.\.\//g, severity: 'HIGH' as const },
    { pattern: /\.\.\\\\?/g, severity: 'HIGH' as const },
    { pattern: /%2e%2e%2f/gi, severity: 'HIGH' as const },
    { pattern: /%2e%2e%5c/gi, severity: 'HIGH' as const }
  ];

  for (const { pattern, severity } of pathPatterns) {
    const matches = value.match(pattern);
    if (matches) {
      for (const match of matches) {
        threats.push({
          type: 'PATH_TRAVERSAL',
          severity,
          pattern: match,
          location,
          field,
          value: value.substring(0, 100)
        });
      }
    }
  }

  return threats;
}

/**
 * Detects command injection patterns
 */
function detectCommandInjection(
  value: string,
  location: 'query' | 'body' | 'header' | 'path',
  field?: string
): SecurityThreat[] {
  if (!value || typeof value !== 'string') return [];

  const threats: SecurityThreat[] = [];

  const commandPatterns = [
    { pattern: /[;&|`$()]/g, severity: 'HIGH' as const },
    { pattern: /\b(rm|cat|ls|ps|kill|wget|curl)\b/g, severity: 'MEDIUM' as const }
  ];

  for (const { pattern, severity } of commandPatterns) {
    const matches = value.match(pattern);
    if (matches) {
      for (const match of matches) {
        threats.push({
          type: 'COMMAND_INJECTION',
          severity,
          pattern: match,
          location,
          field,
          value: value.substring(0, 100)
        });
      }
    }
  }

  return threats;
}

/**
 * Extracts client information for logging
 */
function getClientInfo(request: NextRequest) {
  return {
    ip: request.headers.get('x-forwarded-for')?.split(',')[0] ||
        request.headers.get('x-real-ip') ||
        'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
    referer: request.headers.get('referer') || 'none',
    timestamp: new Date().toISOString(),
    method: request.method,
    url: request.url
  };
}

/**
 * Generates a unique request ID for tracking
 */
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Default security validation middleware with standard settings
 */
export const defaultSecurityValidation = createSecurityValidationMiddleware({
  enableQueryParameterValidation: true,
  enableBodyValidation: true,
  enableHeaderValidation: true,
  logSuspiciousActivity: true,
  blockSuspiciousRequests: true
});

/**
 * Lenient security validation for public endpoints
 */
export const lenientSecurityValidation = createSecurityValidationMiddleware({
  enableQueryParameterValidation: true,
  enableBodyValidation: false,
  enableHeaderValidation: false,
  logSuspiciousActivity: true,
  blockSuspiciousRequests: false
});

export type { SecurityThreat, SecurityValidationOptions };