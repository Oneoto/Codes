/**
 * Central navigation configuration for the Procur marketing site.
 * Kept as a pure data module so every nav surface (desktop mega menu,
 * mobile drawer, breadcrumbs, sitemap) shares the exact same source of
 * truth.  Each item exposes:
 *
 *   { key, label, href, icon, description?, badge?, tooltip? }
 *
 * `icon` is a Lucide component (not a string) so the caller can render
 * it directly without a lookup table.
 */
import {
  ShoppingBag, Store, Factory, LayoutGrid, Warehouse, Rocket,
  Sparkles, HelpCircle, LifeBuoy, PhoneCall, GraduationCap, Info, Briefcase, Users,
} from 'lucide-react'

/* -------- Marketplace mega menu (grouped) -------- */
export const MARKETPLACE_GROUPS = [
  {
    key: 'buy',
    label: 'Buy',
    items: [
      { key: 'retailers', label: 'For Retailers', href: '/#retailers', icon: Store,
        description: 'Source verified wholesale inventory in bulk.' },
      { key: 'categories', label: 'Categories', href: '/#categories', icon: LayoutGrid,
        description: 'Browse the full catalogue across shoe categories.' },
    ],
  },
  {
    key: 'sell',
    label: 'Sell',
    items: [
      { key: 'manufacturers', label: 'For Manufacturers', href: '/#manufacturers', icon: Factory,
        description: 'List your factory and receive B2B orders directly.' },
    ],
  },
  {
    key: 'services',
    label: 'Services',
    items: [
      { key: 'warehouse', label: 'Warehouse', href: '/warehouse', icon: Warehouse,
        description: 'Store inventory in our fulfilment centres.' },
      { key: 'quick-delivery', label: 'Quick Delivery', href: '/procur-express', icon: Rocket,
        description: '30-minute EV-powered B2B delivery.' },
    ],
  },
  {
    key: 'learn',
    label: 'Learn',
    items: [
      { key: 'how-it-works', label: 'How It Works', href: '/#workflow', icon: GraduationCap,
        description: 'Understand the buyer & seller flow end-to-end.' },
    ],
  },
]

/* Flatten helper (used for breadcrumbs + mobile drawer). */
export const MARKETPLACE_ITEMS = MARKETPLACE_GROUPS.flatMap((g) => g.items)

/* -------- Resources dropdown -------- */
export const RESOURCE_ITEMS = [
  { key: 'about', label: 'About Us', href: '/about', icon: Info,
    description: 'Our vision, mission, and the team building Procur.' },
  { key: 'careers', label: 'Careers', href: '/careers', icon: Briefcase,
    description: 'Open roles \u2014 join us in Bengaluru.' },
  { key: 'community', label: 'Community', href: '/community', icon: Users,
    description: 'Connect with manufacturers, retailers, brands and creators.' },
  { key: 'faq', label: 'FAQ', href: '/#faq', icon: HelpCircle,
    description: 'Answers to the most common B2B questions.' },
  { key: 'help', label: 'Help Center', href: '/#contact', icon: LifeBuoy,
    description: 'Guides, docs, and account support articles.' },
  { key: 'contact', label: 'Contact Us', href: '/#contact', icon: PhoneCall,
    description: 'Talk to our team for anything else.' },
]

/* -------- Top-level nav (used to render the header + drawer) -------- */
export const PRIMARY_NAV = [
  { key: 'home',            label: 'Home',            href: '/#home', kind: 'link' },
  { key: 'marketplace',     label: 'Marketplace',     href: '/#marketplace', kind: 'mega',    groups: MARKETPLACE_GROUPS, flat: MARKETPLACE_ITEMS },
  { key: 'creator-connect', label: 'Creator Connect', href: '/creator-connect', kind: 'link',
    badge: 'New', icon: Sparkles,
    tooltip: 'Connect with creators to promote your products.' },
  { key: 'resources',       label: 'Resources',       href: '/#resources', kind: 'dropdown', items: RESOURCE_ITEMS },
]

/* -------- Breadcrumb resolver -------- */
/**
 * Given the current in-page anchor / route, walk the nav config and
 * return a crumb list like:
 *   [{ label: 'Marketplace', href: '#marketplace' }, { label: 'Warehouse', href: '/warehouse' }]
 */
export function resolveBreadcrumbs(active) {
  const clean = String(active || '').replace(/^\/#/, '#')
  if (!clean || clean === '#home' || clean === '/') return []
  // Normalise a nav entry href the same way (strip leading '/' before '#')
  const norm = (h) => String(h || '').replace(/^\/#/, '#')
  for (const top of PRIMARY_NAV) {
    if (norm(top.href) === clean) return [{ label: top.label, href: top.href }]
    if (top.kind === 'mega') {
      const child = top.flat.find((i) => norm(i.href) === clean)
      if (child) return [{ label: top.label, href: top.href }, { label: child.label, href: child.href }]
    }
    if (top.kind === 'dropdown') {
      const child = top.items.find((i) => norm(i.href) === clean)
      if (child) return [{ label: top.label, href: top.href }, { label: child.label, href: child.href }]
    }
  }
  return []
}
