"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCart } from "@/shared/components/layout/cart-context";
import { CreditCard, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { PaymentService, CustomerData } from "@/features/payments/services";
import { ProductDetails } from "@/features/payments/services/cart-utils";
import { debugLog } from "@/shared/utils/debug";

// Constants
const COMPONENT_NAME = "StripePaymentFallback";

const TIMEOUTS = {
  therapyLoad: 30000, // 30 seconds
  paymentProcess: 60000, // 60 seconds
  redirectDelay: 2000, // 2 seconds
} as const;

const RETRY_CONFIG = {
  maxAttempts: 3,
  baseDelay: 2000, // 2 seconds
} as const;

const PATHS = {
  success: "/payment/success",
  cancel: "/payment/cancel",
  checkout: "/checkout",
} as const;

const LABELS = {
  titles: {
    connectionError: "Connection Error",
    requestTimeout: "Request Timeout",
    validationError: "Validation Error",
    paymentError: "Payment Error",
    genericError: "Error",
    settingUpPayment: "Setting up your payment",
    retryingPayment: "Retrying Payment Setup",
  },
  buttons: {
    tryAgain: "Try Again",
    retrying: "Retrying...",
    returnToCheckout: "Return to Checkout",
  },
  messages: {
    loadingTherapies: "⏳ Loading available therapies...",
    securingPayment: "🔒 Securing your payment with Stripe...",
    reconnecting: "🔄 Attempting to reconnect...",
    securityNotice: "🔒 Your payment information is secure and encrypted",
    missingOrderData: "No order data provided. Redirecting to checkout...",
    invalidOrderFormat: "Invalid order data format. Please try again from the checkout page.",
    authRequired: "Authentication required. Please sign in and try again.",
  },
  processingStages: {
    initializing: "Initializing...",
    validatingOrderData: "Validating order data...",
    waitingForTherapies: "Waiting for therapies to load...",
    validatingCart: "Validating cart items...",
    creatingPaymentService: "Creating payment service...",
    processingPayment: "Processing payment...",
    paymentComplete: "Payment completed successfully!",
  },
  errors: {
    invalidOrderData: "Invalid order data format",
    missingCustomerInfo: "Missing required customer information",
    invalidEmail: "Invalid email address format",
    invalidZip: "Invalid ZIP code format",
    emptyCart: "Cart is empty. Please add items before checkout.",
    networkError: "Network connection error. Please check your internet connection.",
    timeoutError: "Request timed out. This may be due to slow network or server issues.",
    unavailableItems: "Some items in your cart are no longer available.",
    paymentServiceError: "Payment service error. Please try again.",
    unexpectedError: "An unexpected error occurred",
    therapyTimeout: "Timeout waiting for therapies to load",
    paymentTimeout: "Payment processing timed out",
  },
  validation: {
    attemptedTimes: "Attempted",
    time: "time",
    times: "times",
    attemptOf: "Attempt",
    of: "of",
    debugDetails: "Debug Details",
    missingFields: "Missing fields:",
    invalidEmail: "Invalid email:",
    invalidZip: "Invalid ZIP:",
    productsNotFound: "Products not found:",
    invalidItems: "Invalid items in cart:",
    invalidPrice: "invalid price:",
    invalidQuantity: "invalid quantity:",
  },
} as const;

const VALIDATION = {
  emailRegex: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  zipRegex: /^\d{5}(-\d{4})?$/,
  requiredFields: ["name", "email", "address", "city", "state", "zip"],
  pollInterval: 100,
} as const;

interface StripePaymentConfig {
  successUrl: string;
  cancelUrl: string;
}

interface ErrorState {
  message: string;
  type: "validation" | "network" | "timeout" | "payment" | "unknown";
  retryable: boolean;
  details?: string;
}

interface ValidOrderData extends CustomerData {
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

export default function StripePaymentFallback() {
  debugLog.debug("StripePaymentFallback component mounted", { component: COMPONENT_NAME });

  const router = useRouter();
  const searchParams = useSearchParams();
  const { cartItems, isAuthenticated, userId, getProductDetails, subtotal, loadingTherapies } = useCart();

  // Enhanced state management
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<ErrorState | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);
  const [processingStage, setProcessingStage] = useState<string>(LABELS.processingStages.initializing);
  
  // Refs for cleanup and timeout management
  const timeoutRefs = useRef<Set<NodeJS.Timeout>>(new Set());
  const isUnmountedRef = useRef(false);
  
  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      isUnmountedRef.current = true;
      const timeouts = timeoutRefs.current;
      timeouts.forEach(timeout => clearTimeout(timeout));
    };
  }, []);
  
  // Stripe payment configuration with rules - moved outside component or memoized
  const paymentConfig: StripePaymentConfig = useMemo(() => {
    debugLog.debug("Creating payment config", { component: COMPONENT_NAME });
    return {
      successUrl: `${window.location.origin}${PATHS.success}`,
      cancelUrl: `${window.location.origin}${PATHS.cancel}`,
    };
  }, []);

  // Utility function for setting timeouts with cleanup
  const safeSetTimeout = useCallback((callback: () => void, delay: number): NodeJS.Timeout => {
    const timeout = setTimeout(() => {
      if (!isUnmountedRef.current) {
        callback();
      }
      timeoutRefs.current.delete(timeout);
    }, delay);
    timeoutRefs.current.add(timeout);
    return timeout;
  }, []);

  // Order data validation function
  const validateOrderData = useCallback((data: any): { isValid: boolean; error?: ErrorState; validData?: ValidOrderData } => {
    debugLog.debug("Validating order data", { component: COMPONENT_NAME, hasData: !!data });

    if (!data || typeof data !== "object") {
      return {
        isValid: false,
        error: {
          message: LABELS.errors.invalidOrderData,
          type: "validation",
          retryable: false,
          details: "Order data is missing or not an object"
        }
      };
    }

    const missingFields = VALIDATION.requiredFields.filter(field => !data[field] || typeof data[field] !== "string" || data[field].trim() === "");

    if (missingFields.length > 0) {
      return {
        isValid: false,
        error: {
          message: LABELS.errors.missingCustomerInfo,
          type: "validation",
          retryable: false,
          details: `${LABELS.validation.missingFields} ${missingFields.join(", ")}`
        }
      };
    }

    // Email validation
    if (!VALIDATION.emailRegex.test(data.email)) {
      return {
        isValid: false,
        error: {
          message: LABELS.errors.invalidEmail,
          type: "validation",
          retryable: false,
          details: `${LABELS.validation.invalidEmail} ${data.email}`
        }
      };
    }

    // ZIP code validation (basic US ZIP)
    if (!VALIDATION.zipRegex.test(data.zip)) {
      return {
        isValid: false,
        error: {
          message: LABELS.errors.invalidZip,
          type: "validation",
          retryable: false,
          details: `${LABELS.validation.invalidZip} ${data.zip}`
        }
      };
    }

    return {
      isValid: true,
      validData: {
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        phone: data.phone?.trim() || undefined,
        address: data.address.trim(),
        city: data.city.trim(),
        state: data.state.trim(),
        zip: data.zip.trim(),
        notes: data.notes?.trim() || undefined,
        contactMethod: data.contactMethod?.trim() || undefined,
      } as ValidOrderData
    };
  }, []);

  // Enhanced error handling function
  const handleError = useCallback((error: unknown, context: string): ErrorState => {
    debugLog.error(`Error in ${context}`, { component: COMPONENT_NAME, error });

    if (error instanceof Error) {
      // Network errors
      if (error.message.includes("fetch") || error.message.includes("network") || error.message.includes("NetworkError")) {
        return {
          message: LABELS.errors.networkError,
          type: "network",
          retryable: true,
          details: error.message
        };
      }

      // Timeout errors
      if (error.message.includes("timeout") || error.message.includes("Timeout")) {
        return {
          message: LABELS.errors.timeoutError,
          type: "timeout",
          retryable: true,
          details: error.message
        };
      }

      // Payment-specific errors
      if (error.message.includes("Product not found") || error.message.includes("cart")) {
        return {
          message: LABELS.errors.unavailableItems,
          type: "validation",
          retryable: false,
          details: error.message
        };
      }

      // Stripe/Payment errors
      if (error.message.includes("stripe") || error.message.includes("payment") || error.message.includes("checkout")) {
        return {
          message: LABELS.errors.paymentServiceError,
          type: "payment",
          retryable: true,
          details: error.message
        };
      }

      return {
        message: error.message,
        type: "unknown",
        retryable: true,
        details: error.stack
      };
    }

    return {
      message: LABELS.errors.unexpectedError,
      type: "unknown",
      retryable: true,
      details: String(error)
    };
  }, []);

  // Retry mechanism with exponential backoff
  const retryWithBackoff = useCallback(
    async (operation: () => Promise<any>, context: string, maxAttempts: number = RETRY_CONFIG.maxAttempts): Promise<any> => {
      let lastError: unknown;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          setRetryCount(attempt - 1);
          if (attempt > 1) {
            setIsRetrying(true);
            setProcessingStage(`Retrying ${context} (attempt ${attempt}/${maxAttempts})...`);
          }

          const result = await operation();
          setIsRetrying(false);
          return result;
        } catch (error) {
          lastError = error;
          debugLog.warn(`${context} attempt ${attempt}/${maxAttempts} failed`, { component: COMPONENT_NAME, error });

          if (attempt < maxAttempts) {
            const delay = RETRY_CONFIG.baseDelay * Math.pow(2, attempt - 1); // Exponential backoff
            await new Promise(resolve => safeSetTimeout(() => resolve(undefined), delay));
          }
        }
      }

      setIsRetrying(false);
      throw lastError;
    },
    [safeSetTimeout]
  );

  // Adapter function to convert TherapyData to ProductDetails with retry
  const adaptProductDetails = useCallback((id: string): ProductDetails | undefined => {
    const therapy = getProductDetails(id);
    if (!therapy) {
      debugLog.error("Product not found in adaptProductDetails", {
        component: COMPONENT_NAME,
        productId: id,
        availableItems: cartItems.map(item => ({ id: item.id, quantity: item.quantity })),
        loadingTherapies
      });
      return undefined;
    }

    // Validate therapy data
    if (!therapy.id || !therapy.name || therapy.price === undefined || therapy.price === null) {
      debugLog.error("Invalid therapy data", { component: COMPONENT_NAME, productId: id, therapy });
      return undefined;
    }

    return {
      id: therapy.id,
      name: therapy.name,
      description: therapy.description || "",
      price: therapy.price.toString(),
    };
  }, [getProductDetails, cartItems, loadingTherapies]);

  // Wait for therapies to load with timeout
  const waitForTherapiesToLoad = useCallback((): Promise<void> => {
    return new Promise((resolve, reject) => {
      if (!loadingTherapies) {
        resolve();
        return;
      }

      const timeoutId = safeSetTimeout(() => {
        if (checkInterval) clearInterval(checkInterval);
        reject(new Error(`${LABELS.errors.therapyTimeout} after ${TIMEOUTS.therapyLoad}ms`));
      }, TIMEOUTS.therapyLoad);

      const checkInterval = setInterval(() => {
        if (!loadingTherapies) {
          clearInterval(checkInterval);
          timeoutRefs.current.delete(timeoutId);
          clearTimeout(timeoutId);
          resolve();
        }
      }, VALIDATION.pollInterval);
    });
  }, [loadingTherapies, safeSetTimeout]);

  // Enhanced payment processing with comprehensive error handling
  const processPayment = useCallback(async (validOrderData: ValidOrderData): Promise<void> => {
    return retryWithBackoff(async () => {
      setProcessingStage(LABELS.processingStages.waitingForTherapies);
      await waitForTherapiesToLoad();

      setProcessingStage(LABELS.processingStages.validatingCart);
      // Comprehensive cart validation
      if (cartItems.length === 0) {
        throw new Error(LABELS.errors.emptyCart);
      }

      // Check each cart item for valid product details
      const invalidItems: string[] = [];
      const missingItems: string[] = [];

      for (const item of cartItems) {
        const productDetails = adaptProductDetails(item.id);
        if (!productDetails) {
          missingItems.push(item.id);
        } else {
          // Validate price
          const price = parseFloat(productDetails.price);
          if (isNaN(price) || price <= 0) {
            invalidItems.push(`${productDetails.name} (${LABELS.validation.invalidPrice} ${productDetails.price})`);
          }

          // Validate quantity
          if (item.quantity <= 0 || !Number.isInteger(item.quantity)) {
            invalidItems.push(`${productDetails.name} (${LABELS.validation.invalidQuantity} ${item.quantity})`);
          }
        }
      }

      if (missingItems.length > 0) {
        throw new Error(`${LABELS.validation.productsNotFound} ${missingItems.join(", ")}. Please refresh and try again.`);
      }

      if (invalidItems.length > 0) {
        throw new Error(`${LABELS.validation.invalidItems} ${invalidItems.join(", ")}`);
      }

      setProcessingStage(LABELS.processingStages.creatingPaymentService);
      const paymentService = new PaymentService(
        userId!,
        cartItems,
        adaptProductDetails,
        subtotal
      );

      setProcessingStage(LABELS.processingStages.processingPayment);
      
      // Add timeout for payment processing
      const paymentPromise = paymentService.processPayment(validOrderData, {
        successUrl: paymentConfig.successUrl,
        cancelUrl: paymentConfig.cancelUrl,
        collectShippingAddress: false,
        allowPromotionCodes: false,
      });

      const timeoutPromise = new Promise<never>((_, reject) => {
        safeSetTimeout(() => {
          reject(new Error(`${LABELS.errors.paymentTimeout} after ${TIMEOUTS.paymentProcess}ms`));
        }, TIMEOUTS.paymentProcess);
      });

      await Promise.race([paymentPromise, timeoutPromise]);

      setProcessingStage(LABELS.processingStages.paymentComplete);
    }, "payment processing");
  }, [
    retryWithBackoff,
    waitForTherapiesToLoad,
    cartItems,
    adaptProductDetails,
    userId,
    subtotal,
    paymentConfig,
    safeSetTimeout
  ]);

  // Get order data and immediately start payment process
  useEffect(() => {
    const handleInitialPayment = async (orderDataParam: any) => {
      try {
        // Reset states
        setError(null);
        setRetryCount(0);
        setIsRetrying(false);
        setProcessingStage(LABELS.processingStages.validatingOrderData);

        // Validate authentication
        if (!isAuthenticated || !userId) {
          setError({
            message: LABELS.messages.authRequired,
            type: "validation",
            retryable: false,
            details: `isAuthenticated: ${isAuthenticated}, userId: ${userId}`
          });
          return;
        }

        // Validate and parse order data
        const validation = validateOrderData(orderDataParam);
        if (!validation.isValid || !validation.validData) {
          setError(validation.error!);
          return;
        }

        setIsProcessing(true);
        await processPayment(validation.validData);

      } catch (error) {
        const errorState = handleError(error, 'handleInitialPayment');
        setError(errorState);
        setIsProcessing(false);
      }
    };

    const formDataParam = searchParams.get('orderData');
    if (formDataParam) {
      try {
        const decoded = JSON.parse(decodeURIComponent(formDataParam));
        handleInitialPayment(decoded);
      } catch (parseError) {
        const errorState = handleError(parseError, 'parsing order data');
        setError({
          ...errorState,
          message: LABELS.messages.invalidOrderFormat,
          retryable: false
        });
      }
    } else {
      setError({
        message: LABELS.messages.missingOrderData,
        type: "validation",
        retryable: false,
        details: "orderData parameter missing from URL"
      });

      safeSetTimeout(() => {
        if (!isUnmountedRef.current) {
          router.push(PATHS.checkout);
        }
      }, TIMEOUTS.redirectDelay);
    }
  }, [
    searchParams,
    isAuthenticated,
    userId,
    validateOrderData,
    processPayment,
    handleError,
    safeSetTimeout,
    router
  ]);

  // Manual retry function
  const handleRetry = useCallback(() => {
    if (!error?.retryable) return;
    
    setError(null);
    setRetryCount(0);
    setIsRetrying(false);
    
    // Re-trigger the effect by forcing a re-run
    const formDataParam = searchParams.get('orderData');
    if (formDataParam) {
      try {
        const decoded = JSON.parse(decodeURIComponent(formDataParam));
        const validation = validateOrderData(decoded);
        if (validation.isValid && validation.validData) {
          setIsProcessing(true);
          processPayment(validation.validData);
        }
      } catch (parseError) {
        const errorState = handleError(parseError, 'retry parsing order data');
        setError(errorState);
      }
    }
  }, [error?.retryable, searchParams, validateOrderData, processPayment, handleError]);


  // Enhanced error display with retry functionality
  if (error) {
    const getErrorIcon = () => {
      switch (error.type) {
        case "network":
          return <AlertCircle className="h-12 w-12 mx-auto text-orange-600" />;
        case "timeout":
          return <AlertCircle className="h-12 w-12 mx-auto text-yellow-600" />;
        case "validation":
          return <AlertCircle className="h-12 w-12 mx-auto text-red-600" />;
        case "payment":
          return <CreditCard className="h-12 w-12 mx-auto text-red-600" />;
        default:
          return <AlertCircle className="h-12 w-12 mx-auto text-red-600" />;
      }
    };

    const getErrorTitle = () => {
      switch (error.type) {
        case "network":
          return LABELS.titles.connectionError;
        case "timeout":
          return LABELS.titles.requestTimeout;
        case "validation":
          return LABELS.titles.validationError;
        case "payment":
          return LABELS.titles.paymentError;
        default:
          return LABELS.titles.genericError;
      }
    };

    return (
      <main className="flex-1 bg-gradient-to-br from-gray-50 to-white py-16 md:py-24">
        <div className="container">
          <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="mb-4">
              {getErrorIcon()}
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">{getErrorTitle()}</h2>
            <p className="text-gray-600 mb-4">{error.message}</p>
            
            {/* Show retry count if retrying */}
            {retryCount > 0 && (
              <p className="text-sm text-gray-500 mb-4">
                {LABELS.validation.attemptedTimes} {retryCount} {retryCount !== 1 ? LABELS.validation.times : LABELS.validation.time}
              </p>
            )}

            {/* Error details for debugging (only in development) */}
            {process.env.NODE_ENV === "development" && error.details && (
              <details className="mb-4 text-left">
                <summary className="text-sm text-gray-500 cursor-pointer">{LABELS.validation.debugDetails}</summary>
                <pre className="text-xs text-gray-400 mt-2 bg-gray-100 p-2 rounded overflow-auto max-h-32">
                  {error.details}
                </pre>
              </details>
            )}
            
            <div className="space-y-3">
              {/* Retry button for retryable errors */}
              {error.retryable && !isRetrying && (
                <Button 
                  onClick={handleRetry}
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
                  disabled={isProcessing}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  {LABELS.buttons.tryAgain}
                </Button>
              )}
              
              {/* Show retry in progress */}
              {isRetrying && (
                <Button 
                  disabled
                  className="w-full bg-gradient-to-r from-blue-600 to-blue-700 opacity-75"
                >
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  {LABELS.buttons.retrying}
                </Button>
              )}
              
              {/* Return to checkout button */}
              <Button
                onClick={() => router.push(PATHS.checkout)}
                variant={error.retryable ? "outline" : "default"}
                className={error.retryable ? "" : "w-full bg-gradient-to-r from-teal-600 to-teal-700"}
              >
                {LABELS.buttons.returnToCheckout}
              </Button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // Enhanced loading state with progress indicators
  return (
    <main className="flex-1 bg-gradient-to-br from-gray-50 to-white py-16 md:py-24">
      <div className="container">
        <div className="max-w-md mx-auto bg-white rounded-2xl shadow-xl p-8 text-center">
          {/* Loading spinner */}
          <div className="relative mb-6">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600 mx-auto"></div>
            {isRetrying && (
              <div className="absolute -top-1 -right-1">
                <div className="bg-blue-600 text-white rounded-full p-1">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                </div>
              </div>
            )}
          </div>
          
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            {isRetrying ? LABELS.titles.retryingPayment : LABELS.titles.settingUpPayment}
          </h2>
          
          {/* Progress indicator */}
          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-2">
              {processingStage}
            </div>
            
            {/* Show retry count if applicable */}
            {isRetrying && retryCount > 0 && (
              <div className="text-xs text-blue-600">
                {LABELS.validation.attemptOf} {retryCount + 1} {LABELS.validation.of} {RETRY_CONFIG.maxAttempts}
              </div>
            )}
          </div>

          {/* Progress bar (visual representation) */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
            <div 
              className="bg-gradient-to-r from-teal-600 to-teal-700 h-2 rounded-full transition-all duration-500"
              style={{ 
                width: isProcessing ? '75%' : loadingTherapies ? '25%' : '50%' 
              }}
            />
          </div>

          {/* Status messages */}
          <div className="text-sm text-gray-500 space-y-1">
            {loadingTherapies && (
              <p>{LABELS.messages.loadingTherapies}</p>
            )}
            {isProcessing && !loadingTherapies && (
              <p>{LABELS.messages.securingPayment}</p>
            )}
            {isRetrying && (
              <p>{LABELS.messages.reconnecting}</p>
            )}
          </div>

          {/* Safety notice */}
          <div className="mt-6 p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-500">
              {LABELS.messages.securityNotice}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
