"use client";

import Link from "next/link";
import { ArrowLeft, Shield, Lock, CheckCircle } from "lucide-react";
import { Button } from '@/shared/components/ui/button';
import { Badge } from '@/shared/components/ui/badge';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import AuthGate from '@/features/auth/components/auth-gate';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/components/ui/card';

export default function PaymentPage() {
  return (
    <AuthGate requireAuth>
      <div className="flex min-h-screen flex-col">
        <NavBar />
        <main className="flex-1">
          <div className="container mx-auto px-4 py-16">
            <div className="max-w-2xl mx-auto">
              <div className="mb-8">
                <Button variant="ghost" asChild>
                  <Link href="/checkout">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Checkout
                  </Link>
                </Button>
              </div>

              <div className="text-center mb-8">
                <Badge variant="secondary" className="bg-teal-100 text-teal-800 mb-4">
                  <Lock className="w-4 h-4 mr-2" />
                  Secure Payment
                </Badge>
                <h1 className="text-4xl font-bold mb-4">Complete Your Payment</h1>
                <p className="text-muted-foreground">
                  Secure payment processing for your order.
                </p>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Payment Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <p className="text-muted-foreground text-center py-8">
                      Payment processing will be implemented here.
                    </p>
                    <div className="flex items-center justify-center gap-8 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Shield className="w-5 h-5 text-teal-600" />
                        <span>SSL Encrypted</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-teal-600" />
                        <span>Secure Processing</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </main>
        <FooterCustom />
      </div>
    </AuthGate>
  );
}
