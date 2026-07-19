/**
 * About Procur — SEO-critical server wrapper.
 * The animated / creative UI lives in <AboutClient />, but every meaningful
 * piece of copy is ALSO server-rendered as fallback markup below the fold
 * so search engines can crawl it without JS.
 */
import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import AboutClient from '@/components/about/AboutClient'
import { ABOUT_CONTENT } from '@/components/about/content'

/* --------------------------------------------------------------------- */
/*  SEO metadata                                                          */
/* --------------------------------------------------------------------- */

const SITE_URL = 'https://procur.in'
const PAGE_URL = `${SITE_URL}/about`
const OG_IMAGE = `${SITE_URL}/procur-logo.png`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'About Procur — India’s Premium B2B Footwear Marketplace',
  description:
    'Procur is India’s trusted B2B footwear marketplace connecting verified manufacturers directly with retailers, wholesalers, and distributors. Learn about our vision, mission, and how we’re digitising wholesale footwear commerce.',
  keywords: [
    'about Procur', 'B2B footwear marketplace India', 'wholesale shoes India',
    'footwear manufacturers directory', 'buy shoes wholesale from manufacturers',
    'shoe wholesale platform', 'direct from factory shoes', 'Agra footwear manufacturers',
    'Kanpur shoe wholesalers', 'Indian footwear industry', 'shoe retailers India',
    'Procur vision', 'Procur mission', 'B2B marketplace India',
  ],
  authors: [{ name: 'Procur Technologies Pvt. Ltd.', url: SITE_URL }],
  creator: 'Procur Technologies',
  publisher: 'Procur Technologies Pvt. Ltd.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'About Procur — Building India’s Most Trusted B2B Footwear Marketplace',
    description:
      'We connect verified footwear manufacturers directly with retailers across India. Transparent pricing, guaranteed logistics, zero middlemen.',
    url: PAGE_URL,
    siteName: 'Procur',
    locale: 'en_IN',
    type: 'website',
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'Procur — B2B footwear marketplace' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Procur — India’s B2B Footwear Marketplace',
    description: 'Digitising wholesale footwear commerce in India. Direct-from-factory pricing, verified manufacturers, guaranteed logistics.',
    images: [OG_IMAGE],
    site: '@procur',
  },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'Business',
}

/* --------------------------------------------------------------------- */
/*  JSON-LD (Organization + AboutPage + BreadcrumbList)                   */
/* --------------------------------------------------------------------- */

function buildJsonLd() {
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Procur Technologies Pvt. Ltd.',
    legalName: 'Procur Technologies Private Limited',
    alternateName: 'Procur',
    url: SITE_URL,
    logo: OG_IMAGE,
    description: 'India’s premium B2B footwear marketplace connecting verified manufacturers with retailers, wholesalers, and distributors nationwide.',
    foundingDate: '2025-01-01',
    foundingLocation: { '@type': 'Place', name: 'Bengaluru, India' },
    areaServed: { '@type': 'Country', name: 'India' },
    contactPoint: [{
      '@type': 'ContactPoint',
      email: 'hello@procur.in',
      telephone: '+91-800-123-4567',
      contactType: 'customer service',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
    }],
    sameAs: [
      'https://www.linkedin.com/company/procur-in/',
      'https://www.facebook.com/profile.php?id=61592233225963',
      'https://www.instagram.com/procurindia',
    ],
    knowsAbout: ['Footwear wholesale', 'B2B marketplace', 'Manufacturer to retailer', 'Wholesale shoe distribution'],
  }
  const webpage = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: PAGE_URL,
    name: 'About Procur',
    description: metadata.description,
    isPartOf: { '@type': 'WebSite', name: 'Procur', url: SITE_URL },
    mainEntity: { '@id': `${SITE_URL}#organization` },
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home',  item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'About', item: PAGE_URL },
    ],
  }
  return [org, webpage, breadcrumbs]
}

/* --------------------------------------------------------------------- */
/*  Page                                                                  */
/* --------------------------------------------------------------------- */

export default function AboutPage() {
  const jsonLd = buildJsonLd()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header invert />
      <AboutClient />
      {/* Crawlable long-form fallback for SEO — hidden visually but present in HTML. */}
      <div className="sr-only" aria-hidden="true">
        <h2>About Procur</h2>
        {ABOUT_CONTENT.longForm.map((p, i) => <p key={i}>{p}</p>)}
      </div>
      <Footer />
    </>
  )
}
