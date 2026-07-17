/**
 * Privacy Policy — SEO server wrapper.
 * All meaningful copy is emitted server-side (via the client fallback + a
 * hidden sr-only block) so crawlers can index the full document without JS.
 */
import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import PrivacyPolicyClient from '@/components/privacy/PrivacyPolicyClient'
import { SECTIONS, INTRO, LAST_UPDATED, GRIEVANCE_OFFICER } from '@/components/privacy/content'

const SITE_URL = 'https://procur.in'
const PAGE_URL = `${SITE_URL}/privacy-policy`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Privacy Policy | Procur by Oneoto India',
  description:
    'Read Procur’s Privacy Policy to understand how Oneoto India collects, uses, stores, shares and protects business and personal information.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Privacy Policy | Procur by Oneoto India',
    description:
      'How Oneoto India (Procur) collects, uses, stores, shares and protects your information.',
    url: PAGE_URL,
    siteName: 'Procur',
    locale: 'en_IN',
    type: 'article',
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
      '@context': 'https://schema.org',
      '@type': 'PrivacyPolicy',
      name: 'Procur Privacy Policy',
      url: PAGE_URL,
      dateModified: '2026-07-18',
      publisher: {
        '@type': 'Organization',
        name: 'Oneoto India',
        alternateName: 'Procur',
        url: SITE_URL,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home',           item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Privacy Policy', item: PAGE_URL },
      ],
    },
  ]
}

export default function PrivacyPolicyPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd()) }} />
      <Header />
      <PrivacyPolicyClient />
      {/* SEO fallback — crawlable but visually hidden. */}
      <div className="sr-only" aria-hidden="true">
        <h2>Privacy Policy — Procur (Oneoto India)</h2>
        <p>Last updated: {LAST_UPDATED}</p>
        {INTRO.map((p, i) => <p key={i}>{p}</p>)}
        {SECTIONS.map((s) => (
          <section key={s.id} id={`sr-${s.id}`}>
            <h3>{s.number}. {s.title}</h3>
            {s.blocks.map((b, i) => {
              if (b.kind === 'p' || b.kind === 'note') return <p key={i}>{b.text}</p>
              if (b.kind === 'group') {
                return (
                  <div key={i}>
                    <h4>{b.label}</h4>
                    {b.items?.length > 0 && <ul>{b.items.map((it, j) => <li key={j}>{it}</li>)}</ul>}
                  </div>
                )
              }
              if (b.kind === 'ul') return <ul key={i}>{b.items.map((it, j) => <li key={j}>{it}</li>)}</ul>
              return null
            })}
          </section>
        ))}
        <address>
          {GRIEVANCE_OFFICER.role}: {GRIEVANCE_OFFICER.name}, {GRIEVANCE_OFFICER.legalName}. GSTIN {GRIEVANCE_OFFICER.gstin}. Email {GRIEVANCE_OFFICER.email}. Phone {GRIEVANCE_OFFICER.phone}. {GRIEVANCE_OFFICER.address}. {GRIEVANCE_OFFICER.hours}.
        </address>
      </div>
      <Footer />
    </>
  )
}
