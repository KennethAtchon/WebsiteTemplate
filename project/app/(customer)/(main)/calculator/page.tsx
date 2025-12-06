/**
 * Calculator Page - Modern SaaS Design
 *
 * Main calculator page with calculator type selection and usage tracking.
 * Optimized: Server component with client components for interactivity.
 */

import { Metadata } from "next";
import { Calculator } from "lucide-react";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { CalculatorInteractive } from "./calculator-interactive";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Financial Calculators - Professional Calculator Suite",
  description:
    "Professional calculation tools for mortgages, loans, investments, and retirement planning.",
});

export default function CalculatorPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-7xl">
          {/* Header Section - Server Component */}
          <div className="mb-8 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <Calculator className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
                  Financial Calculators
                </h1>
                <p className="text-lg text-muted-foreground mt-1">
                  Professional calculation tools for mortgages, loans,
                  investments, and retirement planning
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Calculator Section - Client Component */}
          <CalculatorInteractive />
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
