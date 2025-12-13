/**
 * Sign Up Page - Modern SaaS Design
 *
 * Modern sign-up page with form validation and Google OAuth support.
 */

"use client";

import { useState, useEffect } from "react";
import { useApp } from "@/shared/contexts/app-context";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  ArrowLeft,
  UserPlus,
  Sparkles,
  Loader2,
} from "lucide-react";
import { debugLog } from "@/shared/utils/debug";
import { useTranslations } from "next-intl";

const REDIRECT_PATH = "/";
const SIGN_IN_PATH = "/sign-in";
const MIN_PASSWORD_LENGTH = 6;

export default function SignUpPage() {
  const t = useTranslations();
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");

  const { signUp, signInWithGoogle, user, authLoading } = useApp();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get("redirect_url");

  // Redirect authenticated users away from sign-up page
  useEffect(() => {
    if (!authLoading && user) {
      // User is already authenticated, redirect them
      // Use window.location.href to ensure session cookie is available
      const destination = redirectUrl
        ? decodeURIComponent(redirectUrl)
        : REDIRECT_PATH;
      window.location.href = destination;
    }
  }, [user, authLoading, redirectUrl]);

  const validatePassword = (
    password: string,
    confirmPassword: string
  ): string | null => {
    if (password !== confirmPassword) {
      return t("auth_passwords_do_not_match");
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      return t("auth_password_min_length", { min: MIN_PASSWORD_LENGTH });
    }

    return null;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const passwordError = validatePassword(password, confirmPassword);
    if (passwordError) {
      setError(passwordError);
      setLoading(false);
      return;
    }

    try {
      await signUp(email, password, name);
      // Use window.location.href instead of router.push to ensure session cookie
      // is available when the server renders the next page
      const destination = redirectUrl || REDIRECT_PATH;
      window.location.href = destination;
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : t("auth_create_account_failed");
      debugLog.error(
        "Sign-up failed",
        {
          service: "auth",
          operation: "signUp",
        },
        error
      );
      setError(errorMessage);
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setLoading(true);
    setError("");

    try {
      await signInWithGoogle();
      // Use window.location.href instead of router.push to ensure session cookie
      // is available when the server renders the next page
      const destination = redirectUrl || REDIRECT_PATH;
      window.location.href = destination;
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : t("auth_sign_up_google_failed");
      debugLog.error(
        "Google sign-up failed",
        {
          service: "auth",
          operation: "signInWithGoogle",
        },
        error
      );
      setError(errorMessage);
      setLoading(false);
    }
  };

  // Show loading state while checking authentication or if user is authenticated (will redirect)
  if (authLoading || user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-background via-background to-muted/20">
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md space-y-6">
          {/* Back Link */}
          <div className="flex items-center justify-center">
            <Button variant="ghost" asChild>
              <Link href="/" className="text-sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                {t("auth_back_to_home")}
              </Link>
            </Button>
          </div>

          {/* Sign Up Card */}
          <Card className="border-2 shadow-lg">
            <CardHeader className="space-y-3 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                <UserPlus className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="text-3xl font-bold">
                {t("auth_create_account")}
              </CardTitle>
              <CardDescription className="text-base">
                {t("auth_sign_up_description")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium">
                    {t("auth_full_name")}
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder={t("auth_enter_full_name")}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    disabled={loading}
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    {t("forms_email")}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder={t("auth_enter_email")}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={loading}
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium">
                    {t("forms_password")}
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder={t("auth_create_password", {
                        min: MIN_PASSWORD_LENGTH,
                      })}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={loading}
                      minLength={MIN_PASSWORD_LENGTH}
                      className="h-11 pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={loading}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="confirmPassword"
                    className="text-sm font-medium"
                  >
                    {t("auth_confirm_password")}
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder={t("auth_confirm_password_placeholder")}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      disabled={loading}
                      className="h-11 pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      disabled={loading}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                {error && (
                  <Alert variant="destructive" className="border-2">
                    <AlertDescription className="font-medium">
                      {error}
                    </AlertDescription>
                  </Alert>
                )}

                <Button
                  type="submit"
                  className="w-full h-11 font-semibold shadow-sm"
                  disabled={loading}
                >
                  {loading
                    ? t("auth_creating_account")
                    : t("auth_create_account_button")}
                </Button>
              </form>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    {t("auth_or_continue_with")}
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                className="w-full h-11 border-2"
                onClick={handleGoogleSignUp}
                disabled={loading}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
                {t("auth_continue_with_google")}
              </Button>

              <div className="text-center text-sm pt-2">
                <span className="text-muted-foreground">
                  {t("auth_have_account")}{" "}
                </span>
                <Link
                  href={SIGN_IN_PATH}
                  className="text-primary hover:underline font-medium"
                >
                  {t("navigation_signIn")}
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Trust Indicators */}
          <div className="flex items-center justify-center gap-6 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>{t("auth_free_trial")}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>{t("auth_no_credit_card")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
