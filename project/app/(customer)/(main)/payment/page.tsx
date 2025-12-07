/**
 * Payment Page - Modern SaaS Design
 *
 * Main payment processing page with modern SaaS styling.
 * Optimized: Server component (static content only).
 */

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
import { PageLayout } from "@/shared/components/layout/page-layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { createPageMetadata } from "@/shared/services/seo/page-metadata";
import { getTranslations } from "next-intl/server";

const { metadata } = createPageMetadata({
  title: "Payment - CalcPro Calculator Suite",
  description:
    "Complete your payment securely. SSL encrypted, PCI compliant payment processing powered by Stripe.",
  path: "/payment",
});

export const revalidate = 3600;
export { metadata };

export default async function PaymentPage() {
  const t = await getTranslations();
  return (
    <PageLayout variant="customer">
      <div className="container mx-auto px-4 py-16 md:py-24 max-w-3xl">
        <div className="mb-8">
          <Button variant="ghost" asChild>
            <Link href="/checkout">
              <ArrowLeft className="mr-2 h-4 w-4" />
              {t("payment.back.to.checkout")}
            </Link>
          </Button>
        </div>

        {/* Header */}
        <div className="mb-8 text-center">
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 px-4 py-1.5">
            <Lock className="w-4 h-4 mr-2" />
            {t("payment.secure.payment")}
          </Badge>
          <h1 className="mb-4 text-4xl font-bold tracking-tight md:text-5xl">
            {t("payment.complete.your.payment")}
          </h1>
          <p className="text-lg text-muted-foreground">
            {t("payment.secure.processing")}
          </p>
        </div>

        {/* Payment Card */}
        <Card className="border-2 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              {t("payment.information")}
            </CardTitle>
            <CardDescription>{t("payment.processed.securely")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Security Features */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                  <Shield className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="font-semibold text-sm">
                    {t("payment.ssl.encrypted")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("payment.bank.level.security")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                  <CheckCircle2 className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-sm">
                    {t("payment.secure.processing.badge")}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("payment.pci.compliant")}
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Form Placeholder */}
            <div className="rounded-lg border-2 border-dashed bg-muted/30 p-12 text-center">
              <Sparkles className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
              <p className="mb-2 font-medium">{t("payment.processing")}</p>
              <p className="text-sm text-muted-foreground">
                {t("payment.form.will.be.integrated")}
              </p>
            </div>

            {/* Trust Indicators */}
            <div className="space-y-2 rounded-lg border bg-primary/5 p-4">
              <p className="text-sm font-semibold">
                {t("payment.your.payment.is.secure")}
              </p>
              <ul className="space-y-1 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                  {t("payment.never.store.card")}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                  {t("payment.protected.by.stripe")}
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                  {t("payment.pci.dss.level.1")}
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  );
}
