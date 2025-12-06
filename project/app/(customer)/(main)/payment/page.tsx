/**
 * Payment Page - Modern SaaS Design
 *
 * Main payment processing page with modern SaaS styling.
 * Optimized: Server component (static content only).
 */

import { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Shield,
  Lock,
  CheckCircle2,
  CreditCard,
  Sparkles,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Payment - CalcPro Calculator Suite",
  description:
    "Complete your payment securely. SSL encrypted, PCI compliant payment processing powered by Stripe.",
});

export default function PaymentPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-16 md:py-24 max-w-3xl">
          <div className="mb-8">
            <Button variant="ghost" asChild>
              <Link href="/checkout">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Checkout
              </Link>
            </Button>
          </div>

          {/* Header */}
          <div className="mb-8 text-center">
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 px-4 py-1.5">
              <Lock className="w-4 h-4 mr-2" />
              Secure Payment
            </Badge>
            <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl">
              Complete Your Payment
            </h1>
            <p className="text-lg text-muted-foreground">
              Secure payment processing powered by Stripe
            </p>
          </div>

          {/* Payment Card */}
          <Card className="border-2 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                Payment Information
              </CardTitle>
              <CardDescription>
                Your payment is processed securely through Stripe
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Security Features */}
              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                    <Shield className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">SSL Encrypted</p>
                    <p className="text-xs text-muted-foreground">
                      Bank-level security
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                    <CheckCircle2 className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-sm">Secure Processing</p>
                    <p className="text-xs text-muted-foreground">
                      PCI compliant
                    </p>
                  </div>
                </div>
              </div>

              {/* Payment Form Placeholder */}
              <div className="rounded-lg border-2 border-dashed bg-muted/30 p-12 text-center">
                <Sparkles className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                <p className="mb-2 font-medium">Payment Processing</p>
                <p className="text-sm text-muted-foreground">
                  Payment form will be integrated here with Stripe Elements
                </p>
              </div>

              {/* Trust Indicators */}
              <div className="space-y-2 rounded-lg border bg-primary/5 p-4">
                <p className="text-sm font-semibold">Your payment is secure</p>
                <ul className="space-y-1 text-xs text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                    We never store your card details
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                    Protected by Stripe's security infrastructure
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3 w-3 text-green-600" />
                    PCI DSS Level 1 compliant
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
