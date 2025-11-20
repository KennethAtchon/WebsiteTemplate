/**
 * Payment Success Page - Modern SaaS Design
 * 
 * Success page after subscription checkout completion.
 * 
 * ARCHITECTURE NOTE:
 * ==================
 * This page is for SUBSCRIPTION payments only.
 * 
 * When a subscription checkout completes:
 *   - Firebase Extension automatically creates subscription in Firestore
 *   - Firebase Extension sets custom claims (stripeRole)
 *   - NO Order record is created in Prisma (by design)
 * 
 * For one-time purchases:
 *   - Use OrderCreator component to create Order in Prisma
 *   - One-time orders are tracked separately from subscriptions
 * 
 * Separation:
 *   - Subscriptions → Firestore (this page, no OrderCreator needed)
 *   - One-time Orders → Prisma (use OrderCreator component)
 */

"use client";

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { CheckCircle2, Sparkles, ArrowRight, Calculator, Zap } from 'lucide-react';
import Link from "next/link";

export default function PaymentSuccessPage() {
  const searchParams = useSearchParams();
  const [sessionId, setSessionId] = useState<string | null>(null);

  useEffect(() => {
    const id = searchParams.get('session_id');
    setSessionId(id);
  }, [searchParams]);

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <div className="mx-auto max-w-2xl">
            {/* Success Animation */}
            <Card className="border-2 bg-gradient-to-br from-green-500/5 to-primary/5">
              <CardContent className="p-12 text-center">
                <div className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
                  <CheckCircle2 className="h-12 w-12 text-green-600" />
                </div>
                <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl">
                  Welcome to CalcPro!
                </h1>
                <p className="mb-8 text-lg text-muted-foreground">
                  Your subscription has been activated successfully. You now have full access to all features.
                </p>
                
                {/* Success Details */}
                <div className="mb-8 space-y-3 rounded-lg border bg-background/50 p-6">
                  <div className="flex items-center justify-center gap-2 text-sm">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span className="font-medium">Subscription Active</span>
                  </div>
                  {sessionId && (
                    <p className="text-xs text-muted-foreground">
                      Session ID: {sessionId.substring(0, 20)}...
                    </p>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Button asChild size="lg" className="h-12 shadow-lg">
                    <Link href="/calculator">
                      <Calculator className="mr-2 h-5 w-5" />
                      Start Calculating
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button asChild variant="outline" size="lg" className="h-12 border-2">
                    <Link href="/account">
                      <Zap className="mr-2 h-5 w-5" />
                      View Account
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Next Steps */}
            <Card className="mt-6 border-2">
              <CardContent className="p-6">
                <h2 className="mb-4 text-xl font-semibold">What's Next?</h2>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <span className="text-sm font-semibold text-primary">1</span>
                    </div>
                    <div>
                      <p className="font-medium">Explore Calculators</p>
                      <p className="text-sm text-muted-foreground">
                        Access mortgage, loan, investment, and retirement calculators
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <span className="text-sm font-semibold text-primary">2</span>
                    </div>
                    <div>
                      <p className="font-medium">Export Your Results</p>
                      <p className="text-sm text-muted-foreground">
                        Download calculations as PDF, Excel, or CSV files
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <span className="text-sm font-semibold text-primary">3</span>
                    </div>
                    <div>
                      <p className="font-medium">Manage Your Subscription</p>
                      <p className="text-sm text-muted-foreground">
                        View usage, update billing, or change your plan anytime
                      </p>
                    </div>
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
