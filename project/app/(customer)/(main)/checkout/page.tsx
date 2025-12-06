/**
 * Checkout Page - Modern SaaS Design
 *
 * Handles both subscription and one-time order checkouts.
 * Optimized: Server component with client component for interactivity.
 */

import { CheckoutInteractive } from "./checkout-interactive";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";

const { metadata } = createPageMetadata({
  title: "Checkout - CalcPro Calculator Suite",
  description:
    "Complete your subscription or one-time purchase. Secure checkout powered by Stripe.",
  path: "/checkout",
});

export const revalidate = 3600;
export { metadata };

export default function CheckoutPage() {
  return (
    <PageLayout variant="customer">
      <div className="container mx-auto px-4 py-8 md:py-12 max-w-6xl">
        <CheckoutInteractive />
      </div>
    </PageLayout>
  );
}
