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

import { PaymentSuccessInteractive } from "./payment-success-interactive";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";

const { metadata } = createPageMetadata({
  title: "Payment Success - CalcPro Calculator Suite",
  description: "Your payment was successful. Thank you for your purchase!",
  path: "/payment/success",
});

export const revalidate = 3600;
export { metadata };

export default function PaymentSuccessPage() {
  return (
    <PageLayout variant="customer">
      <div className="container mx-auto px-4 py-16 md:py-24">
        <PaymentSuccessInteractive />
      </div>
    </PageLayout>
  );
}
