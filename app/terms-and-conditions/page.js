import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import TermsClient from '@/components/terms/TermsClient'
import { SECTIONS, INTRO, LAST_UPDATED, CONTACT } from '@/components/terms/content'

const SITE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://procur.in'
const PAGE_URL = `${SITE_URL.replace(/\/+$/, '')}/terms-and-conditions`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Terms and Conditions | Procur by Oneoto India',
  description:
    'Read the terms governing Procur\u2019s B2B marketplace, warehousing, fulfilment, logistics, Qyuick delivery and Creator Connect services.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Terms and Conditions | Procur by Oneoto India',
    description:
      'Terms governing Procur\u2019s B2B marketplace, warehousing, fulfilment, logistics, Qyuick delivery and Creator Connect.',
    url: PAGE_URL, siteName: 'Procur', locale: 'en_IN', type: 'article',
  },
  robots: {
    index: true, follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'Legal',
}

function buildJsonLd() {
  return [
    {
      '@context': 'https://schema.org', '@type': 'WebPage',
      name: 'Terms and Conditions',
      url: PAGE_URL,
      dateModified: '2026-07-18',
      publisher: { '@type': 'Organization', name: 'Oneoto India', alternateName: 'Procur', url: SITE_URL },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home',                item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Terms and Conditions', item: PAGE_URL },
      ],
    },
  ]
}

export default function TermsAndConditionsPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }} />
      <Header />
      <TermsClient />
      {/* Crawlable SEO fallback (visually hidden) */}
      <div className="sr-only" aria-hidden="true">
        <h2>Terms and Conditions — Procur (Oneoto India)</h2>
        <p>Last updated: {LAST_UPDATED}</p>
        {INTRO.map((p, i) => <p key={i}>{p}</p>)}
        {SECTIONS.map((s) => (
          <section key={s.id} id={`sr-${s.id}`}>
            <h3>{s.number}. {s.title}</h3>
            {s.blocks.map((b, i) => {
              if (b.kind === 'p' || b.kind === 'note') return <p key={i}>{b.text}</p>
              if (b.kind === 'group') return (
                <div key={i}><h4>{b.label}</h4>{b.items?.length > 0 && <ul>{b.items.map((it, j) => <li key={j}>{it}</li>)}</ul>}</div>
              )
              if (b.kind === 'ul') return <ul key={i}>{b.items.map((it, j) => <li key={j}>{it}</li>)}</ul>
              return null
            })}
          </section>
        ))}
        <address>
          {CONTACT.role}: {CONTACT.name}, {CONTACT.legalName}. GSTIN {CONTACT.gstin}. Email {CONTACT.email}. Phone {CONTACT.phone}. {CONTACT.address}. {CONTACT.hours}.
        </address>
      </div>
      <Footer />
    </>
  )
}
