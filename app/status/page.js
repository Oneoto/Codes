import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import StatusClient from '@/components/status/StatusClient'

const SITE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://procur.in'
const PAGE_URL = `${SITE_URL.replace(/\/+$/, '')}/status`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Procur System Status | Service Availability',
  description:
    'Check the current operational status of the Procur marketplace, accounts, payments, warehousing and delivery services.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Procur System Status | Service Availability',
    description:
      'Real-time availability of the Procur marketplace, accounts, warehousing and delivery services.',
    url: PAGE_URL, siteName: 'Procur', locale: 'en_IN', type: 'website',
  },
  robots: {
    // Public but not high-value for search results — index but avoid caching in previews.
    index: true, follow: true,
  },
  category: 'Status',
}

function jsonLd() {
  return [
    {
      '@context': 'https://schema.org', '@type': 'WebPage',
      name: 'Procur System Status', url: PAGE_URL,
      dateModified: new Date().toISOString().slice(0, 10),
      publisher: { '@type': 'Organization', name: 'Oneoto India', alternateName: 'Procur', url: SITE_URL },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home',          item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'System Status', item: PAGE_URL },
      ],
    },
  ]
}

export default function StatusPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd()) }} />
      <Header />
      <StatusClient />
      <Footer />
    </>
  )
}
