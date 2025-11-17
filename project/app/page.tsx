import Link from "next/link";
import { Metadata } from "next";
import { Button } from '@/shared/components/ui/button';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';
import { generateBusinessMetadata } from '@/shared/services/seo/metadata';

export const metadata: Metadata = generateBusinessMetadata({
  canonical: process.env.NEXT_PUBLIC_BASE_URL || '[BASE_URL]',
});

export default async function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1">
        <section className="container py-32">
          <div className="text-center space-y-8">
            <h1 className="text-5xl font-bold">
              Welcome to Your Business
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Professional services tailored to your needs
            </p>
            <div className="flex gap-4 justify-center">
              <Button asChild size="lg">
                <Link href="/products">Browse Products</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/contact">Contact Us</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
