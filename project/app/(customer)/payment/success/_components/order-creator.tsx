"use client";

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/shared/components/layout/cart-context';
import { useAuth } from '@/features/auth/components/firebase-provider';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { Card, CardContent } from '@/shared/components/ui/card';
import { debugLog } from '@/shared/utils/debug';

interface OrderCreatorProps {
  sessionId: string;
}

export function OrderCreator({ sessionId }: OrderCreatorProps) {
  const { cartItems, clearCart } = useCart();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(true);
  const [showError, setShowError] = useState(false);
  const orderCreationAttempted = useRef(false);
  const { authenticatedFetch } = useAuthenticatedFetch();

  // Redirect if not authenticated (like account page does)
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/sign-in');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    // Don't start order creation until auth is ready and we have a user
    if (!user || cartItems === undefined) return;
    
    // Prevent multiple order creation attempts
    if (orderCreationAttempted.current) return;
    orderCreationAttempted.current = true;

    const createOrder = async () => {
      try {
        debugLog.info("OrderCreator: Starting order creation", {
          component: "OrderCreator",
          sessionId,
          cartItemsCount: cartItems.length,
          userId: user?.uid
        });

        // Only set errors after we're properly initialized
        // These checks should not fail at this point since we wait for initialization
        if (!user?.uid) {
          throw new Error("User not authenticated");
        }

        // First check if an order already exists for this session ID
        // This handles the case where user revisits the success page and cart is already empty
        let orderRes;
        
        if (cartItems.length === 0) {
          // Cart is empty, check for existing order by calling API with empty therapies array
          // The API will return existing order if one exists for this stripeSessionId
          orderRes = await authenticatedFetch("/api/customer/orders/create", {
            method: "POST",
            body: JSON.stringify({
              therapies: [],
              status: "completed",
              stripeSessionId: sessionId,
            }),
          });
        } else {
          // Cart has items, proceed with normal order creation
          const itemsToProcess = cartItems.map((item) => ({
            therapyId: item.id,
            quantity: item.quantity,
          }));

          orderRes = await authenticatedFetch("/api/customer/orders/create", {
            method: "POST",
            body: JSON.stringify({
              therapies: itemsToProcess,
              status: "completed",
              stripeSessionId: sessionId,
            }),
          });
        }

        if (!orderRes.ok) {
          throw new Error(`Order creation failed with status ${orderRes.status}`);
        }

        const orderResult = await orderRes.json();
        const orderId = orderResult.order?.id || orderResult.id || orderResult.data?.id;

        if (!orderId) {
          throw new Error("No order ID returned from API");
        }

        // Clear cart ONLY after successful order creation
        if (cartItems.length > 0) {
          await clearCart();
        }

        debugLog.info("OrderCreator: Order created successfully", {
          component: "OrderCreator",
          orderId
        });

        // Redirect to the same page but with order_id parameter
        router.replace(`/payment/success?session_id=${sessionId}&order_id=${orderId}`);

      } catch (err) {
        debugLog.error("OrderCreator: Order creation failed", {
          component: "OrderCreator"
        }, err);
        
        setError(err instanceof Error ? err.message : "Failed to create order");
        setIsCreating(false);
        
        // Wait 2 seconds before showing the error to prevent premature error screens
        setTimeout(() => {
          setShowError(true);
        }, 2000);
      }
    };

    createOrder();
  }, [sessionId, cartItems, user, router, clearCart]);

  const handleRetry = () => {
    setError(null);
    setShowError(false);
    setIsCreating(true);
    orderCreationAttempted.current = false; // Reset the flag for retry
    // This will trigger the useEffect again
    window.location.reload();
  };

  // Only show error state after delay to prevent premature error screens
  if (showError && error) {
    return (
      <Card className="mb-8 border-red-200">
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="text-red-600 mb-4">
              <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-red-800 mb-2">Order Creation Failed</h3>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={handleRetry}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md"
            >
              Try Again
            </button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (authLoading || !user || cartItems === undefined) {
    return (
      <Card className="mb-8">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto mb-4"></div>
            <p className="text-gray-600">
              {authLoading ? "Loading authentication..." : "Loading..."}
            </p>
            <p className="text-sm text-gray-500 mt-2">
              {authLoading ? "Verifying your account" : "Initializing payment confirmation"}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!user) {
    return null; // Will redirect to sign-in
  }

  return (
    <Card className="mb-8">
      <CardContent className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Creating your order...</p>
          <p className="text-sm text-gray-500 mt-2">Please wait while we process your payment</p>
        </div>
      </CardContent>
    </Card>
  );
}