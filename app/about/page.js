/**
 * About Procur — Marketing page (Server Component)
 * ------------------------------------------------
 * SEO-first, statically renderable. All meaningful copy is emitted as plain
 * server-rendered HTML so search engines (Google, Bing, Perplexity) can crawl
 * it without executing JS.  Framer Motion is intentionally avoided here;
 * micro-interactions (hover, focus) come from plain Tailwind transitions.
 *
 * SEO surface area:
 *   - <title> + <meta description> via `metadata` export
 *   - OpenGraph + Twitter card
 *   - Canonical URL
 *   - JSON-LD Organization schema (rich result eligible)
 *   - Semantic HTML: <main>, <section>, <article>, single <h1>, ordered
 *     heading hierarchy, descriptive alt text, internal cross-links.
 */
import Link from 'next/link'
import {
  Compass, Target, HeartHandshake, ShieldCheck, Sparkles, TrendingUp,
  Users, Factory, Store, Truck, Wallet, PackageCheck, BarChart3, Globe,
  ArrowRight, Award, CheckCircle2, MapPin,
} from 'lucide-react'
import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'

/* --------------------------------------------------------------------- */
/*  SEO metadata                                                          */
/* --------------------------------------------------------------------- */

const SITE_URL = 'https://procur.in'
const PAGE_URL = `${SITE_URL}/about`
const OG_IMAGE = `${SITE_URL}/procur-logo.png`

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'About Procur — India’s Premium B2B Footwear Marketplace',
  description: 'Procur is India’s trusted B2B footwear marketplace connecting verified manufacturers directly with retailers, wholesalers, and distributors. Learn about our vision, mission, and how we’re digitising wholesale footwear commerce.',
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
    description: 'We connect verified footwear manufacturers directly with retailers across India. Transparent pricing, guaranteed logistics, zero middlemen.',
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
/*  JSON-LD (Organization + WebPage + BreadcrumbList)                     */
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
      'https://linkedin.com/company/procur',
      'https://facebook.com/procur',
      'https://instagram.com/procur',
      'https://youtube.com/@procur',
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
/*  Content data                                                          */
/* --------------------------------------------------------------------- */

const PILLARS = [
  {
    key: 'vision', icon: Compass, accent: 'from-blue-500 to-indigo-600', tone: 'bg-blue-50 text-blue-700',
    label: 'Vision',
    tagline: 'The digital backbone of Indian footwear.',
    body: 'To become the trusted digital backbone of India’s ₹1.5 lakh crore footwear industry — empowering every manufacturer, retailer, and wholesaler to trade seamlessly, transparently, and at fair value, from any corner of the country.',
  },
  {
    key: 'mission', icon: Target, accent: 'from-amber-500 to-orange-600', tone: 'bg-amber-50 text-amber-700',
    label: 'Mission',
    tagline: 'Digitise wholesale. Remove middlemen. Guarantee quality.',
    body: 'To digitise wholesale footwear commerce in India by removing layered distribution, guaranteeing quality, and enabling every business we serve — from a single-shop retailer in Guwahati to a factory in Kanpur — to grow with confidence, cash-flow, and community.',
  },
  {
    key: 'purpose', icon: HeartHandshake, accent: 'from-emerald-500 to-teal-600', tone: 'bg-emerald-50 text-emerald-700',
    label: 'Our Purpose',
    tagline: 'Fair sourcing, made simple.',
    body: 'Procur exists so that sourcing footwear feels as simple, transparent, and trustworthy as buying anything else on the internet — while making sure the makers who craft each pair get paid a fair share, on time, every time.',
  },
]

const RETAILER_BENEFITS = [
  { icon: ShieldCheck,  title: 'Verified Manufacturer Network',
    body: '500+ pre-vetted factories with KYC, GST, and business verification before they go live. Every SKU passes a quality baseline.' },
  { icon: Wallet,       title: 'Wholesale Pricing, Direct from Factory',
    body: 'Save 20–30% versus traditional distributor chains. Prices are factory-set with a transparent 20% markup — no hidden fees, no negotiation games.' },
  { icon: PackageCheck, title: 'Zero MOQ Barriers',
    body: 'Whether you need 12 pairs or 12,000, low MOQs mean shopkeepers and chain retailers source at the same fair prices.' },
  { icon: Truck,        title: '48-Hour Dispatch & Escrow Payments',
    body: 'Every accepted order is picked up within 48 hours. Your money sits in escrow and releases to the seller only after successful delivery.' },
]

const MANUFACTURER_BENEFITS = [
  { icon: Globe,        title: 'Direct-to-Retailer Reach',
    body: 'Skip distributors. Sell nationwide from your factory floor. Orders arrive from Chennai to Guwahati with no sales agent overhead.' },
  { icon: Wallet,       title: 'Weekly Payouts, Guaranteed',
    body: 'Predictable cash-flow. We settle every delivered order every week — no 60-day retailer credit, no invoice chasing.' },
  { icon: BarChart3,    title: 'Marketing & Discovery',
    body: 'Featured listings, category ranking, SEO reach, and platform push notifications bring retailers to your door organically.' },
  { icon: Truck,        title: 'End-to-End Fulfilment',
    body: 'Warehousing, courier assignment, GST invoicing, returns — Procur handles it. You focus on making great shoes.' },
]

const VALUES = [
  { icon: ShieldCheck, title: 'Trust',        body: 'Every manufacturer verified, every payment guaranteed, every SKU quality-checked.' },
  { icon: Sparkles,    title: 'Transparency', body: 'Flat 20% markup. Flat 10% platform fee. No surge pricing. No dark patterns.' },
  { icon: TrendingUp,  title: 'Growth',       body: 'Data, insights, and tooling that scale your business — not just our GMV.' },
  { icon: Award,       title: 'Excellence',   body: 'India-quality, world-standard. From leather to logistics, no shortcuts.' },
]

const STATS = [
  { value: '500+',  label: 'Verified Manufacturers' },
  { value: '12+',   label: 'Cities Served' },
  { value: '₹4Cr+', label: 'Monthly GMV' },
  { value: '48 hr', label: 'Avg. Dispatch Time' },
]

/* --------------------------------------------------------------------- */
/*  Page                                                                  */
/* --------------------------------------------------------------------- */

export default function AboutPage() {
  const jsonLd = buildJsonLd()
  return (
    <>
      {/* Structured data for rich results */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Header />

      <main id="home" className="pt-28 md:pt-32">
        {/* Breadcrumb (semantic + visible) */}
        <div className="container">
          <nav aria-label="Breadcrumb" className="text-xs text-slate-500">
            <ol className="flex items-center gap-1.5">
              <li><Link href="/" className="hover:text-blue-700">Home</Link></li>
              <li aria-hidden="true" className="text-slate-300">/</li>
              <li className="text-slate-800 font-semibold" aria-current="page">About</li>
            </ol>
          </nav>
        </div>

        {/* -------------------- Hero -------------------- */}
        <section aria-labelledby="hero-heading" className="container pt-8 pb-16 md:pt-12 md:pb-24">
          <div className="max-w-4xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs font-semibold border border-blue-100">
              <Sparkles className="h-3.5 w-3.5" /> About Procur
            </span>
            <h1 id="hero-heading" className="mt-4 text-4xl md:text-6xl font-bold tracking-tight text-slate-900 leading-[1.05]">
              Building India’s most trusted <span className="text-blue-600">B2B footwear marketplace.</span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-slate-600 leading-relaxed max-w-3xl">
              Procur connects verified footwear manufacturers directly with retailers, wholesalers,
              and distributors across India — with transparent pricing, guaranteed logistics, and zero middlemen.
              Whether you’re sourcing your next season or scaling a factory nationwide, we’re the platform built for you.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/get-started" className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full bg-[#2563EB] text-white text-sm font-semibold shadow-[0_1px_2px_rgba(37,99,235,.35),0_8px_20px_-8px_rgba(37,99,235,.6)] hover:shadow-[0_2px_6px_rgba(37,99,235,.4),0_16px_32px_-10px_rgba(37,99,235,.65)] hover:-translate-y-0.5 hover:bg-[#1D4ED8] transition-all">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/#contact" className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 hover:border-slate-300 transition-colors">
                Talk to Sales
              </Link>
            </div>

            <dl className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6 max-w-3xl">
              {STATS.map((s) => (
                <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5">
                  <dt className="text-[11px] uppercase tracking-widest text-slate-500 font-bold">{s.label}</dt>
                  <dd className="mt-1 text-2xl md:text-3xl font-bold text-slate-900">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* -------------------- Company Purpose (long-form SEO copy) -------------------- */}
        <section aria-labelledby="purpose-heading" className="bg-slate-50 border-y border-slate-100">
          <div className="container py-16 md:py-24 grid lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Why we exist</span>
              <h2 id="purpose-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                The Indian footwear industry deserves a fair, modern marketplace.
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-5 text-slate-700 leading-relaxed text-[15px] md:text-base">
              <p>
                India’s footwear industry is worth over <strong>₹1.5 lakh crore</strong> and employs more than
                <strong> 4 million people</strong>, from tanneries in Kanpur to leather artisans in Ambur.
                Yet most of that value never reaches the makers. Small manufacturers struggle to sell beyond their district,
                and retailers pay 30–40% more because inventory passes through three to five layers of distributors before
                it lands on their shelves.
              </p>
              <p>
                Procur was founded in 2025 to fix this. We built a direct-to-retailer marketplace that gives every verified
                manufacturer national reach — and gives every retailer factory-direct pricing without compromising on quality,
                logistics, or payment safety. From a single-storefront shopkeeper in Guwahati to a nationwide retail chain
                sourcing across metros, our platform is engineered to make wholesale footwear commerce fair, fast, and simple.
              </p>
              <p>
                Every rupee that we help reroute from middlemen back to makers and retailers is a rupee that goes into better
                materials, safer workshops, and more affordable shoes on Indian shelves. That is our commercial goal and our
                social one.
              </p>
            </div>
          </div>
        </section>

        {/* -------------------- Vision / Mission / Purpose pillars -------------------- */}
        <section aria-labelledby="pillars-heading" className="container py-16 md:py-24">
          <div className="max-w-3xl">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">What we stand for</span>
            <h2 id="pillars-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
              Our vision, mission, and purpose.
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Three sentences that guide every product decision, every policy, and every payment we settle.
            </p>
          </div>

          <div className="mt-10 grid md:grid-cols-3 gap-5">
            {PILLARS.map(({ key, icon: Icon, accent, tone, label, tagline, body }) => (
              <article key={key} className="group relative rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all">
                <div className={`h-12 w-12 rounded-xl grid place-items-center bg-gradient-to-br ${accent} text-white shadow-sm`}>
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <div className={`mt-4 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${tone}`}>
                  {label}
                </div>
                <h3 className="mt-3 text-xl font-bold text-slate-900 leading-snug">{tagline}</h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">{body}</p>
              </article>
            ))}
          </div>
        </section>

        {/* -------------------- How we help — Retailers -------------------- */}
        <section aria-labelledby="retailers-help-heading" className="bg-slate-50 border-y border-slate-100">
          <div className="container py-16 md:py-24 grid lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-4 lg:sticky lg:top-28">
              <div className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                <Store className="h-3.5 w-3.5 text-blue-600" /> For retailers
              </div>
              <h2 id="retailers-help-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                How Procur helps retailers, wholesalers, and distributors.
              </h2>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Source verified inventory, at factory-direct prices, with guaranteed logistics and secure payments — all from a single dashboard.
              </p>
              <Link href="/get-started" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900 transition-colors">
                Start sourcing <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <ul className="lg:col-span-8 grid sm:grid-cols-2 gap-4">
              {RETAILER_BENEFITS.map(({ icon: Icon, title, body }) => (
                <li key={title} className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-blue-200 hover:shadow-sm transition-all">
                  <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-700 grid place-items-center">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* -------------------- How we help — Manufacturers -------------------- */}
        <section aria-labelledby="manufacturers-help-heading" className="container py-16 md:py-24 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-28">
            <div className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
              <Factory className="h-3.5 w-3.5 text-amber-600" /> For manufacturers
            </div>
            <h2 id="manufacturers-help-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
              How Procur helps manufacturers scale nationally.
            </h2>
            <p className="mt-4 text-slate-600 leading-relaxed">
              Reach retailers across India, get paid weekly, and hand off warehousing, invoicing, and logistics to a platform built for factories.
            </p>
            <Link href="/get-started" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900 transition-colors">
              List your factory <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <ul className="lg:col-span-8 grid sm:grid-cols-2 gap-4">
            {MANUFACTURER_BENEFITS.map(({ icon: Icon, title, body }) => (
              <li key={title} className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-amber-200 hover:shadow-sm transition-all">
                <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-700 grid place-items-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* -------------------- Values -------------------- */}
        <section aria-labelledby="values-heading" className="bg-slate-950 text-white">
          <div className="container py-16 md:py-24">
            <div className="max-w-3xl">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-400">Our values</span>
              <h2 id="values-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight">
                Principles we won’t compromise on.
              </h2>
              <p className="mt-4 text-slate-300 leading-relaxed">
                These four values decide every feature we ship and every partnership we accept. When there’s a conflict, they win.
              </p>
            </div>

            <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {VALUES.map(({ icon: Icon, title, body }) => (
                <li key={title} className="rounded-2xl border border-slate-800 bg-slate-900 p-5 hover:border-blue-500/40 transition-colors">
                  <div className="h-10 w-10 rounded-lg bg-blue-500/10 text-blue-400 grid place-items-center">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">{title}</h3>
                  <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* -------------------- Where we operate (SEO local signals) -------------------- */}
        <section aria-labelledby="presence-heading" className="container py-16 md:py-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Where we operate</span>
              <h2 id="presence-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                A pan-India network, powered from Bengaluru.
              </h2>
              <p className="mt-4 text-slate-600 leading-relaxed">
                Our fulfilment partners cover 12+ cities, including manufacturing hubs like
                <strong> Agra, Kanpur, Ambur, Bahadurgarh</strong>, and consumption metros like
                <strong> Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Kolkata, and Guwahati</strong>.
                Every order is picked up, tracked, and delivered under a single Procur-managed logistics workflow.
              </p>
              <ul className="mt-6 grid grid-cols-2 gap-2 text-sm text-slate-700">
                {['Agra', 'Kanpur', 'Ambur', 'Bahadurgarh', 'Delhi NCR', 'Mumbai', 'Bengaluru', 'Chennai', 'Hyderabad', 'Kolkata', 'Guwahati', 'Ahmedabad'].map((c) => (
                  <li key={c} className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-3xl bg-gradient-to-br from-blue-50 via-white to-amber-50 border border-slate-200 p-6 md:p-8">
                <div className="grid grid-cols-2 gap-4">
                  <MiniInfo icon={Users}   label="Businesses onboarded" value="2,500+" />
                  <MiniInfo icon={MapPin}  label="Warehousing hubs"     value="7" />
                  <MiniInfo icon={Truck}   label="Courier partners"     value="10+" />
                  <MiniInfo icon={ShieldCheck} label="KYC-verified sellers" value="100%" />
                </div>
                <blockquote className="mt-6 rounded-2xl bg-white/80 backdrop-blur border border-slate-200 p-5">
                  <p className="text-sm text-slate-700 leading-relaxed">
                    &ldquo;We moved from three regional distributors to Procur in six weeks. Our margins improved 22% and
                    our reorder cycle shrank from 21 days to 6.&rdquo;
                  </p>
                  <footer className="mt-3 text-xs text-slate-500">
                    <strong className="text-slate-800">Amit K.</strong> · Multi-store Retailer, Delhi NCR
                  </footer>
                </blockquote>
              </div>
            </div>
          </div>
        </section>

        {/* -------------------- Final CTA -------------------- */}
        <section aria-labelledby="cta-heading" className="container pb-24">
          <div className="rounded-3xl bg-slate-950 text-white p-8 md:p-14 relative overflow-hidden">
            <div className="absolute inset-0 opacity-30 pointer-events-none" aria-hidden="true"
              style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(37,99,235,.35), transparent 55%), radial-gradient(circle at 80% 70%, rgba(245,158,11,.28), transparent 55%)' }} />
            <div className="relative max-w-3xl">
              <h2 id="cta-heading" className="text-3xl md:text-4xl font-bold tracking-tight">
                Ready to build a fairer footwear supply chain with us?
              </h2>
              <p className="mt-4 text-slate-300 leading-relaxed">
                Whether you’re a retailer sourcing your next season or a manufacturer scaling nationwide, Procur is the platform built for you.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/get-started" className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full bg-[#2563EB] text-white text-sm font-semibold shadow-[0_1px_2px_rgba(37,99,235,.35),0_8px_20px_-8px_rgba(37,99,235,.6)] hover:bg-[#1D4ED8] hover:-translate-y-0.5 transition-all">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/#contact" className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full border border-slate-700 text-slate-100 text-sm font-semibold hover:bg-slate-900 transition-colors">
                  Talk to Sales
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  )
}

/* --------------------------------------------------------------------- */
/*  Small helpers                                                         */
/* --------------------------------------------------------------------- */

function MiniInfo({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl bg-white/80 backdrop-blur border border-slate-200 p-4">
      <div className="h-9 w-9 rounded-lg bg-slate-900 text-white grid place-items-center">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </div>
      <div className="mt-3 text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
      <div className="mt-0.5 text-xl font-bold text-slate-900">{value}</div>
    </div>
  )
}
