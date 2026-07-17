/**
 * Site-wide footer — premium marketing surface.
 * -------------------------------------------------------
 * Redesigned to include:
 *   - Ambient gradient background with subtle noise
 *   - CTA / newsletter band at the top
 *   - Service showcase row (Warehouse, Express, Creator Connect)
 *   - 4-column link grid
 *   - Brand + contact + socials
 *   - Trust badges + certifications
 *   - Sub-footer with legal + language + made-in-India
 *
 * Kept as a server component (no client interactivity) so it renders
 * on every page including static / SEO routes without hydration cost.
 */
import Link from 'next/link'
import {
  Mail, PhoneCall, MapPin, Linkedin, Facebook, Instagram, Youtube,
  ShieldCheck, Globe, ArrowRight, Sparkles, Warehouse, Rocket,
  Users, Award, Lock, Zap, Send, Receipt, Building2, Briefcase,
} from 'lucide-react'

/* ---------- Config ---------- */

const COLUMNS = [
  {
    title: 'Company',
    items: [
      { label: 'About',    href: '/about' },
      { label: 'Careers',  href: '/careers' },
      { label: 'Blog',     href: '/blog' },
      { label: 'Press',    href: '/press' },
      { label: 'Partners', href: '/partners' },
    ],
  },
  {
    title: 'Marketplace',
    items: [
      { label: 'For Manufacturers', href: '/#manufacturers' },
      { label: 'For Retailers',      href: '/#retailers' },
      { label: 'Categories',         href: '/#categories' },
      { label: 'How it works',       href: '/#workflow' },
      { label: 'Pricing',            href: '/#pricing' },
    ],
  },
  {
    title: 'Services',
    items: [
      { label: 'Procur Warehouse', href: '/warehouse', highlight: true },
      { label: 'Procur Express',    href: '/procur-express' },
      { label: 'Creator Connect',   href: '/creator-connect' },
      { label: 'API access',        href: '/#api' },
    ],
  },
  {
    title: 'Support',
    items: [
      { label: 'Contact',      href: '/#contact' },
      { label: 'Help Center',  href: '/#contact' },
      { label: 'Community',    href: '/community' },
      { label: 'Status',       href: '/status' },
      { label: 'Report Issue', href: '/report-issue' },
    ],
  },
]

const LEGAL = [
  { label: 'Privacy Policy',       href: '/privacy-policy' },
  { label: 'Refund Policy',        href: '/refund-policy'  },
  { label: 'Terms and Conditions', href: '/terms-and-conditions' },
  { label: 'GDPR',                 href: '/legal/gdpr'     },
  { label: 'Security',             href: '/legal/security' },
  { label: 'Cookies',              href: '/legal/cookies'  },
]

const SOCIALS = [
  { Icon: Linkedin,  href: 'https://linkedin.com/company/procur',  label: 'LinkedIn'  },
  { Icon: Facebook,  href: 'https://facebook.com/procur',           label: 'Facebook'  },
  { Icon: Instagram, href: 'https://instagram.com/procur',          label: 'Instagram' },
  { Icon: Youtube,   href: 'https://youtube.com/@procur',           label: 'YouTube'   },
]

const SERVICES = [
  {
    Icon: Warehouse,
    title: 'Procur Warehouse',
    body: 'Storage + last-mile in 12+ cities',
    href: '/warehouse',
    accent: 'from-blue-500/20 to-indigo-500/20 border-blue-400/30 text-blue-300',
  },
  {
    Icon: Rocket,
    title: 'Procur Express',
    body: '30-min B2B hyperlocal delivery',
    href: '/procur-express',
    accent: 'from-emerald-500/20 to-teal-500/20 border-emerald-400/30 text-emerald-300',
  },
  {
    Icon: Sparkles,
    title: 'Creator Connect',
    body: 'Grow your brand with creators',
    href: '/creator-connect',
    accent: 'from-purple-500/20 to-pink-500/20 border-purple-400/30 text-purple-300',
  },
]

const TRUST_BADGES = [
  {
    Icon: Receipt,
    label: 'GSTIN',
    value: '29FRZPS87383ZP',
    color: 'text-emerald-400',
    mono: true,
  },
  {
    Icon: Building2,
    label: 'Registered as',
    value: 'OneOto India',
    color: 'text-blue-400',
  },
  {
    Icon: Sparkles,
    label: 'Creators',
    value: 'creator@procur.in',
    href: 'mailto:creator@procur.in',
    color: 'text-amber-400',
  },
  {
    Icon: Briefcase,
    label: 'Business',
    value: 'business@procur.in',
    href: 'mailto:business@procur.in',
    color: 'text-purple-400',
  },
]

/* ---------- Component ---------- */

export default function Footer() {
  return (
    <footer id="contact" className="relative overflow-hidden bg-slate-950 text-slate-300 pt-16 md:pt-20">
      {/* Ambient gradient blobs */}
      <div className="pointer-events-none absolute inset-0 opacity-40" aria-hidden="true">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-blue-600/40 blur-[140px]" />
        <div className="absolute -bottom-40 -right-40 h-[540px] w-[540px] rounded-full bg-purple-600/40 blur-[140px]" />
      </div>
      {/* Dotted grid */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden="true"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '30px 30px' }} />

      <div className="container relative">
        {/* ---------- Newsletter / CTA band ---------- */}
        <div className="relative rounded-3xl bg-gradient-to-br from-white/[.06] to-white/[.02] backdrop-blur border border-white/10 p-6 md:p-10 mb-16 overflow-hidden">
          <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-blue-500/20 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 h-40 w-40 rounded-full bg-purple-500/20 blur-3xl" />
          <div className="relative grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-blue-300">
                <Zap className="h-3 w-3" /> Weekly insights
              </div>
              <h2 className="mt-3 text-2xl md:text-3xl font-black text-white tracking-tight leading-tight">
                Get the Procur pulse in your inbox.
              </h2>
              <p className="mt-2 text-sm text-slate-400 max-w-lg">
                Wholesale price movements, top-selling categories, and platform updates &mdash; one crisp email every Monday.
              </p>
            </div>
            <form className="lg:col-span-5 flex flex-col sm:flex-row gap-2" action="#" method="post">
              <label htmlFor="newsletter-email" className="sr-only">Business email</label>
              <div className="relative flex-1">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                <input
                  id="newsletter-email"
                  type="email"
                  name="email"
                  placeholder="you@company.com"
                  autoComplete="email"
                  className="w-full h-12 rounded-full bg-white/10 border border-white/15 backdrop-blur pl-10 pr-4 text-sm text-white placeholder:text-slate-500 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/20 transition"
                />
              </div>
              <button
                type="submit"
                className="group inline-flex items-center justify-center gap-1.5 h-12 px-6 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-sm font-bold shadow-lg shadow-blue-600/30 hover:-translate-y-0.5 transition-all"
              >
                Subscribe <Send className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </form>
          </div>
        </div>

        {/* ---------- Services showcase ---------- */}
        <div className="grid md:grid-cols-3 gap-3 mb-16">
          {SERVICES.map(({ Icon, title, body, href, accent }) => (
            <Link
              key={title}
              href={href}
              className={`group relative rounded-2xl border bg-gradient-to-br ${accent} backdrop-blur p-5 hover:border-white/40 hover:-translate-y-0.5 transition-all overflow-hidden`}
            >
              <div className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/5 blur-2xl group-hover:bg-white/10 transition-colors" />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/10 backdrop-blur grid place-items-center">
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                  <div className="mt-3 font-bold text-white">{title}</div>
                  <div className="mt-1 text-xs text-slate-300 leading-relaxed">{body}</div>
                </div>
                <ArrowRight className="h-4 w-4 text-white/60 group-hover:text-white group-hover:translate-x-1 transition-all shrink-0 mt-1" />
              </div>
            </Link>
          ))}
        </div>

        {/* ---------- Main grid ---------- */}
        <div className="grid lg:grid-cols-12 gap-10 pb-14">
          {/* Brand column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2" aria-label="Procur home">
              <div className="h-14 w-14 rounded-2xl bg-white grid place-items-center border border-slate-800 overflow-hidden shadow-xl">
                <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
              </div>
              <span className="text-2xl font-black text-white tracking-tight">Procur</span>
            </Link>
            <p className="mt-5 text-sm text-slate-400 max-w-sm leading-relaxed">
              India&rsquo;s smart B2B marketplace connecting footwear manufacturers with retailers, wholesalers, and distributors &mdash; with transparent pricing and guaranteed logistics.
            </p>
            <address className="mt-6 not-italic space-y-2.5 text-sm">
              <a href="mailto:hello@procur.in" className="flex items-center gap-2 text-slate-400 hover:text-blue-400 transition group">
                <div className="h-8 w-8 rounded-lg bg-white/5 border border-white/10 grid place-items-center group-hover:bg-blue-500/20 group-hover:border-blue-400/30 transition-colors">
                  <Mail className="h-3.5 w-3.5" />
                </div>
                hello@procur.in
              </a>
              <a href="tel:+918001234567" className="flex items-center gap-2 text-slate-400 hover:text-blue-400 transition group">
                <div className="h-8 w-8 rounded-lg bg-white/5 border border-white/10 grid place-items-center group-hover:bg-blue-500/20 group-hover:border-blue-400/30 transition-colors">
                  <PhoneCall className="h-3.5 w-3.5" />
                </div>
                +91 800 123 4567
              </a>
              <div className="flex items-center gap-2 text-slate-400">
                <div className="h-8 w-8 rounded-lg bg-white/5 border border-white/10 grid place-items-center">
                  <MapPin className="h-3.5 w-3.5" />
                </div>
                Bengaluru &middot; Agra &middot; Mumbai
              </div>
            </address>
            <div className="mt-6 flex gap-2">
              {SOCIALS.map(({ Icon, href, label }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  rel="noopener noreferrer"
                  target="_blank"
                  className="h-10 w-10 grid place-items-center rounded-xl bg-white/5 border border-white/10 text-slate-300 hover:bg-gradient-to-br hover:from-blue-600 hover:to-purple-600 hover:text-white hover:border-transparent hover:-translate-y-0.5 transition-all"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          <nav className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-8" aria-label="Footer">
            {COLUMNS.map((c) => (
              <div key={c.title}>
                <div className="font-bold text-white text-sm mb-4 tracking-wide uppercase text-[11px] flex items-center gap-2">
                  {c.title}
                  <span className="h-px flex-1 bg-gradient-to-r from-white/20 to-transparent" />
                </div>
                <ul className="space-y-2.5">
                  {c.items.map((it) => (
                    <li key={it.label}>
                      <Link
                        href={it.href}
                        className={`group inline-flex items-center gap-1.5 text-sm transition ${
                          it.highlight
                            ? 'text-blue-300 hover:text-blue-200'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <span className="h-1 w-1 rounded-full bg-slate-600 group-hover:bg-blue-400 group-hover:w-3 transition-all" />
                        {it.label}
                        {it.highlight && (
                          <span className="text-[9px] font-bold uppercase tracking-wider rounded-full bg-blue-500/20 text-blue-300 px-1.5 py-0.5 border border-blue-400/30">New</span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* ---------- Trust badges strip ---------- */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pb-8">
          {TRUST_BADGES.map(({ Icon, label, value, href, color, mono }) => {
            const inner = (
              <>
                <Icon className={`h-4 w-4 shrink-0 ${color}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</div>
                  <div className={`mt-0.5 text-xs font-semibold text-slate-200 truncate ${mono ? 'font-mono tracking-wide' : ''}`}>{value}</div>
                </div>
              </>
            )
            const cls = 'flex items-center gap-2.5 rounded-xl bg-white/[.03] border border-white/10 px-4 py-3 hover:bg-white/[.06] hover:border-white/20 transition-colors'
            return href ? (
              <a key={label} href={href} className={cls}>{inner}</a>
            ) : (
              <div key={label} className={cls}>{inner}</div>
            )
          })}
        </div>

        {/* ---------- Sub-footer ---------- */}
        <div className="border-t border-white/10 pt-6 pb-8 flex flex-col md:flex-row items-center md:items-start justify-between gap-4">
          <div className="text-center md:text-left">
            <div className="text-xs text-slate-500">
              &copy; {new Date().getFullYear()} Procur &middot; A Devottam Siddharth Product &middot; All rights reserved.
            </div>
            <ul className="mt-2 flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-1">
              {LEGAL.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-xs text-slate-500 hover:text-slate-300 transition">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/20 px-3 py-1 text-emerald-300 font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" /> All systems operational
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe className="h-3 w-3 text-blue-400" /> Made in <span className="font-semibold text-slate-300">India</span> &#x1F1EE;&#x1F1F3;
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
