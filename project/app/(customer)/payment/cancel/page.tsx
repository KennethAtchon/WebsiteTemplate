import Link from "next/link";
import { AlertTriangle, ArrowLeft, RefreshCcw } from "lucide-react";
import { Button } from '@/shared/components/ui/button';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';

import React from 'react';

/**
 * Payment cancellation page component
 * @returns JSX.Element - The payment cancellation page
 */
export default function PaymentCancelPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />

      <main className="flex-1 py-16 md:py-24">
        <div className="container">
          <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="text-orange-600 mb-6">
              <AlertTriangle className="h-16 w-16 mx-auto" />
            </div>

            <h1 className="text-3xl font-bold text-gray-900 mb-4">Payment Cancelled</h1>

            <p className="text-lg text-gray-600 mb-8">
              Your payment was cancelled or could not be processed. Don't worry, no charges were made to your account.
            </p>
            
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-8">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5" />
                <div className="text-left">
                  <h3 className="font-medium text-amber-900 mb-1">What happened?</h3>
                  <p className="text-sm text-amber-700">
                    The payment process was interrupted. This could be due to:
                  </p>
                  <ul className="text-sm text-amber-700 mt-2 space-y-1">
                    <li>• Payment was cancelled by you</li>
                    <li>• Card was declined by your bank</li>
                    <li>• Network connection issues</li>
                    <li>• Browser or technical issues</li>
                  </ul>
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">What would you like to do?</h3>
              
              <div className="grid gap-4 sm:grid-cols-2">
                <Button asChild size="lg" className="bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800">
                  <Link href="/checkout">
                    <RefreshCcw className="mr-2 h-5 w-5" />
                    Try Payment Again
                  </Link>
                </Button>
                
                <Button asChild variant="outline" size="lg">
                  <Link href="/cart">
                    <ArrowLeft className="mr-2 h-5 w-5" />
                    Review Cart
                  </Link>
                </Button>
              </div>
              
              <div className="pt-4">
                <Button asChild variant="ghost">
                  <Link href="/therapies">
                    Continue Shopping
                  </Link>
                </Button>
              </div>
            </div>
            
            <div className="mt-8 pt-6 border-t border-gray-200">
              <p className="text-sm text-gray-500">
                Need help? <Link href="/contact" className="text-teal-600 hover:text-teal-700 font-medium">Contact our support team</Link>
              </p>
            </div>
          </div>
        </div>
      </main>

      <FooterCustom />
    </div>
  );
}