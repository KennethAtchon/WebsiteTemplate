import { Skeleton } from '@/shared/components/ui/skeleton';
import NavBar from '@/shared/components/layout/navbar';
import FooterCustom from '@/shared/components/layout/footer-custom';

export default function Loading() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <main className="flex-1">
        {/* Header Skeleton */}
        <section className="bg-gradient-to-br from-teal-50/90 via-white/80 to-blue-50/90 py-16 md:py-24">
          <div className="container">
            <div className="mx-auto max-w-3xl text-center space-y-4">
              <Skeleton className="h-4 w-24 mx-auto" />
              <Skeleton className="h-12 w-2/3 mx-auto" />
              <Skeleton className="h-6 w-full" />
            </div>
          </div>
        </section>

        {/* Content Skeleton */}
        <section className="py-12 md:py-20">
          <div className="container">
            <div className="max-w-4xl mx-auto">
              <div className="grid gap-8 lg:grid-cols-3">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                  <Skeleton className="h-8 w-48" />
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex gap-4 p-6 bg-white rounded-lg shadow-lg">
                      <Skeleton className="h-24 w-24 rounded-lg" />
                      <div className="flex-1 space-y-3">
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-4 w-full" />
                        <div className="flex items-center justify-between">
                          <Skeleton className="h-6 w-16" />
                          <Skeleton className="h-10 w-24" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Sidebar */}
                <div className="space-y-6">
                  <div className="bg-white p-6 rounded-lg shadow-lg space-y-4">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <div className="border-t pt-4">
                      <Skeleton className="h-6 w-24" />
                    </div>
                    <Skeleton className="h-12 w-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <FooterCustom />
    </div>
  );
}
