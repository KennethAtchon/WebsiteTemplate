/**
 * Privacy Policy Page - Modern SaaS Design
 *
 * Privacy policy page with modern SaaS styling.
 */

import { Metadata } from "next";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Shield, Lock, Eye, CheckCircle2 } from "lucide-react";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Privacy Policy - CalcPro Calculator Suite",
  description:
    "Learn how CalcPro protects your privacy and handles your personal information. Your data security is our priority.",
  canonical: process.env.NEXT_PUBLIC_BASE_URL
    ? `${process.env.NEXT_PUBLIC_BASE_URL}/privacy`
    : "/privacy",
});

// Enable static generation with revalidation
export const revalidate = 3600; // Revalidate every hour

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
        <div className="container relative py-16 md:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <Badge className="mb-6 bg-primary/10 text-primary border-primary/20 px-4 py-1.5">
              <Shield className="w-4 h-4 mr-2" />
              Privacy & Security
            </Badge>

            <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              Privacy
              <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
                Policy
              </span>
            </h1>

            <p className="text-xl text-muted-foreground md:text-2xl max-w-2xl mx-auto">
              Your privacy is important to us. Learn how we protect and handle
              your personal information.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" />
                <span>Secure Data</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-5 h-5 text-primary" />
                <span>Protected Information</span>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5 text-primary" />
                <span>Transparent Practices</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="flex-1">
        <div className="container mx-auto max-w-4xl px-4 py-16 md:py-24">
          <Card className="border-2 shadow-lg">
            <CardContent className="p-8 md:p-12 space-y-8">
              <section>
                <h2 className="text-3xl font-bold mb-4">Introduction</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  We value your privacy and are committed to protecting your
                  personal information. This Privacy Policy explains how we
                  collect, use, and safeguard your data when you use CalcPro
                  services.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">
                  Information We Collect
                </h2>
                <p className="text-lg text-muted-foreground leading-relaxed mb-4">
                  We may collect personal information such as your name, email
                  address, and payment details when you use our services. We
                  also collect non-personal information such as browser type and
                  usage data.
                </p>
                <ul className="space-y-2 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Account information (name, email, password)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Payment and billing information</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Usage data and calculation history</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Device and browser information</span>
                  </li>
                </ul>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">
                  How We Use Your Information
                </h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  Your information is used to provide and improve our services,
                  process transactions, communicate with you, and comply with
                  legal obligations.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">Data Security</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  We implement appropriate security measures to protect your
                  data from unauthorized access, alteration, disclosure, or
                  destruction. All data is encrypted in transit and at rest.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">Your Rights</h2>
                <p className="text-lg text-muted-foreground leading-relaxed mb-4">
                  You have the right to access, correct, or delete your personal
                  information. You may also opt out of certain communications.
                </p>
                <ul className="space-y-2 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Access your personal data</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Request data correction or deletion</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Opt out of marketing communications</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Export your data</span>
                  </li>
                </ul>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">Contact Us</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  If you have any questions about this Privacy Policy, please
                  contact us at{" "}
                  <a
                    href="mailto:support@calcpro.com"
                    className="text-primary hover:underline"
                  >
                    support@calcpro.com
                  </a>
                  .
                </p>
              </section>
            </CardContent>
          </Card>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
