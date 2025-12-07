"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useState } from "react";
import { useApp } from "@/shared/contexts/app-context";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { useAuthenticatedFetch } from "@/features/auth/hooks/use-authenticated-fetch";
import { debugLog } from "@/shared/utils/debug";
import { useTranslations } from "next-intl";

// Constants - SaaS Calculator App
const COMPANY_NAME = "CalcPro";
const COMPANY_FULL_NAME = "CalcPro Calculator Suite";
const COMPANY_TAGLINE = "Professional calculation tools for modern businesses";
const CONTACT_INFO = {
  address: {
    street: "123 Business Street",
    city: "San Francisco, CA 94105",
  },
  phone: "+1 (555) 123-4567",
  email: "support@calcpro.com",
} as const;
const BUSINESS_HOURS = "Monday - Friday: 9:00 AM - 6:00 PM PST";
const ADMIN_VERIFY_ENDPOINT = "/api/admin/verify";
const ADMIN_DASHBOARD_ROUTE = "/admin/dashboard";
const SIGN_IN_ROUTE = "/sign-in";

/**
 * Custom footer component with company information, navigation, and admin access.
 * Includes contact details, business hours, quick links, and admin verification modal.
 */
export default function FooterCustom() {
  const t = useTranslations();
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminCode, setAdminCode] = useState("");
  const { user } = useApp();
  const router = useRouter();
  const { authenticatedFetch, authenticatedFetchJson } =
    useAuthenticatedFetch();

  /**
   * Handles admin button click - checks existing admin access or prompts for authentication.
   */
  const handleAdminClick = async () => {
    if (user) {
      // Check if user already has admin role
      try {
        const response = await authenticatedFetch(ADMIN_VERIFY_ENDPOINT, {
          method: "GET",
        });

        if (response.ok) {
          // User already has admin access
          router.push(ADMIN_DASHBOARD_ROUTE);
        } else {
          // User doesn't have admin access, show verification modal
          setIsAdminModalOpen(true);
        }
      } catch (error) {
        debugLog.error(
          "Error checking admin access",
          { service: "footer-custom", operation: "handleAdminClick" },
          error
        );
        // On error, show the modal as fallback
        setIsAdminModalOpen(true);
      }
    } else {
      // Redirect unauthenticated users to sign-in
      router.push(SIGN_IN_ROUTE);
    }
  };

  /**
   * Handles admin code submission and verification.
   */
  const handleAdminCodeSubmit = async () => {
    if (!user || !adminCode.trim()) {
      alert(t("shared.footer.admin.please.enter.code"));
      return;
    }

    try {
      // Verify admin code and set role
      const result = await authenticatedFetchJson<{
        success: boolean;
        error?: string;
      }>(ADMIN_VERIFY_ENDPOINT, {
        method: "POST",
        body: JSON.stringify({ adminCode: adminCode.trim() }),
      });

      if (result.success) {
        setIsAdminModalOpen(false);
        setAdminCode("");
        // Force token refresh to get new claims
        await user.getIdToken(true);
        router.push(ADMIN_DASHBOARD_ROUTE);
      } else {
        alert(result.error || t("shared.footer.admin.invalid.code"));
      }
    } catch (error) {
      debugLog.error(
        "Error verifying admin code",
        { service: "footer-custom", operation: "handleAdminCodeSubmit" },
        error
      );
      alert(t("shared.footer.admin.error.verifying"));
    }

    setAdminCode("");
  };

  return (
    <footer className="border-t bg-white">
      <div className="container py-8 md:py-12">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-5">
          <div>
            <div className="flex items-center gap-2">
              <Heart className="h-6 w-6 text-teal-600" />
              <span className="text-xl font-bold">{COMPANY_NAME}</span>
            </div>
            <p className="mt-4 text-gray-700">{COMPANY_TAGLINE}</p>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-bold">
              {t("shared.footer.product")}
            </h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/pricing"
                  className="text-gray-700 hover:text-teal-600"
                >
                  {t("navigation.pricing")}
                </Link>
              </li>
              <li>
                <Link
                  href="/calculator"
                  className="text-gray-700 hover:text-teal-600"
                >
                  {t("shared.footer.calculators")}
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-gray-700 hover:text-teal-600">
                  {t("navigation.faq")}
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-gray-700 hover:text-teal-600"
                >
                  {t("navigation.contact")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-bold">
              {t("shared.footer.resources")}
            </h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/features"
                  className="text-gray-700 hover:text-teal-600"
                >
                  {t("navigation.features")}
                </Link>
              </li>
              <li>
                <Link
                  href="/api/docs"
                  className="text-gray-700 hover:text-teal-600"
                >
                  {t("shared.footer.api.documentation")}
                </Link>
              </li>
              <li>
                <Link
                  href="/support"
                  className="text-gray-700 hover:text-teal-600"
                >
                  {t("shared.footer.support")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-bold">
              {t("shared.footer.contact")}
            </h3>
            <address className="not-italic">
              <p className="mb-2 text-gray-700">
                {CONTACT_INFO.address.street}
              </p>
              <p className="mb-2 text-gray-700">{CONTACT_INFO.address.city}</p>
              <p className="mb-2 text-gray-700">
                <a
                  href={`tel:${CONTACT_INFO.phone.replace(/\D/g, "")}`}
                  className="hover:text-teal-600"
                >
                  {CONTACT_INFO.phone}
                </a>
              </p>
              <p className="text-gray-700">
                <a
                  href={`mailto:${CONTACT_INFO.email}`}
                  className="hover:text-teal-600"
                >
                  {CONTACT_INFO.email}
                </a>
              </p>
            </address>
          </div>
          <div>
            <h3 className="mb-4 text-lg font-bold">
              {t("shared.footer.hours")}
            </h3>
            <ul className="space-y-2 text-gray-700">
              <li>{BUSINESS_HOURS}</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t pt-8 md:flex-row">
          <p className="text-center text-gray-700 md:text-left">
            &copy; {new Date().getFullYear()}{" "}
            {t("shared.footer.copyright", { company: COMPANY_FULL_NAME })}
          </p>
          <div className="flex gap-4">
            <Link href="/privacy" className="text-gray-700 hover:text-teal-600">
              {t("navigation.privacy")}
            </Link>
            <Link href="/terms" className="text-gray-700 hover:text-teal-600">
              {t("navigation.terms")}
            </Link>
            <button
              onClick={handleAdminClick}
              className="text-gray-700 hover:text-teal-600"
            >
              {t("shared.footer.admin")}
            </button>
          </div>
        </div>
      </div>

      <Dialog open={isAdminModalOpen} onOpenChange={setIsAdminModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("shared.footer.admin.access")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              {t("shared.footer.admin.enter.code")}
            </p>
            <Input
              type="password"
              placeholder={t("shared.footer.admin.code.placeholder")}
              value={adminCode}
              onChange={(e) => setAdminCode(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleAdminCodeSubmit()}
            />
            <div className="flex gap-2 justify-end">
              <Button
                variant="outline"
                onClick={() => setIsAdminModalOpen(false)}
              >
                {t("common.cancel")}
              </Button>
              <Button onClick={handleAdminCodeSubmit}>
                {t("shared.footer.admin.access.button")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </footer>
  );
}
