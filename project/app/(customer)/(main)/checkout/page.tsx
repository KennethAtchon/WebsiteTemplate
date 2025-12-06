/**
 * Checkout Page - Modern SaaS Design
 *
 * Handles both subscription and one-time order checkouts.
 * Optimized: Server component with client component for interactivity.
 */

import { Metadata } from "next";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { CheckoutInteractive } from "./checkout-interactive";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Checkout - CalcPro Calculator Suite",
  description:
    "Complete your subscription or one-time purchase. Secure checkout powered by Stripe.",
});

export default function CheckoutPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-6xl">
          <CheckoutInteractive />
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
