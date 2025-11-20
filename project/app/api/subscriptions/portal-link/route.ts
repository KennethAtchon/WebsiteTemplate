/**
 * Customer Portal API Route
 * 
 * Creates a Stripe Customer Portal link for users to manage their subscriptions.
 * Uses Firebase Extension's createPortalLink function via HTTP call.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/features/auth/services/firebase-middleware';
import { debugLog } from '@/shared/utils/debug';
import { adminAuth } from '@/shared/services/firebase/admin';
import { withUserProtection } from '@/shared/middleware/api-route-protection';

async function postHandler(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof NextResponse) {
    return authResult; // Error response
  }

  try {
    // Get Firebase ID token from the authenticated user
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || 
                  request.cookies.get('__session')?.value;
    
    if (!token) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || request.nextUrl.origin;
    const projectId = process.env.FIREBASE_PROJECT_ID || 'gamma-didiservices';
    const region = 'us-central1'; // Default region for Firebase Extension
    
    // Firebase Extension callable function URL
    // Callable functions use this format: https://[region]-[project-id].cloudfunctions.net/[function-name]
    const functionUrl = `https://${region}-${projectId}.cloudfunctions.net/ext-firestore-stripe-payments-createPortalLink`;
    
    // Firebase callable functions expect data in a specific format
    const callableData = {
      data: {
        returnUrl: `${baseUrl}/account/subscription`,
        locale: 'auto',
      },
    };
    
    // Call Firebase Extension function via HTTP
    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(callableData),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(errorData.error?.message || errorData.error || `HTTP ${response.status}`);
    }

    const result = await response.json();

    debugLog.info('Portal link created', {
      service: 'subscriptions-portal',
      operation: 'POST',
      userId: authResult.user.id,
    });

    // Firebase callable functions return data in result.data
    const portalUrl = result.data?.url || result.url;
    
    if (!portalUrl) {
      throw new Error('No portal URL in response');
    }

    return NextResponse.json({ 
      url: portalUrl
    });
  } catch (error) {
    debugLog.error('Error creating portal link', {
      service: 'subscriptions-portal',
      operation: 'POST',
    }, error);

    return NextResponse.json(
      { error: 'Failed to create portal link' },
      { status: 500 }
    );
  }
}

// API Route Protection
export const POST = withUserProtection(postHandler, {
  rateLimitType: 'customer'
});

