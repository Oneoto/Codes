import { Zap, Footprints, Briefcase, GraduationCap, Sparkles, Baby, Sun, Waves, Flame, HardHat } from 'lucide-react'

/**
 * Category catalogue for the public marketplace.
 *
 * `aliases` are alternate spellings / short-forms that manufacturers commonly
 * type into the raw `category` field on their product upload. When the public
 * /categories/[slug] page queries products it also matches these aliases so a
 * product uploaded as "Casual", "Casuals" or "Sneaker" still shows up under
 * /categories/casual-shoes. The alias list is also used by the admin
 * "Sync visibility fields" backfill to normalise legacy products'
 * `categorySlug` in one shot.
 */
export const CATEGORIES = [
  { slug: 'sports-shoes',    name: 'Sports Shoes',      description: 'Performance & Comfort',    image: '/images/categories/sports-shoes.jpg',    icon: Zap,           accent: 'from-blue-500 to-cyan-500',
    aliases: ['sports', 'sport', 'sports shoe', 'sport shoe', 'running', 'running shoe', 'running shoes', 'trainer', 'trainers', 'athletic', 'athletic shoes'] },
  { slug: 'casual-shoes',    name: 'Casual Shoes',      description: 'Everyday Comfort',         image: '/images/categories/casual-shoes.jpg',    icon: Footprints,    accent: 'from-indigo-500 to-purple-500',
    aliases: ['casual', 'casuals', 'casual shoe', 'sneaker', 'sneakers', 'canvas', 'canvas shoes', 'loafer', 'loafers', 'moccasin', 'moccasins', 'moccassion', 'slip on', 'slip-on', 'slipons', 'lifestyle'] },
  { slug: 'formal-shoes',    name: 'Formal Shoes',      description: 'Professional & Elegant',   image: '/images/categories/formal-shoes.jpg',    icon: Briefcase,     accent: 'from-slate-700 to-slate-900',
    aliases: ['formal', 'formals', 'formal shoe', 'oxford', 'oxfords', 'derby', 'brogue', 'brogues', 'office', 'office shoes', 'dress shoes', 'dress shoe'] },
  { slug: 'school-shoes',    name: 'School Shoes',      description: 'Durable & Comfortable',    image: '/images/categories/school-shoes.jpg',    icon: GraduationCap, accent: 'from-amber-500 to-orange-500',
    aliases: ['school', 'schools', 'school shoe', 'uniform', 'uniform shoes', 'kids school', 'boys school', 'girls school'] },
  { slug: 'sandals',         name: 'Sandals',           description: 'Stylish & Breathable',     image: '/images/categories/sandals.jpg',         icon: Sun,           accent: 'from-yellow-500 to-amber-500',
    aliases: ['sandal', 'sandle', 'sandles', 'floater', 'floaters', 'flat sandals', 'sports sandal', 'sports sandals'] },
  { slug: 'slippers',        name: 'Slippers',          description: 'Lightweight & Durable',    image: '/images/categories/slippers.jpg',        icon: Waves,         accent: 'from-sky-500 to-blue-500',
    aliases: ['slipper', 'slippers', 'flip flop', 'flip flops', 'flipflop', 'flipflops', 'chappal', 'chappals', 'slide', 'slides', 'hawaii', 'hawaii slipper'] },
  { slug: 'boots',           name: 'Boots',             description: 'Rugged & Durable',         image: '/images/categories/boots.jpg',           icon: Flame,         accent: 'from-red-500 to-orange-600',
    aliases: ['boot', 'boots', 'ankle boot', 'ankle boots', 'chelsea', 'chelsea boot', 'chukka', 'combat boots', 'work boots', 'safety shoes', 'safety shoe'] },
  { slug: 'kids-footwear',   name: 'Kids Footwear',     description: 'Fun & Comfortable',        image: '/images/categories/kids-footwear.jpg',   icon: Baby,          accent: 'from-teal-500 to-emerald-500',
    aliases: ['kids', 'kid', 'children', 'children footwear', 'kids shoe', 'kids shoes', 'baby', 'baby shoes', 'infant', 'boys', 'girls', 'toddler', 'toddler shoes'] },
  { slug: 'womens-footwear', name: "Women's Footwear",  description: 'Elegant & Stylish',        image: '/images/categories/womens-footwear.jpg', icon: Sparkles,      accent: 'from-pink-500 to-rose-500',
    aliases: ['women', 'womens', "women's", 'ladies', 'ladies shoes', 'ladies footwear', 'heels', 'heel', 'pumps', 'ballerina', 'ballerinas', 'flats', 'bellies', 'wedges', 'wedge'] },
]

/**
 * Build a slug -> [candidates] map. Candidates are lower-cased plain-text
 * strings that any of: the categorySlug, the raw category name (case-
 * insensitive), or any alias should match. Used by both the public category
 * query and the admin backfill so the two stay in sync.
 */
export function candidatesForSlug(slug) {
  const cat = CATEGORIES.find((c) => c.slug === slug)
  if (!cat) return []
  const set = new Set()
  const add = (v) => { const s = String(v || '').toLowerCase().trim(); if (s) set.add(s) }
  add(cat.slug)
  add(cat.name)
  for (const a of cat.aliases || []) add(a)
  return [...set]
}

/**
 * Given a raw category string (e.g., "Casual", "Sneakers", "Formal Shoes"),
 * return the canonical slug ("casual-shoes", "casual-shoes", "formal-shoes")
 * or null if no match. Case-insensitive, trim-safe.
 */
export function slugForRawCategory(raw) {
  const s = String(raw || '').toLowerCase().trim()
  if (!s) return null
  for (const cat of CATEGORIES) {
    if (s === cat.slug) return cat.slug
    if (s === cat.name.toLowerCase()) return cat.slug
    for (const a of cat.aliases || []) {
      if (s === String(a).toLowerCase()) return cat.slug
    }
  }
  return null
}
