/**
 * Payment Cancel Page - Modern SaaS Design
 *
 * Page shown when user cancels the checkout process.
 * Optimized: Server component (static content only).
 */

import { Metadata } from "next";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { XCircle, ArrowLeft, HelpCircle, ArrowRight } from "lucide-react";
import Link from "next/link";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Checkout Cancelled - CalcPro Calculator Suite",
  description:
    "Your checkout was cancelled. No charges were made. Return to pricing or contact us for assistance.",
});

// Enable static generation with revalidation
export const revalidate = 3600; // Revalidate every hour

export default function PaymentCancelPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="mx-auto max-w-2xl">
            {/* Cancel Message */}
            <Card className="border-2 bg-gradient-to-br from-amber-500/5 to-orange-500/5">
              <CardContent className="p-12 text-center">
                <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-amber-500/10">
                  <XCircle className="h-12 w-12 text-amber-600" />
                </div>
                <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl">
                  Checkout Cancelled
                </h1>
                <p className="mb-8 text-lg text-muted-foreground">
                  No charges were made. Your subscription was not activated.
                </p>

                {/* Actions */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Button asChild size="lg" className="h-12 shadow-lg">
                    <Link href="/pricing">
                      <ArrowLeft className="mr-2 h-5 w-5" />
                      Back to Pricing
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="outline"
                    size="lg"
                    className="h-12 border-2"
                  >
                    <Link href="/contact">
                      Need Help?
                      <HelpCircle className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Why Cancel? */}
            <Card className="mt-6 border-2">
              <CardContent className="p-6">
                <h2 className="mb-4 text-xl font-semibold">Have Questions?</h2>
                <div className="space-y-4">
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <p className="mb-2 font-medium">14-Day Free Trial</p>
                    <p className="text-sm text-muted-foreground">
                      Try CalcPro risk-free for 14 days. No credit card required
                      to start.
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <p className="mb-2 font-medium">Cancel Anytime</p>
                    <p className="text-sm text-muted-foreground">
                      You can cancel your subscription at any time with no
                      penalties or fees.
                    </p>
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <p className="mb-2 font-medium">Money-Back Guarantee</p>
                    <p className="text-sm text-muted-foreground">
                      Not satisfied? Get a full refund within 14 days of
                      purchase.
                    </p>
                  </div>
                </div>
                <Button asChild className="mt-6 w-full" variant="outline">
                  <Link href="/pricing">
                    View Plans
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
