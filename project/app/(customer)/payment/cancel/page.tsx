"use client";

import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Button } from '@/shared/components/ui/button';
import { XCircle } from 'lucide-react';
import Link from "next/link";

export default function PaymentCancelPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1 bg-gradient-to-br from-red-50 to-orange-50 py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-2xl mx-auto">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="mb-4">
                    <XCircle className="w-16 h-16 text-red-600 mx-auto" />
                  </div>
                  <h1 className="text-3xl font-bold mb-4">Payment Cancelled</h1>
                  <p className="text-muted-foreground mb-6">
                    Your payment was cancelled. No charges were made.
                  </p>
                  <div className="flex gap-4 justify-center">
                    <Button asChild>
                      <Link href="/checkout">Try Again</Link>
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/">Return Home</Link>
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
