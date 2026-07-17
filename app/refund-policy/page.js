import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import RefundPolicyClient from '@/components/refund/RefundPolicyClient'
import { SECTIONS, INTRO, LAST_UPDATED, CONTACT } from '@/components/refund/content'

const SITE_URL = 'https://procur.in'
const PAGE_URL = `${SITE_URL}/refund-policy`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Refund, Return and Cancellation Policy | Procur',
  description:
    'Read Procur’s refund, return and cancellation rules for B2B marketplace orders, warehousing, fulfilment and delivery services.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Refund, Return and Cancellation Policy | Procur',
    description:
      'Refund, return and cancellation rules covering Procur marketplace orders, warehousing, fulfilment and Qyuick delivery.',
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
      name: 'Refund, Return and Cancellation Policy',
      url: PAGE_URL,
      dateModified: '2026-07-18',
      publisher: { '@type': 'Organization', name: 'Oneoto India', alternateName: 'Procur', url: SITE_URL },
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home',           item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Refund Policy',  item: PAGE_URL },
      ],
    },
  ]
}

export default function RefundPolicyPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }} />
      <Header />
      <RefundPolicyClient />
      {/* Crawlable SEO fallback */}
      <div className="sr-only" aria-hidden="true">
        <h2>Refund, Return and Cancellation Policy — Procur (Oneoto India)</h2>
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
