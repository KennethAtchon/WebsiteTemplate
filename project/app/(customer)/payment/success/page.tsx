"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { OrderCreator } from './_components/order-creator';
import { OrderConfirmation } from './_components/order-confirmation';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import Link from "next/link";

/**
 * Payment success content component that handles order creation and confirmation
 * @returns JSX.Element - The payment success content based on URL parameters
 */
function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const orderId = searchParams.get('order_id');

  // Step 4: Show order confirmation from database
  if (orderId) {
    return (
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1 bg-gradient-to-br from-green-50 to-teal-50 py-12">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <OrderConfirmation orderId={orderId} />
            </div>
          </div>
        </main>
        <FooterCustom />
      </div>
    );
  }
  
  // Step 2: Create order from cart
  if (sessionId) {
    return (
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1 bg-gradient-to-br from-green-50 to-teal-50 py-12">
          <div className="container mx-auto px-4">
            <div className="max-w-4xl mx-auto">
              <OrderCreator sessionId={sessionId} />
            </div>
          </div>
        </main>
        <FooterCustom />
      </div>
    );
  }
  
  // Error state - missing required parameters
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1 bg-gradient-to-br from-red-50 to-orange-50 py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <Card className="border-red-200">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-red-600 mb-4">
                    <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h1 className="text-2xl font-bold text-red-800 mb-2">Invalid Payment Link</h1>
                  <p className="text-red-600 mb-6">
                    This payment confirmation link is missing required information. 
                    Please ensure you accessed this page from a valid payment flow.
                  </p>
                  <div className="flex gap-4 justify-center">
                    <Button asChild>
                      <Link href="/therapies">
                        Start New Order
                      </Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/account">
                        View Account
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}

/**
 * Payment success page component with loading state and Suspense wrapper
 * @returns JSX.Element - The complete payment success page
 */
export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1 flex items-center justify-center bg-gradient-to-br from-green-50 to-teal-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading payment confirmation...</p>
          </div>
        </main>
        <FooterCustom />
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  );
}