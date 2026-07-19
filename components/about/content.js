/**
 * Content data for the About page.
 * Kept as a plain module so it's importable from BOTH the server page
 * (for SEO fallback rendering) and the client component (for animated UI).
 */
import {
  Compass, Target, HeartHandshake, ShieldCheck, Sparkles, TrendingUp,
  Users, Factory, Store, Truck, Wallet, PackageCheck, BarChart3, Globe,
  Award, MapPin,
} from 'lucide-react'

export const PILLARS = [
  {
    key: 'vision', icon: Compass, accent: 'from-blue-500 to-indigo-600',
    glow: 'shadow-[0_20px_60px_-20px_rgba(59,130,246,0.55)]',
    tone: 'bg-blue-500/10 text-blue-300 border-blue-400/20',
    label: 'Vision',
    tagline: 'The digital backbone of Indian footwear.',
    body: 'To become the trusted digital backbone of India\u2019s footwear industry \u2014 empowering every manufacturer, retailer and wholesaler to trade seamlessly, transparently and at fair value, from any corner of the country.',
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

export const STATS = [] // Retained for backward-compatibility; About page no longer shows invented headline stats.

export const RETAILER_BENEFITS = [
  { icon: ShieldCheck,  title: 'Verified Manufacturer Network',
    body: 'Every factory is vetted for KYC, GST and business standing before it goes live. You know exactly who you are buying from.' },
  { icon: Wallet,       title: 'Wholesale Pricing, Direct from Factory',
    body: 'Buy factory-direct without long distributor chains. Transparent pricing, honest markups, no hidden fees.' },
  { icon: PackageCheck, title: 'Order at Your Own Scale',
    body: 'Whether you\u2019re re-stocking a single store or filling a chain, low order thresholds keep fair prices within reach.' },
  { icon: Truck,        title: 'Reliable Dispatch & Escrow Payments',
    body: 'Every accepted order moves on a clear timeline. Money stays safely in escrow until your delivery is complete.' },
]

export const MANUFACTURER_BENEFITS = [
  { icon: Globe,        title: 'Direct-to-Retailer Reach',
    body: 'Skip the middlemen. Sell nationwide from your factory floor without sales agents or exclusive contracts.' },
  { icon: Wallet,       title: 'Predictable Payouts',
    body: 'Reliable settlement cycles for every delivered order \u2014 no more waiting on long credit periods to see your money.' },
  { icon: BarChart3,    title: 'Marketing & Discovery',
    body: 'Featured listings, category ranking and search reach bring the right retailers to your catalogue.' },
  { icon: Truck,        title: 'End-to-End Fulfilment',
    body: 'Warehousing, courier assignment, GST invoicing, returns \u2014 Procur handles all of it so you can focus on making shoes.' },
]

export const VALUES = [
  { icon: ShieldCheck, title: 'Trust',        body: 'Every manufacturer verified, every payment protected in escrow, every SKU quality-checked before dispatch.' },
  { icon: Sparkles,    title: 'Transparency', body: 'Clear pricing. Documented commissions. No surge pricing. No dark patterns. What you see is what you pay.' },
  { icon: TrendingUp,  title: 'Growth',       body: 'Data, insights and tools that scale your business \u2014 not just our platform metrics.' },
  { icon: Award,       title: 'Excellence',   body: 'India-quality, world-standard. From leather to logistics, we refuse the shortcuts.' },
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

/**
 * The outcomes we work toward — described as commitments, not invented numbers.
 * If real, audited metrics become available later, they can be added alongside
 * these principles rather than replacing them.
 */
export const IMPACT = [
  { key: 'makers',      icon: HeartHandshake,
    title: 'Value back to the makers',
    body:  'Every rupee we help reroute from long distribution chains flows back to the manufacturers, artisans and clusters actually making the shoes.' },
  { key: 'access',      icon: Users,
    title: 'A level playing field',
    body:  'A single-store retailer in a small town gets the same factory-direct price a large chain gets in a metro. Access should not depend on location or scale.' },
  { key: 'reliability', icon: PackageCheck,
    title: 'Predictable operations',
    body:  'Verified sellers, escrow-protected payments and clear dispatch commitments so retailers can plan inventory and manufacturers can plan cash-flow.' },
  { key: 'quality',     icon: Award,
    title: 'Better product, better livelihoods',
    body:  'Fair prices flow into better materials, safer workshops and more consistent quality — for the shopper who eventually wears the shoe.' },
]

export const ABOUT_CONTENT = {
  longForm: [
    'India\u2019s footwear industry sits at the intersection of craft, manufacturing and everyday commerce \u2014 built by families, clusters and small factories that have supplied the country for generations. Yet most of the value they create never travels back to them.',
    'Small manufacturers struggle to sell beyond their district. Retailers pay more than they should because inventory passes through several layers of intermediaries before reaching their shelves. And the shopper picks up a shoe whose price has more to do with the middle of the chain than with the people who made it.',
    'Procur was built to fix this. We are a direct-to-retailer B2B marketplace that gives every verified manufacturer national reach \u2014 and gives every retailer factory-direct sourcing without compromising on quality, logistics or payment safety.',
    'Every rupee we help reroute from intermediaries back to makers and retailers is a rupee that funds better materials, safer workshops and more affordable shoes on Indian shelves. That is our commercial goal and our social one.',
  ],
}
