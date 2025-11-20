/**
 * Admin Subscriptions API Route - Modern SaaS Design
 * 
 * GET: List all subscriptions with filtering and pagination
 * Queries Firestore subscriptions collection managed by Firebase Stripe Extension
 * 
 * ARCHITECTURE NOTE:
 * ==================
 * This route queries Firestore for SUBSCRIPTIONS only.
 * 
 * For one-time orders:
 *   - Use: /api/admin/orders (queries Prisma)
 *   - Orders are stored in Prisma for one-time purchases
 * 
 * Separation:
 *   - Subscriptions → Firestore (this route, managed by Firebase Extension)
 *   - One-time Orders → Prisma (/api/admin/orders)
 * 
 * Subscriptions are automatically synced from Stripe to Firestore via Firebase Extension.
 * No manual sync needed - Firebase Extension handles all subscription lifecycle events.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/features/auth/services/firebase-middleware';
import { prisma } from '@/shared/services/db/prisma';
import { getFirestore } from 'firebase-admin/firestore';
import { debugLog } from '@/shared/utils/debug';
import { withAdminProtection } from '@/shared/middleware/api-route-protection';

async function getHandler(request: NextRequest) {
  const adminResult = await requireAdmin(request);
  if (adminResult instanceof NextResponse) {
    return adminResult;
  }

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const status = searchParams.get('status');
    const tier = searchParams.get('tier');
    const search = searchParams.get('search');

    const db = getFirestore();
    
    // Query all subscriptions from Firestore
    // Structure: customers/{uid}/subscriptions/{subscriptionId}
    const customersRef = db.collection('customers');
    const customersSnapshot = await customersRef.get();
    
    let allSubscriptions: any[] = [];
    
    // Collect all subscriptions from all customers
    for (const customerDoc of customersSnapshot.docs) {
      const subscriptionsRef = customerDoc.ref.collection('subscriptions');
      const subscriptionsSnapshot = await subscriptionsRef.get();
      
      for (const subDoc of subscriptionsSnapshot.docs) {
        const subData = subDoc.data();
        
        // Get user info from Prisma
        const dbUser = await prisma.user.findUnique({
          where: { firebaseUid: customerDoc.id },
          select: {
            id: true,
            name: true,
            email: true,
          },
        });
        
        // Extract tier from metadata or product metadata
        const tierFromMetadata = subData.metadata?.tier || 
          (subData.items?.data?.[0]?.price?.product?.metadata?.firebaseRole) ||
          'basic';
        
        const subscription = {
          id: subDoc.id,
          userId: customerDoc.id,
          user: dbUser || {
            id: customerDoc.id,
            name: subData.metadata?.userEmail || 'Unknown',
            email: subData.metadata?.userEmail || '',
          },
          tier: tierFromMetadata,
          status: subData.status || 'incomplete',
          stripeCustomerId: subData.customer,
          stripeSubscriptionId: subData.id,
          currentPeriodStart: subData.current_period_start 
            ? new Date(subData.current_period_start * 1000) 
            : null,
          currentPeriodEnd: subData.current_period_end 
            ? new Date(subData.current_period_end * 1000) 
            : null,
          createdAt: subData.created 
            ? new Date(subData.created * 1000) 
            : subDoc.createTime?.toDate() || new Date(),
          updatedAt: subData.updated 
            ? new Date(subData.updated * 1000) 
            : subDoc.updateTime?.toDate() || new Date(),
        };
        
        // Apply filters
        if (status && status !== 'all' && subscription.status !== status) {
          continue;
        }
        
        if (tier && tier !== 'all' && subscription.tier !== tier) {
          continue;
        }
        
        if (search) {
          const searchLower = search.toLowerCase();
          const matchesSearch = 
            subscription.userId.toLowerCase().includes(searchLower) ||
            subscription.stripeCustomerId?.toLowerCase().includes(searchLower) ||
            subscription.stripeSubscriptionId?.toLowerCase().includes(searchLower) ||
            subscription.user?.email?.toLowerCase().includes(searchLower);
          
          if (!matchesSearch) {
            continue;
          }
        }
        
        allSubscriptions.push(subscription);
      }
    }
    
    // Sort by createdAt descending
    allSubscriptions.sort((a, b) => 
      b.createdAt.getTime() - a.createdAt.getTime()
    );
    
    // Apply pagination
    const total = allSubscriptions.length;
    const skip = (page - 1) * limit;
    const paginatedSubscriptions = allSubscriptions.slice(skip, skip + limit);

    debugLog.info('Admin subscriptions fetched from Firestore', {
      service: 'admin-subscriptions-api',
      operation: 'GET',
      count: paginatedSubscriptions.length,
      total,
    });

    return NextResponse.json({
      subscriptions: paginatedSubscriptions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasMore: skip + paginatedSubscriptions.length < total,
      },
    });
  } catch (error) {
    debugLog.error('Error fetching admin subscriptions', {
      service: 'admin-subscriptions-api',
      operation: 'GET',
    }, error);

    return NextResponse.json(
      { error: 'Failed to fetch subscriptions' },
      { status: 500 }
    );
  }
}

// API Route Protection
export const GET = withAdminProtection(getHandler, {
  rateLimitType: 'admin'
});

