/**
 * Procur Express — Marketing page (Server Component).
 * SEO-first shell. Metadata + JSON-LD emitted server-side.
 */
import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import ExpressLanding from '@/components/express/ExpressLanding'

const SITE_URL = 'https://procur.in'
const PAGE_URL = `${SITE_URL}/procur-express`
const OG_IMAGE = `${SITE_URL}/procur-logo.png`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Procur Express — 30-minute EV delivery for footwear brands · Procur',
  description: 'Procur Express is a hyperlocal B2B logistics service delivering footwear inventory to retailers in ~30 minutes using a 100% electric-vehicle fleet and city-side micro-warehouses.',
  keywords: [
    'Procur Express', 'B2B footwear delivery', 'hyperlocal logistics India',
    '30-minute delivery footwear', 'electric vehicle delivery fleet',
    'warehouse fulfilment India', 'same-day B2B delivery', 'retailer logistics',
    'sustainable last mile', 'EV delivery service',
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Procur Express — 30-Minute Footwear Delivery Powered by EVs',
    description: 'Hyperlocal delivery in ~30 minutes on a 100% EV fleet. Purpose-built for footwear B2B.',
    url: PAGE_URL,
    siteName: 'Procur',
    locale: 'en_IN',
    type: 'website',
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'Procur Express EV delivery' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Procur Express · 30-min EV delivery',
    description: 'Faster fulfilment. Live tracking. 100% electric fleet.',
    images: [OG_IMAGE],
    site: '@procur',
  },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'Logistics',
}

function buildJsonLd() {
  const service = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Procur Express',
    provider: { '@type': 'Organization', name: 'Procur', url: SITE_URL, logo: OG_IMAGE },
    serviceType: 'Hyperlocal B2B delivery for footwear brands',
    description: metadata.description,
    areaServed: [
      { '@type': 'City', name: 'Bengaluru' },
      { '@type': 'City', name: 'Mumbai' },
      { '@type': 'Country', name: 'India' },
    ],
    audience: { '@type': 'BusinessAudience', audienceType: 'Footwear brands, manufacturers, retailers' },
    availableChannel: {
      '@type': 'ServiceChannel',
      serviceUrl: PAGE_URL,
      servicePhone: { '@type': 'ContactPoint', telephone: '+91-800-123-4567', contactType: 'customer service', areaServed: 'IN' },
    },
  }
  const webpage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: PAGE_URL,
    name: 'Procur Express',
    description: metadata.description,
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home',           item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Procur Express', item: PAGE_URL },
      ],
    },
  }
  return [service, webpage]
}

export default function ProcurExpressPage() {
  const jsonLd = buildJsonLd()
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />
      <main id="procur-express">
        <ExpressLanding />
      </main>
      <Footer />
    </>
  )
}
