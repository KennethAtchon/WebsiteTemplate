import { NextRequest, NextResponse } from 'next/server';
import { sanitizeApiResponse, containsPII, safeLogError } from '@/shared/utils/security/pii-sanitization';

export function withPIIProtection(handler: (req: NextRequest) => Promise<NextResponse>) {
  return async (req: NextRequest): Promise<NextResponse> => {
    try {
      const response = await handler(req);

      if (process.env.NODE_ENV === 'production') {
        const clonedResponse = response.clone();
        const responseText = await clonedResponse.text();

        try {
          const responseData = JSON.parse(responseText);
          const sanitizedData = sanitizeApiResponse(responseData);

          return NextResponse.json(sanitizedData, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers,
          });
        } catch {
          if (containsPII(responseText)) {
            return NextResponse.json(
              { error: 'Response contains sensitive data and cannot be displayed' },
              { status: 500 }
            );
          }
          return response;
        }
      }

      return response;
    } catch (error) {
      safeLogError('PII protection middleware error', error, { route: req.url });
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  };
}

export function createSecureErrorResponse(error: any, message: string = 'An error occurred'): NextResponse {
  safeLogError(message, error);

  return NextResponse.json(
    { error: message },
    { status: 500 }
  );
}