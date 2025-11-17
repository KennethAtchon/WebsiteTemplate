import { Metadata } from 'next';

export interface SEOConfig {
  title: string;
  description: string;
  keywords?: string[];
  canonical?: string;
  image?: string;
  noIndex?: boolean;
  noFollow?: boolean;
}

const DEFAULT_CONFIG = {
  siteName: '[BUSINESS_NAME]',
  baseUrl: process.env.NEXT_PUBLIC_BASE_URL || '[BASE_URL]',
  defaultImage: '/images/og-default.jpg',
  twitterHandle: '@[TWITTER_HANDLE]',
};

export function generateMetadata(config: SEOConfig): Metadata {
  const {
    title,
    description,
    keywords = [],
    canonical,
    image,
    noIndex = false,
    noFollow = false,
  } = config;

  const fullTitle = title.includes(DEFAULT_CONFIG.siteName) 
    ? title 
    : `${title} | ${DEFAULT_CONFIG.siteName}`;

  const imageUrl = image || DEFAULT_CONFIG.defaultImage;
  const canonicalUrl = canonical || DEFAULT_CONFIG.baseUrl;

  return {
    title: fullTitle,
    description,
    keywords: keywords && keywords.length > 0 ? keywords.join(', ') : undefined,
    authors: [{ name: DEFAULT_CONFIG.siteName }],
    creator: DEFAULT_CONFIG.siteName,
    publisher: DEFAULT_CONFIG.siteName,
    robots: {
      index: !noIndex,
      follow: !noFollow,
      googleBot: {
        index: !noIndex,
        follow: !noFollow,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      type: 'website',
      siteName: DEFAULT_CONFIG.siteName,
      title: fullTitle,
      description,
      url: canonicalUrl,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      site: DEFAULT_CONFIG.twitterHandle,
      creator: DEFAULT_CONFIG.twitterHandle,
      title: fullTitle,
      description,
      images: [imageUrl],
    },
    alternates: {
      canonical: canonicalUrl,
    },
    other: {
      'theme-color': '#1f2937',
    },
  };
}

export function generateBusinessMetadata(config: Omit<SEOConfig, 'title' | 'description'>): Metadata {
  const businessName = DEFAULT_CONFIG.siteName;
  const businessDescription = '[BUSINESS_DESCRIPTION]';
  const serviceType = '[SERVICE_TYPE]';
  
  return generateMetadata({
    title: `Professional ${serviceType} Services`,
    description: businessDescription,
    keywords: [
      serviceType.toLowerCase(),
      // Add more keywords via env vars or customize as needed
      // 'keyword1',
      // 'keyword2',
    ],
    ...config,
  });
}

export function generateProductMetadata(
  productName: string,
  description: string,
  price?: number,
  config?: Partial<SEOConfig>
): Metadata {
  const serviceType = '[SERVICE_TYPE]';
  const businessName = DEFAULT_CONFIG.siteName;
  
  return generateMetadata({
    title: `${productName} - ${serviceType}`,
    description: `${description} Professional ${serviceType.toLowerCase()} from ${businessName}. ${price !== undefined ? `Starting at $${price}` : 'Learn more today'}.`,
    keywords: [
      productName.toLowerCase(),
      serviceType.toLowerCase(),
      // Add more keywords as needed
    ],
    ...config,
  });
}

export function generatePageMetadata(
  pageName: string,
  description: string,
  config?: Partial<SEOConfig>
): Metadata {
  return generateMetadata({
    title: pageName,
    description,
    ...config,
  });
}