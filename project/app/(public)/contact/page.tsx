/**
 * Contact Page - Modern SaaS Design
 *
 * Contact page with modern SaaS styling and contact form.
 * Optimized: Server component with client form component.
 */

import { Metadata } from "next";
import NavBar from "@/shared/components/layout/navbar";
import FooterCustom from "@/shared/components/layout/footer-custom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  Mail,
  Phone,
  MessageSquare,
  HelpCircle,
  ArrowRight,
} from "lucide-react";
import ContactPageClient from "@/features/contact/components/ContactPageClient";
import { generateBusinessMetadata } from "@/shared/services/seo/metadata";

export const metadata: Metadata = generateBusinessMetadata({
  title: "Contact Us - CalcPro Calculator Suite",
  description:
    "Get in touch with CalcPro. Have questions? We'd love to hear from you. Send us a message and we'll respond as soon as possible.",
  canonical: process.env.NEXT_PUBLIC_BASE_URL
    ? `${process.env.NEXT_PUBLIC_BASE_URL}/contact`
    : "/contact",
});

// Enable static generation with revalidation
export const revalidate = 3600; // Revalidate every hour

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <NavBar />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-purple-500/5 to-blue-500/5" />
          <div className="container relative py-16 md:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-sm backdrop-blur-sm">
                <MessageSquare className="h-4 w-4 text-primary" />
                <span className="text-muted-foreground">
                  We're here to help
                </span>
              </div>
              <h1 className="mb-6 text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
                Get in Touch
              </h1>
              <p className="text-xl text-muted-foreground md:text-2xl max-w-2xl mx-auto">
                Have questions? We'd love to hear from you. Send us a message
                and we'll respond as soon as possible.
              </p>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className="container py-16 md:py-24">
          <div className="mx-auto max-w-6xl">
            <div className="grid gap-8 lg:grid-cols-3">
              {/* Contact Form */}
              <div className="lg:col-span-2">
                <Card className="border-2">
                  <CardHeader>
                    <CardTitle className="text-2xl flex items-center gap-2">
                      <MessageSquare className="h-5 w-5 text-primary" />
                      Send us a Message
                    </CardTitle>
                    <CardDescription>
                      Fill out the form below and we'll get back to you within
                      24 hours
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ContactPageClient />
                  </CardContent>
                </Card>
              </div>

              {/* Contact Information */}
              <div className="space-y-6">
                <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
                  <CardHeader>
                    <CardTitle className="text-xl">
                      Contact Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
                        <Mail className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold mb-1">Email</p>
                        <p className="text-sm text-muted-foreground">
                          support@calcpro.com
                        </p>
                        <a
                          href="mailto:support@calcpro.com"
                          className="text-sm text-primary hover:underline flex items-center gap-1 mt-1"
                        >
                          Send email
                          <ArrowRight className="h-3 w-3" />
                        </a>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
                        <Phone className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold mb-1">Phone</p>
                        <p className="text-sm text-muted-foreground">
                          (123) 456-7890
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Mon-Fri, 9am-5pm EST
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10">
                        <HelpCircle className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold mb-1">Support</p>
                        <p className="text-sm text-muted-foreground">
                          Available 24/7 via email
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Priority support for Pro & Enterprise
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Help Resources */}
                <Card className="border-2">
                  <CardHeader>
                    <CardTitle className="text-lg">Need Help?</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <a
                      href="/faq"
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ArrowRight className="h-4 w-4" />
                      Visit our FAQ page
                    </a>
                    <a
                      href="/pricing"
                      className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ArrowRight className="h-4 w-4" />
                      View pricing plans
                    </a>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
