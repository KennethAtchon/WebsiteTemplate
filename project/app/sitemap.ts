import { MetadataRoute } from 'next';
import { prisma } from '@/shared/services/db/prisma';
import { debugLog } from '@/shared/utils/debug';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || '[BASE_URL]';

// Make sitemap dynamic so it doesn't run during build
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes: MetadataRoute.Sitemap = [];

  // Static pages
  const staticPages = [
    {
      url: BASE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 1,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/therapies`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/contact`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/faq`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    },
    {
      url: `${BASE_URL}/cart`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.5,
    },
    {
      url: `${BASE_URL}/checkout`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/sign-in`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/sign-up`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: new Date(),
      changeFrequency: 'yearly' as const,
      priority: 0.2,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: new Date(),
      changeFrequency: 'yearly' as const,
      priority: 0.2,
    },
    // Location pages
    {
      url: `${BASE_URL}/locations/northwest-indiana`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    {
      url: `${BASE_URL}/locations/chicago`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    },
    // Specific therapy pages
    {
      url: `${BASE_URL}/therapies/hydration-therapy`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    },
  ];

  routes.push(...staticPages);

  try {
    // Dynamic therapy pages
    const therapies = await prisma.therapy.findMany({
      where: {
        status: 'active',
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
      },
    });

    const therapyPages = therapies.map((therapy: { id: string; name: string; createdAt: Date }) => ({
      url: `${BASE_URL}/therapies/${therapy.id}`,
      lastModified: therapy.createdAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));

    routes.push(...therapyPages);

    // Category pages
    const categories = await prisma.category.findMany({
      select: {
        id: true,
        name: true,
        createdAt: true,
      },
    });

    const categoryPages = categories.map((category: { id: string; name: string; createdAt: Date }) => ({
      url: `${BASE_URL}/therapies/category/${category.id}`,
      lastModified: category.createdAt,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }));

    routes.push(...categoryPages);
  } catch (error) {
    debugLog.error('Error generating sitemap', { service: 'sitemap-generator' }, error);
    // Return at least static pages if database fails
  }

  return routes;
}