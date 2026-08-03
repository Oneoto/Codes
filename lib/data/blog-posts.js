/**
 * Blog seed data.
 * ---------------
 * Static posts for the /blog landing page. When the CMS is wired up later,
 * replace this file with a fetcher that hits the CMS API — the shape stays
 * identical so downstream components need zero changes.
 *
 * Each post:
 *   slug        — URL-safe unique id
 *   title       — headline
 *   excerpt     — 1-2 line teaser
 *   category    — one of CATEGORIES[].slug (below)
 *   cover       — Unsplash cover URL
 *   author      — { name, role }
 *   readMinutes — estimated read time
 *   publishedAt — ISO date
 *   featured    — boolean, only ONE post should be featured at a time
 */

export const BLOG_CATEGORIES = [
  { slug: 'industry',        name: 'Industry Insights', accent: ['#f97316', '#ef4444'] },
  { slug: 'manufacturers',   name: 'Manufacturer Stories', accent: ['#8b5cf6', '#ec4899'] },
  { slug: 'retailers',       name: 'Retailer Playbook', accent: ['#0ea5e9', '#2563eb'] },
  { slug: 'trends',          name: 'Product Trends', accent: ['#10b981', '#059669'] },
  { slug: 'procur',          name: 'Procur Updates', accent: ['#f59e0b', '#f97316'] },
]

export const BLOG_POSTS = [
  {
    slug: 'india-b2b-footwear-outlook-2026',
    title: 'India’s B2B footwear outlook for 2026: five shifts to watch',
    excerpt: 'From factory digitisation to hyperlocal fulfilment, here are the five moves that will decide who wins the next twelve months of Indian wholesale footwear.',
    category: 'industry',
    cover: 'https://images.unsplash.com/photo-1646139498425-5bceb422ba6a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzB8MHwxfHNlYXJjaHwzfHxzaG9lJTIwZmFjdG9yeXxlbnwwfHx8fDE3ODU3NDQ3MDd8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Procur Editorial', role: 'Research desk' },
    readMinutes: 7,
    publishedAt: '2026-07-24T09:00:00Z',
    featured: true,
  },
  {
    slug: 'agra-factory-scaled-3x-with-storefronts',
    title: 'How an Agra factory tripled orders after launching a Procur storefront',
    excerpt: 'A 20-year-old family unit swapped its offline-only playbook for a QR-first storefront — and unlocked a fresh channel of verified retailers in three months.',
    category: 'manufacturers',
    cover: 'https://images.unsplash.com/photo-1768550996860-2d8666f4c0bb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzB8MHwxfHNlYXJjaHwyfHxzaG9lJTIwZmFjdG9yeXxlbnwwfHx8fDE3ODU3NDQ3MDd8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Ridhima Sethi', role: 'Growth stories' },
    readMinutes: 6,
    publishedAt: '2026-07-18T09:00:00Z',
  },
  {
    slug: 'craftsmanship-behind-durable-shoe',
    title: 'The craftsmanship behind a genuinely durable pair of shoes',
    excerpt: 'What separates a two-season shoe from a two-year one? We spent a week on the cutting floor to find out — and translate it for wholesale buyers.',
    category: 'trends',
    cover: 'https://images.unsplash.com/photo-1477517787936-70ba786643fd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwxfHxmb290d2VhciUyMG1hbnVmYWN0dXJpbmd8ZW58MHx8fHwxNzg1NzQ0NzA4fDA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Ashwin Nair', role: 'Product editor' },
    readMinutes: 8,
    publishedAt: '2026-07-10T09:00:00Z',
  },
  {
    slug: 'retailer-negotiation-cheat-sheet',
    title: 'The wholesale negotiation cheat-sheet every new retailer needs',
    excerpt: 'MOQs, tiered pricing, and lead-time buffers explained — with the exact scripts we’ve seen close 12% better margins on Procur.',
    category: 'retailers',
    cover: 'https://images.unsplash.com/photo-1633464130613-0a9154299ac2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHw0fHx3aG9sZXNhbGUlMjBzaG9lc3xlbnwwfHx8fDE3ODU3NDQ3MDh8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Kavya Menon', role: 'Retailer coach' },
    readMinutes: 5,
    publishedAt: '2026-07-02T09:00:00Z',
  },
  {
    slug: 'sneaker-drop-inventory-playbook',
    title: 'The inventory playbook for a smart sneaker drop',
    excerpt: 'How top storefronts on Procur decide sizes, colours, and pack ratios before a big drop — without ending the season in dead stock.',
    category: 'trends',
    cover: 'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwzfHx3aG9sZXNhbGUlMjBzaG9lc3xlbnwwfHx8fDE3ODU3NDQ3MDh8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Ridhima Sethi', role: 'Growth stories' },
    readMinutes: 6,
    publishedAt: '2026-06-25T09:00:00Z',
  },
  {
    slug: 'quality-control-on-the-cutting-floor',
    title: 'Quality control on the cutting floor: five checks that never miss',
    excerpt: 'The five things every buyer should look for in a factory audit — shared by three of India’s leading manufacturing consultants.',
    category: 'manufacturers',
    cover: 'https://images.unsplash.com/photo-1653868249587-284b275a1c67?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwyfHxmb290d2VhciUyMG1hbnVmYWN0dXJpbmd8ZW58MHx8fHwxNzg1NzQ0NzA4fDA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Ashwin Nair', role: 'Product editor' },
    readMinutes: 9,
    publishedAt: '2026-06-18T09:00:00Z',
  },
  {
    slug: 'featured-brands-launch',
    title: 'Introducing Featured Brands — spotlight for verified manufacturers',
    excerpt: 'Every manufacturer with a live storefront can now be pinned to the top of /store. Here’s how the editorial team picks them and what it means for retailers.',
    category: 'procur',
    cover: 'https://images.unsplash.com/photo-1633464130613-0a9154299ac2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHw0fHx3aG9sZXNhbGUlMjBzaG9lc3xlbnwwfHx8fDE3ODU3NDQ3MDh8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Procur Team', role: 'Product' },
    readMinutes: 4,
    publishedAt: '2026-06-10T09:00:00Z',
  },
]
