/**
 * Site-wide footer. Extracted from /app/app/page.js so marketing sub-pages
 * (About, Careers, etc.) can share the same navigation surface without
 * duplicating markup. Kept as a server component — no client interactivity.
 */
import Link from 'next/link'
import {
  Mail, PhoneCall, MapPin, Linkedin, Facebook, Instagram, Youtube,
  ShieldCheck, Globe,
} from 'lucide-react'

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
    title: 'Product',
    items: [
      { label: 'For Manufacturers', href: '/#manufacturers' },
      { label: 'For Retailers',      href: '/#retailers' },
      { label: 'Categories',         href: '/#categories' },
      { label: 'API',                href: '/#api' },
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
  {
    title: 'Legal',
    items: [
      { label: 'Privacy Policy', href: '/legal/privacy' },
      { label: 'Terms',          href: '/legal/terms' },
      { label: 'GDPR',           href: '/legal/gdpr' },
      { label: 'Security',       href: '/legal/security' },
      { label: 'Cookies',        href: '/legal/cookies' },
    ],
  },
]

const SOCIALS = [
  { Icon: Linkedin,  href: 'https://linkedin.com/company/procur',  label: 'LinkedIn' },
  { Icon: Facebook,  href: 'https://facebook.com/procur',           label: 'Facebook' },
  { Icon: Instagram, href: 'https://instagram.com/procur',          label: 'Instagram' },
  { Icon: Youtube,   href: 'https://youtube.com/@procur',           label: 'YouTube' },
]

export default function Footer() {
  return (
    <footer id="contact" className="bg-slate-950 text-slate-300 pt-20 pb-8">
      <div className="container">
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4">
            <Link href="/" className="flex items-center gap-2" aria-label="Procur home">
              <div className="h-14 w-14 rounded-2xl bg-white grid place-items-center border border-slate-800 overflow-hidden">
                <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
              </div>
            </Link>
            <p className="mt-4 text-sm text-slate-400 max-w-sm leading-relaxed">
              India&apos;s smart B2B marketplace connecting footwear manufacturers with retailers, wholesalers and distributors.
            </p>
            <address className="mt-6 not-italic space-y-2 text-sm">
              <div className="flex items-center gap-2 text-slate-400"><Mail className="h-4 w-4" /> <a href="mailto:hello@procur.in" className="hover:text-blue-400 transition">hello@procur.in</a></div>
              <div className="flex items-center gap-2 text-slate-400"><PhoneCall className="h-4 w-4" /> <a href="tel:+918001234567" className="hover:text-blue-400 transition">+91 800 123 4567</a></div>
              <div className="flex items-center gap-2 text-slate-400"><MapPin className="h-4 w-4" /> Bengaluru · Agra · Mumbai</div>
            </address>
            <div className="mt-6 flex gap-2">
              {SOCIALS.map(({ Icon, href, label }) => (
                <a key={label} href={href} aria-label={label} rel="noopener noreferrer" target="_blank"
                  className="h-9 w-9 grid place-items-center rounded-lg bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white transition">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <nav className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-8" aria-label="Footer">
            {COLUMNS.map((c) => (
              <div key={c.title}>
                <div className="font-semibold text-white text-sm mb-4">{c.title}</div>
                <ul className="space-y-2.5">
                  {c.items.map((it) => (
                    <li key={it.label}>
                      <Link href={it.href} className="text-sm text-slate-400 hover:text-blue-400 transition">{it.label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-14 pt-6 border-t border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500">© {new Date().getFullYear()} · A Devottam Siddharth Product · All rights reserved.</div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-green-500" /> ISO 27001 Certified</span>
            <span className="flex items-center gap-1"><Globe className="h-3 w-3 text-blue-400" /> Made in India</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
