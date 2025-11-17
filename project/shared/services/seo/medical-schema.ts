import { BusinessInfo } from './structured-data';

export interface MedicalProfessional {
  id: string;
  name: string;
  title: string;
  credentials: string[];
  specialties: string[];
  yearsExperience: number;
  education: string[];
  image?: string;
  bio?: string;
}

export interface MedicalService {
  id: string;
  name: string;
  description: string;
  category: string;
  price?: number;
  duration?: string;
  benefits: string[];
  conditions?: string[];
  contraindications?: string[];
  image?: string;
}

export function generateMedicalProfessionalSchema(
  professional: MedicalProfessional,
  businessUrl: string,
  businessName?: string
) {
  const defaultBusinessName = businessName || '[BUSINESS_NAME]';
  
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': `${businessUrl}#${professional.id}`,
    name: professional.name,
    jobTitle: professional.title,
    description: professional.bio,
    image: professional.image,
    worksFor: {
      '@type': 'Organization', // Generic - customize to 'MedicalOrganization' if needed
      '@id': `${businessUrl}#organization`,
      name: defaultBusinessName
    },
    hasCredential: professional.credentials.map(credential => ({
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: credential,
      credentialLevel: 'Professional'
    })),
    medicalSpecialty: professional.specialties,
    alumniOf: professional.education.map(edu => ({
      '@type': 'EducationalOrganization',
      name: edu
    })),
    yearsOfExperience: professional.yearsExperience,
    additionalType: 'https://schema.org/MedicalProfessional'
  };
}

export function generateMedicalServiceSchema(
  service: MedicalService,
  business: BusinessInfo
) {
  if (!business) {
    throw new Error('Business information is required for service schema generation');
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Service', // Generic Service type - customize to 'MedicalProcedure' if needed
    '@id': `${business.url}/services/${service.id}`,
    name: service.name,
    description: service.description,
    category: service.category,
    image: service.image,
    provider: {
      '@type': 'Organization', // Generic - customize to 'MedicalOrganization' if needed
      '@id': `${business.url}#organization`,
      name: business.name,
      url: business.url,
      telephone: business.telephone,
      email: business.email
    },
    offers: {
      '@type': 'Offer',
      url: `${business.url}/services/${service.id}`,
      priceCurrency: 'USD',
      ...(service.price && { price: service.price.toString() }),
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization', // Generic - customize to 'MedicalOrganization' if needed
        '@id': `${business.url}#organization`
      }
    },
    // Add domain-specific fields here as needed
    // procedureType: '[PROCEDURE_TYPE]',
    // medicationAdministrationMethod: '[METHOD]',
    // bodyLocation: '[LOCATION]',
    // preparation: '[PREPARATION_REQUIREMENTS]',
    ...(service.duration && { estimatedDuration: service.duration }),
    ...(service.benefits && {
      expectedPrognosis: service.benefits.join(', ')
    }),
    ...(service.conditions && {
      indication: service.conditions.map(condition => ({
        '@type': 'MedicalCondition',
        name: condition
      }))
    }),
    ...(service.contraindications && {
      contraindication: service.contraindications.map(contra => ({
        '@type': 'MedicalContraindication',
        name: contra
      }))
    }),
    // Add domain-specific fields here as needed
    // requiresSpecialist: true,
    // riskFactor: '[RISK_DESCRIPTION]'
  };
}

export function generateEnhancedLocalBusinessSchema(business: BusinessInfo) {
  if (!business || !business.address) {
    throw new Error('Business information with address is required for schema generation');
  }

  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness'], // Generic - customize as needed (e.g., 'MedicalBusiness', 'HealthAndBeautyBusiness')
    '@id': `${business.url}#organization`,
    name: business.name,
    description: business.description,
    url: business.url,
    telephone: business.telephone,
    email: business.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: business.address.streetAddress,
      addressLocality: business.address.addressLocality,
      addressRegion: business.address.addressRegion,
      postalCode: business.address.postalCode,
      addressCountry: business.address.addressCountry,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: '40.7128', // Replace with actual coordinates
      longitude: '-74.0060'
    },
    areaServed: {
      '@type': 'GeoCircle',
      geoMidpoint: {
        '@type': 'GeoCoordinates',
        latitude: '40.7128',
        longitude: '-74.0060'
      },
      geoRadius: '50000' // 50km service radius
    },
    // Optional: Add hasOfferCatalog if you have products/services
    // hasOfferCatalog: {
    //   '@type': 'OfferCatalog',
    //   name: '[SERVICE_CATALOG_NAME]',
    //   description: '[SERVICE_CATALOG_DESCRIPTION]',
    //   itemListElement: [
    //     // Add your services/products here
    //   ]
    // },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.8',
      reviewCount: '127',
      bestRating: '5',
      worstRating: '1'
    },
    ...(business.openingHours && {
      openingHoursSpecification: business.openingHours.map(hours => {
        const [day, timeRange] = hours.split(' ');
        const [opens, closes] = timeRange.split('-');
        return {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: `https://schema.org/${day}`,
          opens: opens,
          closes: closes
        };
      })
    }),
    ...(business.priceRange && { priceRange: business.priceRange }),
    ...(business.image && { image: business.image }),
    // Add domain-specific fields here as needed
    // additionalType: 'https://schema.org/[BUSINESS_TYPE]',
    // medicalSpecialty: ['[SPECIALTY1]', '[SPECIALTY2]'],
    paymentAccepted: ['Cash', 'Credit Card', 'Debit Card', 'Insurance'],
    currenciesAccepted: 'USD',
    hasCredential: {
      '@type': 'Credential',
      credentialCategory: 'Medical License',
      recognizedBy: {
        '@type': 'Organization',
        name: 'State Medical Board'
      }
    },
    // Add domain-specific knowledge areas here
    // knowsAbout: ['[TOPIC1]', '[TOPIC2]', '[TOPIC3]'],
    serviceArea: {
      '@type': 'State',
      name: business.address.addressRegion
    }
  };
}

export function generateAppointmentSchema(
  service: MedicalService,
  business: BusinessInfo
) {
  if (!business) {
    throw new Error('Business information is required for appointment schema generation');
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'Service', // Generic Service type - customize to 'MedicalProcedure' if needed
    '@id': `${business.url}/appointment/${service.id}`,
    name: `${service.name} Appointment`,
    description: `Book an appointment for ${service.name} with ${business.name}`,
    provider: {
      '@type': 'Organization', // Generic - customize to 'MedicalOrganization' if needed
      '@id': `${business.url}#organization`
    },
    offers: {
      '@type': 'Offer',
      name: `${service.name} Booking`,
      description: `Professional ${service.name.toLowerCase()} consultation and service`,
      url: `${business.url}/booking?service=${service.id}`,
      priceCurrency: 'USD',
      ...(service.price && { price: service.price.toString() }),
      availability: 'https://schema.org/InStock'
    },
    potentialAction: {
      '@type': 'ReserveAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${business.url}/booking?service=${service.id}`,
        actionPlatform: [
          'http://schema.org/DesktopWebPlatform',
          'http://schema.org/MobileWebPlatform'
        ]
      },
      result: {
        '@type': 'Reservation',
        name: 'Appointment Reservation' // Generic - customize as needed
      }
    }
  };
}

// Default professionals data - customize for your business
export const DEFAULT_MEDICAL_PROFESSIONALS: MedicalProfessional[] = [
  // Add your team members here
  // {
  //   id: '[PROFESSIONAL_ID]',
  //   name: '[PROFESSIONAL_NAME]',
  //   title: '[PROFESSIONAL_TITLE]',
  //   credentials: ['[CREDENTIAL1]', '[CREDENTIAL2]'],
  //   specialties: ['[SPECIALTY1]', '[SPECIALTY2]'],
  //   yearsExperience: 0,
  //   education: ['[EDUCATION1]', '[EDUCATION2]'],
  //   bio: '[PROFESSIONAL_BIO]'
  // },
];

// Default services data - customize for your business
export const DEFAULT_MEDICAL_SERVICES: MedicalService[] = [
  // Add your services here
  // {
  //   id: '[SERVICE_ID]',
  //   name: '[SERVICE_NAME]',
  //   description: '[SERVICE_DESCRIPTION]',
  //   category: '[SERVICE_CATEGORY]',
  //   price: 0,
  //   duration: '[DURATION]',
  //   benefits: ['[BENEFIT1]', '[BENEFIT2]'],
  //   conditions: ['[CONDITION1]', '[CONDITION2]'],
  //   contraindications: ['[CONTRAINDICATION1]', '[CONTRAINDICATION2]']
  // },
];