/**
 * Creator Connect — Marketing page (Server Component)
 * ---------------------------------------------------
 * SEO-first shell. The heavy interactive UI lives in
 * <CreatorConnectLanding /> (client component). This file owns
 * <metadata> + JSON-LD so search engines see clean, static markup.
 */
import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import CreatorConnectLanding from '@/components/creator-connect/CreatorConnectLanding'

const SITE_URL = 'https://procur.in'
const PAGE_URL = `${SITE_URL}/creator-connect`
const OG_IMAGE = `${SITE_URL}/procur-logo.png`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Creator Connect — Collaborate with Indian footwear brands · Procur',
  description: 'Join Procur Creator Connect and collaborate with India\u2019s footwear brands, manufacturers, and emerging businesses. Get verified, receive campaign invitations, and build long-term partnerships.',
  keywords: [
    'Procur Creator Connect', 'become a creator', 'creator marketplace India',
    'footwear brand collaborations', 'UGC creators India', 'sneaker reviewers',
    'fashion influencer platform', 'micro influencer program', 'Instagram creator collab',
    'YouTube creator collab', 'brand partnerships India',
  ],
  authors: [{ name: 'Procur', url: SITE_URL }],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Creator Connect — Turn Your Creativity Into Brand Collaborations',
    description: 'India\u2019s premium creator network for footwear brands. Verified creators, transparent payments, long-term partnerships.',
    url: PAGE_URL,
    siteName: 'Procur',
    locale: 'en_IN',
    type: 'website',
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'Procur Creator Connect' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Creator Connect · Procur',
    description: 'Collaborate with footwear brands across India. Verified. Paid. On time.',
    images: [OG_IMAGE],
    site: '@procur',
  },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'Business',
}

/* ---------------- JSON-LD ---------------- */

function buildJsonLd() {
  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Procur',
    url: SITE_URL,
    logo: OG_IMAGE,
  }
  const webpage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    url: PAGE_URL,
    name: 'Creator Connect',
    description: metadata.description,
    isPartOf: { '@type': 'WebSite', name: 'Procur', url: SITE_URL },
    breadcrumb: {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home',            item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Creator Connect', item: PAGE_URL },
      ],
    },
  }
  const program = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Procur Creator Connect',
    provider: { '@type': 'Organization', name: 'Procur', url: SITE_URL },
    serviceType: 'Creator marketing marketplace',
    areaServed: { '@type': 'Country', name: 'India' },
    audience: { '@type': 'PeopleAudience', name: 'Content creators, influencers, photographers, videographers' },
    description: 'A verified creator marketplace connecting Indian footwear brands with creators for authentic content collaborations.',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR', description: 'Free to apply for creators.' },
  }
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      { '@type': 'Question', name: 'Who can join Procur Creator Connect?', acceptedAnswer: { '@type': 'Answer', text: 'Any content creator working across footwear, fashion, lifestyle, or product review niches can apply. Instagram, YouTube, UGC, and photo/video creators of any size are welcome, provided your content is original and your audience is real.' } },
      { '@type': 'Question', name: 'How do campaigns work?', acceptedAnswer: { '@type': 'Answer', text: 'Once approved, you get invited to brand campaigns that fit your niche and audience. Every campaign has a clear brief, deliverables, timelines, and payment terms up-front.' } },
      { '@type': 'Question', name: 'How will I get paid?', acceptedAnswer: { '@type': 'Answer', text: 'Approved campaigns are paid out to your registered bank account within 7 business days of content approval by the brand.' } },
      { '@type': 'Question', name: 'Do I need a minimum number of followers?', acceptedAnswer: { '@type': 'Answer', text: 'No hard minimum. We index on authenticity, engagement, and content quality — not raw follower count. Micro-creators are actively preferred by many of our brand partners.' } },
    ],
  }
  return [org, webpage, program, faq]
}

export default function CreatorConnectPage() {
  const jsonLd = buildJsonLd()
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header invert />
      <main id="creator-connect">
        <CreatorConnectLanding />
      </main>
      <Footer />
    </>
  )
}
