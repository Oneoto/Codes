import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import CommunityClient from '@/components/community/CommunityClient'
import { AUDIENCES, BENEFITS, PILLARS, PROGRAMMES, GUIDELINES, FAQS, CONTACT } from '@/components/community/data'

const SITE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://procur.in'
const PAGE_URL = `${SITE_URL.replace(/\/+$/, '')}/community`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Procur Community | Connect, Learn and Grow Together',
  description:
    'Join the Procur community to connect with manufacturers, retailers, D2C brands, creators and commerce professionals across India.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Procur Community | Connect, Learn and Grow Together',
    description:
      'Connect with manufacturers, retailers, D2C brands, creators and industry professionals across India.',
    url: PAGE_URL, siteName: 'Procur', locale: 'en_IN', type: 'website',
  },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'Community',
}

function buildJsonLd() {
  return [
    {
      '@context': 'https://schema.org', '@type': 'WebPage',
      name: 'Procur Community',
      url: PAGE_URL,
      dateModified: '2026-07-18',
      publisher: { '@type': 'Organization', name: 'Oneoto India', alternateName: 'Procur', url: SITE_URL },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home',      item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Community', item: PAGE_URL },
      ],
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ]
}

export default function CommunityPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }} />
      <Header />
      <CommunityClient />
      {/* Crawlable SEO fallback (visually hidden) */}
      <div className="sr-only" aria-hidden="true">
        <h2>Procur Community — {CONTACT.legalName}</h2>
        <p>Connect with manufacturers, retailers, D2C brands, creators and commerce professionals.</p>
        <section><h3>Audience</h3><ul>{AUDIENCES.map((a) => <li key={a.key}><strong>{a.title}:</strong> {a.body}</li>)}</ul></section>
        <section><h3>Benefits</h3><ul>{BENEFITS.map((b) => <li key={b.title}><strong>{b.title}:</strong> {b.body}</li>)}</ul></section>
        <section><h3>Pillars</h3><ul>{PILLARS.map((p) => <li key={p.key}><strong>{p.title}:</strong> {p.body}</li>)}</ul></section>
        <section><h3>Programmes</h3><ul>{PROGRAMMES.map((p) => <li key={p.key}><strong>{p.title}:</strong> {p.body}</li>)}</ul></section>
        <section><h3>Guidelines</h3><ul>{GUIDELINES.map((g) => <li key={g}>{g}</li>)}</ul></section>
        <section><h3>FAQ</h3>{FAQS.map((f) => <div key={f.q}><h4>{f.q}</h4><p>{f.a}</p></div>)}</section>
        <address>{CONTACT.legalName} · GSTIN {CONTACT.gstin} · {CONTACT.address} · {CONTACT.email} · {CONTACT.phone} · {CONTACT.hours}.</address>
      </div>
      <Footer />
    </>
  )
}
