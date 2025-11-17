"use client";

import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { CheckCircle } from 'lucide-react';
import Link from "next/link";

export default function PaymentSuccessPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1 bg-gradient-to-br from-green-50 to-teal-50 py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="mb-4">
                    <CheckCircle className="w-16 h-16 text-green-600 mx-auto" />
                  </div>
                  <h1 className="text-3xl font-bold mb-4">Payment Successful!</h1>
                  <p className="text-muted-foreground mb-6">
                    Thank you for your order. Your payment has been processed successfully.
                  </p>
                  <div className="flex gap-4 justify-center">
                    <Button asChild>
                      <Link href="/account">View Orders</Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/">Continue Shopping</Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <FooterCustom />
    </div>
  );
}
