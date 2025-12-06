/**
 * Terms of Service Page - Modern SaaS Design
 *
 * Terms of service page with modern SaaS styling.
 */

import { Metadata } from "next";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent } from "@/shared/components/ui/card";
import { FileText, Scale, AlertTriangle, CheckCircle2 } from "lucide-react";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Terms of Service - CalcPro Calculator Suite",
  description:
    "Read our terms of service to understand the legal agreement for using CalcPro's professional financial calculation tools.",
  canonical: process.env.NEXT_PUBLIC_BASE_URL
    ? `${process.env.NEXT_PUBLIC_BASE_URL}/terms`
    : "/terms",
});

// Enable static generation with revalidation
export const revalidate = 3600; // Revalidate every hour

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
        <div className="container relative py-16 md:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <Badge className="mb-6 bg-primary/10 text-primary border-primary/20 px-4 py-1.5">
              <Scale className="w-4 h-4 mr-2" />
              Legal Terms
            </Badge>

            <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              Terms of
              <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
                Service
              </span>
            </h1>

            <p className="text-xl text-muted-foreground md:text-2xl max-w-2xl mx-auto">
              Please read these terms carefully before using our services.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <span>Legal Agreement</span>
              </div>
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-primary" />
                <span>Fair Terms</span>
              </div>
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-primary" />
                <span>Important Disclaimers</span>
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
                <h2 className="text-3xl font-bold mb-4">Acceptance of Terms</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  By using CalcPro services, you agree to comply with and be
                  bound by these Terms of Service. If you do not agree, please
                  do not use our services.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">Use of Services</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  You agree to use our services only for lawful purposes and in
                  a way that does not infringe the rights of others or restrict
                  their use and enjoyment of the services.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">User Accounts</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  You are responsible for maintaining the confidentiality of
                  your account information and for all activities that occur
                  under your account.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">Subscription Terms</h2>
                <p className="text-lg text-muted-foreground leading-relaxed mb-4">
                  Subscriptions are billed monthly or annually based on your
                  selected plan. You can cancel your subscription at any time.
                </p>
                <ul className="space-y-2 text-muted-foreground">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>14-day free trial available for all plans</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>Cancel anytime with no penalties</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>14-day money-back guarantee</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <span>
                      Access continues until end of billing period after
                      cancellation
                    </span>
                  </li>
                </ul>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">
                  Intellectual Property
                </h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  All content and materials provided through CalcPro services
                  are the property of CalcPro or its licensors and are protected
                  by intellectual property laws.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">
                  Limitation of Liability
                </h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  CalcPro provides calculation tools for informational purposes.
                  We are not liable for any damages arising from the use or
                  inability to use our services, except as required by law.
                  Calculations should be verified independently for critical
                  decisions.
                </p>
              </section>

              <section>
                <h2 className="text-3xl font-bold mb-4">Contact Us</h2>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  If you have any questions about these Terms of Service, please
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
