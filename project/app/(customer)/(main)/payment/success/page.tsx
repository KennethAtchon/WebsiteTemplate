/**
 * Payment Success Page - Modern SaaS Design
 * 
 * Success page after payment completion (both subscriptions and one-time orders).
 * 
 * ARCHITECTURE NOTE:
 * ==================
 * This page handles BOTH subscription and one-time order payments.
 * 
 * When a subscription checkout completes:
 *   - Firebase Extension automatically creates subscription in Firestore
 *   - Firebase Extension sets custom claims (stripeRole)
 *   - NO Order record is created in Prisma (by design)
 * 
 * When a one-time purchase completes:
 *   - OrderCreator component creates Order in Prisma
 *   - One-time orders are tracked separately from subscriptions
 * 
 * Separation:
 *   - Subscriptions → Firestore (no OrderCreator needed)
 *   - One-time Orders → Prisma (uses OrderCreator component)
 */

"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { OrderCreator } from '@/features/payments/components/success/order-creator';
import { SubscriptionSuccess } from '@/features/payments/components/success/subscription-success';
import { OrderSuccess } from '@/features/payments/components/success/order-success';

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [paymentType, setPaymentType] = useState<'subscription' | 'order' | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  useEffect(() => {
    const id = searchParams.get('session_id');
    const type = searchParams.get('type');
    const oid = searchParams.get('order_id');
    
    setSessionId(id);
    setPaymentType(type === 'subscription' ? 'subscription' : 'order');
    setOrderId(oid);
  }, [searchParams]);

  // Show OrderCreator for one-time orders if we don't have an order_id yet
  const needsOrderCreation = paymentType === 'order' && sessionId && !orderId;

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="mx-auto max-w-2xl">
            {/* Order Creator for one-time purchases */}
            {needsOrderCreation && <OrderCreator sessionId={sessionId} />}

            {/* Render appropriate success component only when not creating order */}
            {!needsOrderCreation && (
              <>
                {paymentType === 'subscription' ? (
                  <SubscriptionSuccess sessionId={sessionId} />
                ) : (
                  <OrderSuccess sessionId={sessionId} orderId={orderId} />
                )}
              </>
            )}
          </div>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
