/**
 * Content data for the About page.
 * Kept as a plain module so it's importable from BOTH the server page
 * (for SEO fallback rendering) and the client component (for animated UI).
 */
import {
  Compass, Target, HeartHandshake, ShieldCheck, Sparkles, TrendingUp,
  Users, Factory, Store, Truck, Wallet, PackageCheck, BarChart3, Globe,
  Award, MapPin, Zap, Heart,
} from 'lucide-react'

export const PILLARS = [
  {
    key: 'vision', icon: Compass, accent: 'from-blue-500 to-indigo-600',
    glow: 'shadow-[0_20px_60px_-20px_rgba(59,130,246,0.55)]',
    tone: 'bg-blue-500/10 text-blue-300 border-blue-400/20',
    label: 'Vision',
    tagline: 'The digital backbone of Indian footwear.',
    body: 'To become the trusted digital backbone of India’s ₹1.5 lakh crore footwear industry — empowering every manufacturer, retailer, and wholesaler to trade seamlessly, transparently, and at fair value, from any corner of the country.',
  },
  {
    key: 'mission', icon: Target, accent: 'from-amber-500 to-orange-600',
    glow: 'shadow-[0_20px_60px_-20px_rgba(245,158,11,0.55)]',
    tone: 'bg-amber-500/10 text-amber-300 border-amber-400/20',
    label: 'Mission',
    tagline: 'Digitise wholesale. Remove middlemen. Guarantee quality.',
    body: 'To digitise wholesale footwear commerce in India by removing layered distribution, guaranteeing quality, and enabling every business we serve — from a single-shop retailer in Guwahati to a factory in Kanpur — to grow with confidence, cash-flow, and community.',
  },
  {
    key: 'purpose', icon: HeartHandshake, accent: 'from-emerald-500 to-teal-600',
    glow: 'shadow-[0_20px_60px_-20px_rgba(16,185,129,0.55)]',
    tone: 'bg-emerald-500/10 text-emerald-300 border-emerald-400/20',
    label: 'Purpose',
    tagline: 'Fair sourcing, made simple.',
    body: 'Procur exists so that sourcing footwear feels as simple, transparent, and trustworthy as buying anything else on the internet — while making sure the makers who craft each pair get paid a fair share, on time, every time.',
  },
]

export const STATS = [
  { key: 'mfrs',   value: 500,   suffix: '+',  label: 'Verified Manufacturers' },
  { key: 'cities', value: 12,    suffix: '+',  label: 'Cities Served' },
  { key: 'gmv',    value: 4,     prefix: '₹', suffix: 'Cr+', label: 'Monthly GMV' },
  { key: 'time',   value: 48,    suffix: ' hr',  label: 'Avg. Dispatch Time' },
]

export const RETAILER_BENEFITS = [
  { icon: ShieldCheck,  title: 'Verified Manufacturer Network',
    body: '500+ pre-vetted factories with KYC, GST, and business verification before they go live.' },
  { icon: Wallet,       title: 'Wholesale Pricing, Direct from Factory',
    body: 'Save 20–30% versus traditional distributor chains. Transparent 20% markup — no hidden fees.' },
  { icon: PackageCheck, title: 'Zero MOQ Barriers',
    body: 'Whether you need 12 pairs or 12,000, low MOQs mean everyone sources at fair prices.' },
  { icon: Truck,        title: '48-Hour Dispatch & Escrow Payments',
    body: 'Every accepted order picked up within 48 hours. Money in escrow until successful delivery.' },
]

export const MANUFACTURER_BENEFITS = [
  { icon: Globe,        title: 'Direct-to-Retailer Reach',
    body: 'Skip distributors. Sell nationwide from your factory floor with no sales agent overhead.' },
  { icon: Wallet,       title: 'Weekly Payouts, Guaranteed',
    body: 'Predictable cash-flow. We settle every delivered order every week — no 60-day credit cycles.' },
  { icon: BarChart3,    title: 'Marketing & Discovery',
    body: 'Featured listings, category ranking, and SEO reach bring retailers to your door organically.' },
  { icon: Truck,        title: 'End-to-End Fulfilment',
    body: 'Warehousing, courier assignment, GST invoicing, returns — Procur handles all of it.' },
]

export const VALUES = [
  { icon: ShieldCheck, title: 'Trust',        body: 'Every manufacturer verified, every payment guaranteed, every SKU quality-checked.' },
  { icon: Sparkles,    title: 'Transparency', body: 'Flat 20% markup. Flat 10% platform fee. No surge pricing. No dark patterns.' },
  { icon: TrendingUp,  title: 'Growth',       body: 'Data, insights, and tooling that scale your business — not just our GMV.' },
  { icon: Award,       title: 'Excellence',   body: 'India-quality, world-standard. From leather to logistics, no shortcuts.' },
]

/**
 * Team bios are grounded strictly in each member's designation and previous
 * company. We intentionally avoid inventing schools, awards, quotes or
 * personal history.
 */
export const TEAM = [
  { key: 'siddharth', initials: 'SD', name: 'Siddharth D', role: 'Chief Executive Officer', prev: 'Ex-Meesho',    tone: 'from-blue-500 to-indigo-500', photo: null, linkedin: null,
    focus: 'Vision, strategy & fundraising',
    bio:   'Leads Procur end-to-end \u2014 setting the company\u2019s direction, building the leadership bench and closing the loop between manufacturers, retailers and platform partners. Brings India-scale marketplace experience from Meesho.' },

  { key: 'manas',     initials: 'JM', name: 'J Manas',     role: 'Head of Business',        prev: 'Ex-BCG',       tone: 'from-emerald-500 to-teal-500', photo: null, linkedin: null,
    focus: 'Growth, partnerships & GTM',
    bio:   'Owns Procur\u2019s go-to-market motion \u2014 category strategy, retailer and brand partnerships, and commercial expansion. Applies BCG-style problem structuring to a fast-moving startup context.' },

  { key: 'thavshi',   initials: 'T',  name: 'Thavshi',     role: 'Product Manager',         prev: 'Ex-Nokia',     tone: 'from-purple-500 to-fuchsia-500', photo: null, linkedin: null,
    focus: 'Product, UX & buyer experience',
    bio:   'Shapes how retailers, sellers and admins actually use Procur every day \u2014 from listing flows to order dashboards. Blends enterprise-hardware product discipline from Nokia with modern consumer polish.' },

  { key: 'jhanvi',    initials: 'J',  name: 'Jhanvi',      role: 'Data Scientist',          prev: 'Ex-Qyuki',     tone: 'from-cyan-500 to-sky-500', photo: null, linkedin: null,
    focus: 'Data, ranking & demand forecasting',
    bio:   'Builds the models behind product discovery, demand forecasting and inventory decisions. Brings a media-and-creator data background from Qyuki into commerce, warehousing and delivery analytics.' },

  { key: 'piyush',    initials: 'P',  name: 'Piyush',      role: 'Marketing Manager',       prev: 'Ex-Indiabulls',tone: 'from-amber-500 to-orange-500', photo: null, linkedin: null,
    focus: 'Brand, performance & content',
    bio:   'Runs Procur\u2019s brand voice, performance channels and content engine across manufacturers, retailers and D2C audiences. Carries a financial-services growth marketing background from Indiabulls.' },

  { key: 'sheryas',   initials: 'S',  name: 'Sheryas',     role: 'Head of Revenue',         prev: 'Ex-Chota CFO', tone: 'from-rose-500 to-pink-500', photo: null, linkedin: null,
    focus: 'Revenue, pricing & unit economics',
    bio:   'Owns Procur\u2019s revenue lines, commission structure and unit economics \u2014 keeping every take-rate, service fee and payout transparent. Comes from Chota CFO, where he supported SMB finance across sectors.' },

  { key: 'pratyush',  initials: 'P',  name: 'Pratyush',    role: 'Head of Supply',          prev: 'Ex-Noon',      tone: 'from-slate-700 to-slate-900', photo: null, linkedin: null,
    focus: 'Supply, sourcing & manufacturer network',
    bio:   'Builds and onboards Procur\u2019s manufacturer and supplier network across Agra, Kanpur, Ambur and Bahadurgarh. Brings Middle-East marketplace supply experience from Noon into India\u2019s footwear cluster.' },
]

/**
 * Backers listed with equal visual weight. We do NOT include funding amounts,
 * round names, valuations, dates or quotes \u2014 only the role each backer plays
 * in supporting Procur\u2019s build-out.
 */
export const BACKERS = [
  { key: 'aniket',   name: 'Aniket Bag',                     type: 'Individual Backer',    kind: 'person',  initials: 'AB', tone: 'from-blue-500 to-indigo-600',
    tagline: 'Operator support',
    body:    'Backs Procur as an individual believer in India\u2019s next generation of B2B commerce platforms. Contributes early-stage capital along with hands-on operator guidance on scaling marketplaces.' },

  { key: 'scrapoto', name: 'Scrapoto India Private Limited', type: 'Institutional Backer', kind: 'company', initials: 'SI', tone: 'from-emerald-500 to-teal-600',
    tagline: 'Institutional support',
    body:    'Supports Procur institutionally as an aligned partner focused on India\u2019s commerce, logistics and technology ecosystem. Enables the long-term investment needed to build platforms responsibly.' },
]

export const CITIES = [
  'Agra', 'Kanpur', 'Ambur', 'Bahadurgarh', 'Delhi NCR', 'Mumbai',
  'Bengaluru', 'Chennai', 'Hyderabad', 'Kolkata', 'Guwahati', 'Ahmedabad',
]

export const IMPACT = [
  { key: 'jobs',      value: '4M+',    label: 'People employed by Indian footwear industry',    icon: Users },
  { key: 'save',      value: '20-30%', label: 'Savings for retailers vs. distributor chains',   icon: Wallet },
  { key: 'reorder',   value: '6 days', label: 'Avg. reorder cycle (down from 21 days)',         icon: Zap },
  { key: 'satisfaction', value: '4.8/5', label: 'Satisfaction rating from onboarded brands',    icon: Heart },
]

export const ABOUT_CONTENT = {
  longForm: [
    'India’s footwear industry is worth over ₹1.5 lakh crore and employs more than 4 million people, from tanneries in Kanpur to leather artisans in Ambur. Yet most of that value never reaches the makers.',
    'Small manufacturers struggle to sell beyond their district, and retailers pay 30–40% more because inventory passes through three to five layers of distributors before it lands on their shelves.',
    'Procur was founded in 2025 to fix this. We built a direct-to-retailer marketplace that gives every verified manufacturer national reach — and gives every retailer factory-direct pricing without compromising on quality, logistics, or payment safety.',
    'Every rupee that we help reroute from middlemen back to makers and retailers is a rupee that goes into better materials, safer workshops, and more affordable shoes on Indian shelves. That is our commercial goal and our social one.',
  ],
}
