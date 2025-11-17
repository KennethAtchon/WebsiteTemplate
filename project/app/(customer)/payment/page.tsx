import React, { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Shield, Lock, CheckCircle } from "lucide-react";
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import AuthGate from '@/features/auth/components/auth-gate';
import StripePaymentFallback from "./_components/StripePaymentFallback";

/**
 * Loading fallback component for payment page
 * @returns JSX.Element - Loading spinner and message
 */
function PaymentLoadingFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      <span className="ml-3 text-gray-600">Loading payment page...</span>
    </div>
  );
}

/**
 * Payment page component with Stripe integration and security features
 * @returns JSX.Element - The complete payment page
 */
export default function PaymentPage() {
  return (
    
      <AuthGate requireAuth>
        <div className="flex min-h-screen flex-col">
          <NavBar />

          {/* Hero Section */}
          <section className="relative overflow-hidden bg-gradient-to-br from-teal-50/90 via-white/80 to-blue-50/90 py-12 md:py-20">
            <div className="absolute inset-0 bg-white/60"></div>
            <div className="container relative">
              <div className="mx-auto max-w-4xl text-center">
                <Button asChild variant="ghost" size="sm" className="mb-6">
                  <Link href="/checkout">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Checkout
                  </Link>
                </Button>

                <Badge variant="secondary" className="bg-teal-100 text-teal-800 hover:bg-teal-200 px-4 py-2 mb-6">
                  <Lock className="w-4 h-4 mr-2" />
                  Secure Payment
                </Badge>

                <h1 className="text-4xl font-bold tracking-tight text-gray-900 md:text-5xl lg:text-6xl leading-tight">
                  Complete Your{" "}
                  <span className="bg-gradient-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                    Payment
                  </span>
                </h1>

                <p className="mt-6 text-xl text-gray-700 max-w-2xl mx-auto leading-relaxed">
                  Secure payment processing for your wellness services.
                </p>

                <div className="mt-8 flex items-center justify-center gap-8 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-teal-600" />
                    <span>SSL Encrypted</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-teal-600" />
                    <span>Secure Processing</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Lock className="w-5 h-5 text-teal-600" />
                    <span>PCI Compliant</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          
            <Suspense fallback={<PaymentLoadingFallback />}>
              <StripePaymentFallback />
            </Suspense>
          

          <FooterCustom />
        </div>
      </AuthGate>
    
  );
}