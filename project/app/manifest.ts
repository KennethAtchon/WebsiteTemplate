import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ACME - Professional Services',
    short_name: 'ACME',
    description: 'Professional IV hydration therapy, vitamin infusions, and wellness treatments delivered by certified medical practitioners.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0d9488',
    orientation: 'portrait-primary',
    scope: '/',
    lang: 'en-US',
    categories: ['medical', 'health', 'wellness', 'lifestyle'],
    icons: [
      {
        src: '/icon.png',
        sizes: '102x109',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: '/logo.png',
        sizes: '326x111',
        type: 'image/png',
        purpose: 'any'
      }
    ],
    shortcuts: [
      {
        name: 'Book Appointment',
        short_name: 'Book',
        description: 'Schedule your IV therapy session',
        url: '/booking'
      },
      {
        name: 'Browse Therapies',
        short_name: 'Therapies',
        description: 'Explore our IV therapy options',
        url: '/therapies'
      },
      {
        name: 'Contact Us',
        short_name: 'Contact',
        description: 'Get in touch with our medical team',
        url: '/contact'
      }
    ],
    related_applications: [
      {
        platform: 'webapp',
        url: 'https://acme.com/manifest.json'
      }
    ],
    prefer_related_applications: false
  }
}