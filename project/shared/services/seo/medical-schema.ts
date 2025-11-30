export interface MedicalBusiness {
    '@context': string;
    '@type': string;
    name: string;
    url: string;
    telephone: string;
    address: {
        '@type': string;
        streetAddress: string;
        addressLocality: string;
        addressRegion: string;
        postalCode: string;
        addressCountry: string;
    };
    image: string;
    priceRange: string;
}

export const DEFAULT_MEDICAL_PROFESSIONALS = [
    {
        name: 'Dr. Example',
        jobTitle: 'Chief Medical Officer',
    }
];

export function generateEnhancedLocalBusinessSchema(businessInfo: any): MedicalBusiness {
    return {
        '@context': 'https://schema.org',
        '@type': 'MedicalBusiness',
        name: businessInfo.name,
        url: businessInfo.url,
        telephone: businessInfo.phone,
        address: {
            '@type': 'PostalAddress',
            streetAddress: businessInfo.address,
            addressLocality: businessInfo.city,
            addressRegion: businessInfo.state,
            postalCode: businessInfo.zip,
            addressCountry: businessInfo.country,
        },
        image: businessInfo.image,
        priceRange: '$$',
    };
}
