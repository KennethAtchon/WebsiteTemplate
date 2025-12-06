/**
 * About Page - Modern SaaS Design
 *
 * Company mission, team information, and calculator expertise.
 */

import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { PageLayout } from "@/shared/components/layout/page-layout";
import { HeroSection } from "@/shared/components/layout/hero-section";
import { Section } from "@/shared/components/custom-ui/section";
import { FeatureCard } from "@/shared/components/custom-ui/feature-card";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { Card, CardContent } from "@/shared/components/ui/card";
import {
  Target,
  Users,
  Award,
  ArrowRight,
  Sparkles,
  Calculator,
  TrendingUp,
  Shield,
} from "lucide-react";

const { metadata } = createPageMetadata({
  title: "About Us - CalcPro Calculator Suite",
  description:
    "Learn about CalcPro, our mission to provide professional financial calculation tools, and our commitment to accuracy and reliability.",
  path: "/about",
});

export const revalidate = 3600;
export { metadata };

const VALUES = [
  {
    icon: Target,
    title: "Accuracy First",
    description:
      "We use industry-standard formulas and rigorous testing to ensure every calculation is precise and reliable.",
  },
  {
    icon: Shield,
    title: "Security & Privacy",
    description:
      "Your financial data is encrypted and secure. We never share your calculations with third parties.",
  },
  {
    icon: TrendingUp,
    title: "Continuous Improvement",
    description:
      "We regularly update our calculators with new features and improvements based on user feedback.",
  },
  {
    icon: Users,
    title: "User-Centric",
    description:
      "Every feature is designed with our users in mind. We prioritize ease of use and professional results.",
  },
];

const TEAM_HIGHLIGHTS = [
  {
    title: "Financial Experts",
    description:
      "Our team includes certified financial planners and software engineers with decades of combined experience.",
  },
  {
    title: "Technology Leaders",
    description:
      "Built with modern technology and best practices to ensure reliability, security, and performance.",
  },
  {
    title: "Customer Focused",
    description:
      "We listen to our users and continuously improve based on feedback and real-world usage patterns.",
  },
];

export default function AboutPage() {
  return (
    <PageLayout variant="public">
      <HeroSection
        badge={{ icon: Sparkles, text: "Our Story" }}
        title={
          <>
            About{" "}
            <span className="block bg-gradient-to-r from-primary via-purple-600 to-blue-600 bg-clip-text text-transparent mt-2">
              CalcPro
            </span>
          </>
        }
        description="Professional financial calculation tools built for accuracy, reliability, and ease of use."
      />

      {/* Mission Section */}
      <Section>
        <Card className="border-2 bg-gradient-to-br from-primary/5 to-purple-500/5">
          <CardContent className="p-8 md:p-12">
            <div className="mb-6 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <Target className="h-8 w-8 text-primary" />
            </div>
            <h2 className="mb-4 text-3xl font-bold tracking-tight">
              Our Mission
            </h2>
            <p className="mb-4 text-lg text-muted-foreground leading-relaxed">
              At CalcPro, we believe that everyone deserves access to
              professional-grade financial calculation tools. Whether you're
              planning a mortgage, analyzing an investment, or preparing for
              retirement, our calculators provide the accuracy and reliability
              you need to make informed financial decisions.
            </p>
            <p className="text-lg text-muted-foreground leading-relaxed">
              We combine industry-standard formulas with modern technology to
              deliver a seamless experience that professionals trust and
              individuals can rely on. Our commitment to accuracy, security, and
              user experience drives everything we do.
            </p>
          </CardContent>
        </Card>
      </Section>

      {/* Values Section */}
      <Section variant="muted" padding="default">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            Our Values
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            The principles that guide everything we do
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value, index) => {
            const Icon = value.icon;
            return (
              <FeatureCard
                key={index}
                icon={Icon}
                title={value.title}
                description={value.description}
                hoverable
              />
            );
          })}
        </div>
      </Section>

      {/* Expertise Section */}
      <Section>
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            Why Choose CalcPro?
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
            Built by experts, trusted by professionals
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {TEAM_HIGHLIGHTS.map((highlight, index) => (
            <FeatureCard
              key={index}
              icon={Award}
              title={highlight.title}
              description={highlight.description}
              hoverable
            />
          ))}
        </div>
      </Section>

      {/* Calculator Expertise */}
      <Section variant="gradient" padding="default">
        <Card className="border-2">
          <CardContent className="p-8 md:p-12">
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <Calculator className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="text-3xl font-bold tracking-tight">
                  Calculator Expertise
                </h2>
                <p className="text-muted-foreground">
                  Industry-standard formulas, rigorously tested
                </p>
              </div>
            </div>
            <div className="space-y-4 text-lg text-muted-foreground">
              <p>
                Our calculators are built using industry-standard formulas and
                best practices from financial planning, real estate, and
                investment management. Every calculation is tested for accuracy
                and validated against known benchmarks.
              </p>
              <p>
                We understand that financial decisions require precision. That's
                why we've invested in creating calculators that professionals
                trust and individuals can rely on. From mortgage amortization to
                retirement planning, our tools provide the detailed analysis you
                need.
              </p>
              <p>
                Whether you're a financial advisor helping clients, a real
                estate professional analyzing properties, or an individual
                planning your financial future, CalcPro provides the accuracy
                and reliability you need to make informed decisions.
              </p>
            </div>
          </CardContent>
        </Card>
      </Section>

      {/* CTA Section */}
      <Section maxWidth="2xl">
        <div className="text-center">
          <h2 className="mb-4 text-3xl font-bold tracking-tight md:text-4xl">
            Ready to Experience CalcPro?
          </h2>
          <p className="mb-8 text-lg text-muted-foreground">
            Join thousands of professionals who trust CalcPro for their
            financial calculations.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" className="saas-button">
              <Link href="/pricing">
                View Pricing Plans
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="saas-button">
              <Link href="/contact">Contact Us</Link>
            </Button>
          </div>
        </div>
      </Section>
    </PageLayout>
  );
}
