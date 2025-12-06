/**
 * Payment Success Page - Modern SaaS Design
 *
 * Success page after payment completion (both subscriptions and one-time orders).
 * Optimized: Server component with client component for interactivity.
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

import { Metadata } from "next";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { PaymentSuccessInteractive } from "./payment-success-interactive";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Payment Success - CalcPro Calculator Suite",
  description:
    "Your payment was successful. Thank you for your purchase!",
});

export default function PaymentSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-16 md:py-24">
          <PaymentSuccessInteractive />
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
