"use client";

import { useEffect, useState, useRef } from "react";
import { useAuth } from '@/features/auth/components/firebase-provider';
import { useCart } from '@/shared/components/layout/cart-context';
import { useAuthenticatedFetch } from '@/features/auth/hooks/use-authenticated-fetch';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';
import { Loader2, CheckCircle, XCircle } from "lucide-react";
import { Button } from '@/shared/components/ui/button';
import { debugLog } from '@/shared/utils/debug';
import type { CartItem } from '@/shared/components/layout/cart-context';

interface RequiredCustomerData {
  name: string;
  email: string;
  phone?: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  notes?: string;
  contactMethod?: string;
}

interface ProcessingScreenProps {
  customerData: RequiredCustomerData;
  cartItems: CartItem[];
  onComplete: (orderId: string) => void;
  onError: (error: string) => void;
}

type ProcessingStatus = 'processing' | 'success' | 'error';

const STATUS_MESSAGES = {
  processing: "Processing your request...",
  creating: "Creating your order...",
  success: "Order created successfully!",
  redirecting: "Redirecting to booking...",
  error: "An error occurred"
} as const;

export default function ProcessingScreen({
  customerData,
  cartItems,
  onComplete,
  onError,
}: ProcessingScreenProps) {
  const { user, loading: authLoading } = useAuth();
  const { clearCart } = useCart();
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [status, setStatus] = useState<ProcessingStatus>('processing');
  const [message, setMessage] = useState<string>(STATUS_MESSAGES.processing);
  const [errorDetails, setErrorDetails] = useState<string>('');
  const [showError, setShowError] = useState(false);
  const orderCreationAttempted = useRef(false);

  useEffect(() => {
    // Don't start order creation until auth is ready and we have a user
    if (!user || cartItems === undefined) return;

    // Prevent multiple order creation attempts
    if (orderCreationAttempted.current) return;
    orderCreationAttempted.current = true;

    const createOrder = async () => {
      try {
        setMessage(STATUS_MESSAGES.creating);

        debugLog.info("ProcessingScreen: Starting order creation", {
          component: "ProcessingScreen",
          cartItemsCount: cartItems.length,
          userId: user?.uid
        });

        // Validate user authentication
        if (!user?.uid) {
          throw new Error("User not authenticated");
        }

        // Prepare order data
        const orderData = {
          therapies: cartItems.map(item => ({
            therapyId: item.id,
            quantity: item.quantity,
          })),
          status: 'pending',
          skipPayment: true,
        };

        // Create order via API
        const response = await authenticatedFetch('/api/customer/orders/create', {
          method: 'POST',
          body: JSON.stringify(orderData),
        });

        if (!response.ok) {
          throw new Error(`Order creation failed with status ${response.status}`);
        }

        const result = await response.json();
        const orderId = result.order?.id || result.id || result.data?.id;

        if (!orderId) {
          throw new Error("No order ID returned from API");
        }

        // Clear cart ONLY after successful order creation
        if (cartItems.length > 0) {
          await clearCart();
        }

        debugLog.info("ProcessingScreen: Order created successfully", {
          component: "ProcessingScreen",
          orderId
        });

        setStatus('success');
        setMessage(STATUS_MESSAGES.success);

        // Wait a moment before redirecting
        setTimeout(() => {
          setMessage(STATUS_MESSAGES.redirecting);
          onComplete(orderId);
        }, 1500);

      } catch (err) {
        debugLog.error("ProcessingScreen: Order creation failed", {
          component: "ProcessingScreen"
        }, err);

        setStatus('error');
        setMessage(STATUS_MESSAGES.error);
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        setErrorDetails(errorMessage);

        // Wait 2 seconds before showing the error to prevent premature error screens
        setTimeout(() => {
          setShowError(true);
          onError(errorMessage);
        }, 2000);
      }
    };

    createOrder();
  }, [cartItems, user, onComplete, onError, clearCart]);

  const handleRetry = () => {
    setStatus('processing');
    setMessage(STATUS_MESSAGES.processing);
    setErrorDetails('');
    setShowError(false);
    orderCreationAttempted.current = false; // Reset the flag for retry
    // This will trigger the useEffect again
    window.location.reload();
  };

  // Show loading state while auth is loading
  if (authLoading || !user || cartItems === undefined) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mx-auto mb-4"></div>
              <p className="text-gray-600">
                {authLoading ? "Loading authentication..." : "Loading..."}
              </p>
              <p className="text-sm text-gray-500 mt-2">
                {authLoading ? "Verifying your account" : "Initializing order creation"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect to sign-in via AuthGate
  }

  // Only show error state after delay to prevent premature error screens
  if (showError && status === 'error') {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <Card className="max-w-md w-full mx-4 border-red-200">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="rounded-full p-2 bg-red-100">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <CardTitle className="text-xl font-bold text-red-800">
                Order Creation Failed
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-center py-4">
                <p className="text-lg font-medium text-gray-700">{message}</p>
                {errorDetails && (
                  <p className="text-sm text-red-600 mt-2">{errorDetails}</p>
                )}
              </div>
              <div className="space-y-3">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-800 text-center">
                    We couldn't process your order. Please try again or contact support.
                  </p>
                </div>
                <Button
                  onClick={handleRetry}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  Try Again
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <Card className="max-w-md w-full mx-4">
        <CardHeader>
          <div className="flex items-center gap-3 mb-2">
            <div className={`rounded-full p-2 ${
              status === 'processing' ? 'bg-blue-100' :
              status === 'success' ? 'bg-green-100' :
              'bg-red-100'
            }`}>
              {status === 'processing' && <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />}
              {status === 'success' && <CheckCircle className="h-6 w-6 text-green-600" />}
              {status === 'error' && <XCircle className="h-6 w-6 text-red-600" />}
            </div>
            <CardTitle className="text-xl font-bold text-gray-900">
              {status === 'processing' && 'Processing Order'}
              {status === 'success' && 'Success!'}
              {status === 'error' && 'Error'}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Status Message */}
            <div className="text-center py-4">
              <p className="text-lg font-medium text-gray-700">{message}</p>
            </div>

            {/* Progress Indicator for Processing */}
            {status === 'processing' && (
              <div className="space-y-2">
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-teal-500 to-blue-500 rounded-full animate-pulse w-3/4"></div>
                </div>
                <p className="text-xs text-gray-500 text-center">Please wait...</p>
              </div>
            )}

            {/* Success Message */}
            {status === 'success' && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm text-green-800 text-center">
                  Your order has been created. Redirecting to booking page...
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}