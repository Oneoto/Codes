/**
 * Blog seed data.
 * ---------------
 * Static posts for the /blog landing + /blog/[slug] pages. When the CMS is
 * wired up later, swap this file for a fetcher — the shape stays identical so
 * downstream components need zero changes.
 *
 * Post shape:
 *   slug        — URL-safe unique id
 *   title       — headline
 *   excerpt     — 1-2 line teaser
 *   category    — one of BLOG_CATEGORIES[].slug
 *   cover       — Unsplash cover URL
 *   author      — { name, role, bio? }
 *   readMinutes — estimated read time
 *   publishedAt — ISO date
 *   featured    — boolean, only ONE post should be featured at a time
 *   body        — array of content blocks:
 *                   { type: 'h2', text }
 *                   { type: 'p',  text }
 *                   { type: 'ul', items: [] }
 *                   { type: 'ol', items: [] }
 *                   { type: 'quote', text, cite? }
 */

export const BLOG_CATEGORIES = [
  { slug: 'industry',        name: 'Industry Insights', accent: ['#f97316', '#ef4444'] },
  { slug: 'manufacturers',   name: 'Manufacturer Stories', accent: ['#8b5cf6', '#ec4899'] },
  { slug: 'retailers',       name: 'Retailer Playbook', accent: ['#0ea5e9', '#2563eb'] },
  { slug: 'trends',          name: 'Product Trends', accent: ['#10b981', '#059669'] },
  { slug: 'procur',          name: 'Procur Updates', accent: ['#f59e0b', '#f97316'] },
]

/** Small helper so the body definitions stay compact and readable. */
const P  = (text) => ({ type: 'p', text })
const H2 = (text) => ({ type: 'h2', text })
const UL = (items) => ({ type: 'ul', items })
const Q  = (text, cite) => ({ type: 'quote', text, cite })

export const BLOG_POSTS = [
  {
    slug: 'india-b2b-footwear-outlook-2026',
    title: 'India\u2019s B2B footwear outlook for 2026: five shifts to watch',
    excerpt: 'From factory digitisation to hyperlocal fulfilment, here are the five moves that will decide who wins the next twelve months of Indian wholesale footwear.',
    category: 'industry',
    cover: 'https://images.unsplash.com/photo-1646139498425-5bceb422ba6a?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzB8MHwxfHNlYXJjaHwzfHxzaG9lJTIwZmFjdG9yeXxlbnwwfHx8fDE3ODU3NDQ3MDd8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Procur Editorial', role: 'Research desk', bio: 'The Procur research team monitors wholesale footwear trends across 40+ cities and publishes a quarterly outlook read by 15,000+ manufacturers and retailers.' },
    readMinutes: 7,
    publishedAt: '2026-07-24T09:00:00Z',
    featured: true,
    body: [
      P('India\u2019s B2B footwear market is quietly turning a corner. What used to be a whisper-network of factory reps and city wholesalers is now a searchable, verifiable, and increasingly digital economy \u2014 and 2026 is the year the shift becomes impossible to ignore.'),
      P('We spent the last quarter talking to more than 200 factory owners, wholesalers, and independent retailers to figure out which behaviours are actually changing on the ground. Five clear shifts stood out.'),
      H2('1. Verified storefronts replace the WhatsApp catalogue'),
      P('The single-largest change we saw is manufacturers moving off scattered WhatsApp catalogues onto verified public storefronts. Retailers get a live, KYC-cleared front door with pricing gated behind login \u2014 factories get a QR poster they can print and share.'),
      H2('2. Hyperlocal delivery beats the two-week factory lead time'),
      P('Same-day and next-day fulfilment for wholesale orders was a fringe idea in 2024. In 2026 it\u2019s becoming the default expectation for orders under 200 pairs. Procur Express and similar dark-store networks are the reason.'),
      H2('3. GST is a green flag, not a barrier'),
      P('New retailers used to see GST verification as friction. In 2026 it\u2019s the primary trust signal \u2014 unverified storefronts convert 60% worse than verified ones on the same catalogue.'),
      H2('4. Data trumps intuition on drops'),
      UL([
        'Size-run planning based on last-quarter demand, not last-year gut feel',
        'Colour ratios read from actual sell-through, not showroom favourites',
        'Reorder triggers tied to real-time stock, not weekly stocktake',
      ]),
      Q('If your factory still does a size-9 heavy pack because "that\u2019s what always sold," you\u2019re shipping dead stock. The data has moved.', 'Ridhima Sethi, Growth stories'),
      H2('5. Creator-led B2B is not a fad'),
      P('The final shift is the strangest one. Sneaker creators and shoe reviewers are now driving genuine wholesale demand \u2014 not just consumer sell-through. Procur\u2019s Creator Connect launched in Q2 partly to formalise this.'),
      P('The manufacturers who lean into these five shifts will end 2026 with more orders, tighter working capital cycles, and \u2014 crucially \u2014 a defensible customer base that isn\u2019t one wholesaler defection away from disaster.'),
    ],
  },
  {
    slug: 'agra-factory-scaled-3x-with-storefronts',
    title: 'How an Agra factory tripled orders after launching a Procur storefront',
    excerpt: 'A 20-year-old family unit swapped its offline-only playbook for a QR-first storefront \u2014 and unlocked a fresh channel of verified retailers in three months.',
    category: 'manufacturers',
    cover: 'https://images.unsplash.com/photo-1768550996860-2d8666f4c0bb?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzB8MHwxfHNlYXJjaHwyfHxzaG9lJTIwZmFjdG9yeXxlbnwwfHx8fDE3ODU3NDQ3MDd8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Ridhima Sethi', role: 'Growth stories', bio: 'Ridhima writes the Procur growth-stories column, spotlighting founders who are quietly rebuilding India\u2019s wholesale footwear economy.' },
    readMinutes: 6,
    publishedAt: '2026-07-18T09:00:00Z',
    body: [
      P('When Rakesh Kansal took over his family\u2019s Agra footwear unit in 2004, the business ran on relationships \u2014 a rotating cast of city wholesalers, cash-on-delivery, and a paper ledger. Twenty years later, that same trust network was quietly becoming a ceiling.'),
      Q('Every wholesaler wanted to be my only wholesaler. And every time one of them missed a payment, my working capital took the hit.', 'Rakesh Kansal, owner'),
      P('Rakesh started experimenting with a Procur storefront in April. Twelve weeks later his unit\u2019s monthly order volume had roughly tripled \u2014 driven almost entirely by new retailers who had never walked past his factory in person.'),
      H2('What actually changed'),
      UL([
        'A single public storefront URL replaced 40+ WhatsApp catalogues',
        'A printed QR poster went to every existing wholesaler\u2019s counter',
        'Prices stayed gated behind retailer login \u2014 no undercutting his existing partners',
        'Orders started arriving on Procur, invoiced with GST and paid through the platform',
      ]),
      H2('The unlock: verified retailers he\u2019d never met'),
      P('The unexpected boost came from retailers browsing /store and stumbling into his catalogue \u2014 mostly Tier-2 city stores that couldn\u2019t justify a physical trip to Agra. In week 8 alone, 22 new retailer accounts placed at least one order.'),
      P('Working capital cycles compressed too. Because Procur handles invoicing and settles weekly, Rakesh\u2019s payment days-outstanding dropped from 32 to 11.'),
      Q('The old wholesalers didn\u2019t go away. But now they\u2019re not my only channel. That\u2019s the real change.', 'Rakesh Kansal'),
      P('If you run a similar unit and are wondering whether the storefront play makes sense: start by pointing your existing wholesalers to it. Once they see the catalogue is the same one they\u2019ve always had, the internal politics fades \u2014 and the new retailers do the rest.'),
    ],
  },
  {
    slug: 'craftsmanship-behind-durable-shoe',
    title: 'The craftsmanship behind a genuinely durable pair of shoes',
    excerpt: 'What separates a two-season shoe from a two-year one? We spent a week on the cutting floor to find out \u2014 and translate it for wholesale buyers.',
    category: 'trends',
    cover: 'https://images.unsplash.com/photo-1477517787936-70ba786643fd?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwxfHxmb290d2VhciUyMG1hbnVmYWN0dXJpbmd8ZW58MHx8fHwxNzg1NzQ0NzA4fDA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Ashwin Nair', role: 'Product editor', bio: 'Ashwin has covered footwear manufacturing for eight years \u2014 first as a cordwainer\u2019s apprentice in Kolkata, now as Procur\u2019s product editor.' },
    readMinutes: 8,
    publishedAt: '2026-07-10T09:00:00Z',
    body: [
      P('You can tell a durable pair of shoes from a disposable one before you\u2019ve worn either of them. Not from the price tag, not from the brand \u2014 from five small tells on the cutting floor.'),
      H2('1. The leather is graded, not just sourced'),
      P('Every good factory grades incoming leather batch-by-batch and rejects the parts of the hide that flex poorly. The bad ones just cut everything into upper panels and hope.'),
      H2('2. The insole is stitched, not just glued'),
      P('A stitched insole means a shoe that can be re-soled. A glued insole means a shoe that ends up in a landfill after a monsoon.'),
      H2('3. The heel counter is real'),
      P('Push your thumb into the back of the heel. If it deforms and stays deformed, the counter is foam. If it snaps back, it\u2019s a proper thermoplastic or leather counter \u2014 the difference between six months and six years of wear.'),
      UL([
        'Stitch density: 8-10 stitches per inch on high-stress seams',
        'Toe box shape holds under thumb pressure',
        'Outsole thickness \u2265 4mm for retail casuals, \u2265 6mm for work shoes',
      ]),
      Q('Buyers routinely under-index on the counter and over-index on cosmetic finishes. That\u2019s exactly backwards.', 'Ashwin Nair'),
      P('If you\u2019re buying wholesale, ask the manufacturer to send one un-finished shoe alongside every sample. The un-finished version tells you more about the factory than any polished sample ever will.'),
    ],
  },
  {
    slug: 'retailer-negotiation-cheat-sheet',
    title: 'The wholesale negotiation cheat-sheet every new retailer needs',
    excerpt: 'MOQs, tiered pricing, and lead-time buffers explained \u2014 with the exact scripts we\u2019ve seen close 12% better margins on Procur.',
    category: 'retailers',
    cover: 'https://images.unsplash.com/photo-1633464130613-0a9154299ac2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHw0fHx3aG9sZXNhbGUlMjBzaG9lc3xlbnwwfHx8fDE3ODU3NDQ3MDh8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Kavya Menon', role: 'Retailer coach', bio: 'Kavya has coached 400+ independent retailers through their first year of wholesale sourcing on Procur.' },
    readMinutes: 5,
    publishedAt: '2026-07-02T09:00:00Z',
    body: [
      P('New retailers usually leave 8-12% on the table in their first year, not because manufacturers are gouging them, but because they don\u2019t know which levers to pull. Here are the three that matter most.'),
      H2('Lever 1 \u2014 MOQ splits'),
      P('If a manufacturer quotes MOQ 100, that\u2019s a starting position, not a rule. Ask if the MOQ can be split across two colourways or two size runs \u2014 most factories will say yes because their cost driver is line changeover, not unit count.'),
      Q('Can we split the MOQ 60/40 across our two best-selling colours? Happy to commit to a second cycle in eight weeks.', 'Ready-to-use script #1'),
      H2('Lever 2 \u2014 Tiered pricing at the next break, not this break'),
      P('Every factory has a pricing tier at 150, 300, 500 units. Ask for the 300-unit price on a 200-unit order in exchange for locking in a repeat order at the same price \u2014 they get volume commitment, you get margin.'),
      H2('Lever 3 \u2014 Lead-time buffers'),
      UL([
        'Ask for +5 days on lead time in exchange for 2% better pricing',
        'Or ask for -3 days in exchange for paying an early-settlement fee',
        'Both are usually free money because factories value predictability more than urgency',
      ]),
      Q('The retailers who ask for lead-time flexibility get better prices. The ones who ask for lower prices get shorter lead-times. Choose one.', 'Kavya Menon'),
      P('One last thing: the best negotiators aren\u2019t the loudest. They\u2019re the ones who arrive with a spreadsheet, know the factory\u2019s cost drivers, and offer something in exchange for what they want.'),
    ],
  },
  {
    slug: 'sneaker-drop-inventory-playbook',
    title: 'The inventory playbook for a smart sneaker drop',
    excerpt: 'How top storefronts on Procur decide sizes, colours, and pack ratios before a big drop \u2014 without ending the season in dead stock.',
    category: 'trends',
    cover: 'https://images.unsplash.com/photo-1495555961986-6d4c1ecb7be3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHwzfHx3aG9sZXNhbGUlMjBzaG9lc3xlbnwwfHx8fDE3ODU3NDQ3MDh8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Ridhima Sethi', role: 'Growth stories' },
    readMinutes: 6,
    publishedAt: '2026-06-25T09:00:00Z',
    body: [
      P('Sneaker drops are where retail dreams and dead stock collide. The retailers who consistently win drops share three habits \u2014 all of which show up in their pack ratios before a single pair is manufactured.'),
      H2('Start with sell-through, not with sizes'),
      P('If your last three drops averaged 42% sell-through in week one, don\u2019t stock for 100% in week one \u2014 stock for 50% and hold reorder budget for week two. This one habit alone recovers 6-8 points of margin per season.'),
      H2('The 7-3-2 pack rule for men\u2019s sizes'),
      UL([
        '7 units of the middle sizes (8, 9, 10)',
        '3 units of the wings (7, 11)',
        '2 units of the outliers (6, 12)',
      ]),
      P('This is a starting point, not a rule. Adjust based on your regional demand curve.'),
      H2('Colour bias is a leading indicator'),
      P('The colour that sells first in a drop is almost always the colour that will need a mid-season reorder. Set a rule: if a colourway hits 60% sell-through in week two, place a repeat order that same day.'),
      Q('The best drops aren\u2019t the ones with the most inventory. They\u2019re the ones where the reorder ships before the customer finishes browsing.', 'Ridhima Sethi'),
    ],
  },
  {
    slug: 'quality-control-on-the-cutting-floor',
    title: 'Quality control on the cutting floor: five checks that never miss',
    excerpt: 'The five things every buyer should look for in a factory audit \u2014 shared by three of India\u2019s leading manufacturing consultants.',
    category: 'manufacturers',
    cover: 'https://images.unsplash.com/photo-1653868249587-284b275a1c67?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MjJ8MHwxfHNlYXJjaHwyfHxmb290d2VhciUyMG1hbnVmYWN0dXJpbmd8ZW58MHx8fHwxNzg1NzQ0NzA4fDA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Ashwin Nair', role: 'Product editor' },
    readMinutes: 9,
    publishedAt: '2026-06-18T09:00:00Z',
    body: [
      P('Most factory audits are theatre. A polite tour of the shop floor, a few obligatory questions, a chai. The real audit happens in five checks \u2014 all of which take under three minutes each.'),
      H2('Check 1 \u2014 The scrap bin'),
      P('If the scrap bin is full of small offcuts, the cutting is efficient. If it\u2019s full of large panels, someone is either mis-grading leather or over-ordering \u2014 both bad signs for your unit cost.'),
      H2('Check 2 \u2014 Stitcher posture'),
      P('Watch two stitchers for a minute each. If their heads are down and hands relaxed, the pattern is right. If they\u2019re constantly re-positioning the material, either the pattern is off or the machine is out of tune.'),
      H2('Check 3 \u2014 The QC table\u2019s reject pile'),
      P('Ask to see the current shift\u2019s rejects. A healthy factory rejects 2-4% at final QC. A factory with zero rejects isn\u2019t doing QC \u2014 it\u2019s doing hope.'),
      H2('Check 4 \u2014 The finished-goods store'),
      UL([
        'Boxes labelled and racked by SKU',
        'No dust on top boxes (means recent movement, not dead stock)',
        'A physical count sheet visible at the entrance',
      ]),
      H2('Check 5 \u2014 The worker canteen'),
      P('Sounds trivial. It isn\u2019t. Factories that treat workers well have lower attrition, which correlates directly with quality consistency. It\u2019s the single best leading indicator you have.'),
      Q('You can\u2019t tell if a factory is good in the office. You can tell in about 15 minutes on the shop floor if you know what to look at.', 'Ashwin Nair'),
    ],
  },
  {
    slug: 'featured-brands-launch',
    title: 'Introducing Featured Brands \u2014 spotlight for verified manufacturers',
    excerpt: 'Every manufacturer with a live storefront can now be pinned to the top of /store. Here\u2019s how the editorial team picks them and what it means for retailers.',
    category: 'procur',
    cover: 'https://images.unsplash.com/photo-1633464130613-0a9154299ac2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NzV8MHwxfHNlYXJjaHw0fHx3aG9sZXNhbGUlMjBzaG9lc3xlbnwwfHx8fDE3ODU3NDQ3MDh8MA&ixlib=rb-4.1.0&q=85',
    author: { name: 'Procur Team', role: 'Product' },
    readMinutes: 4,
    publishedAt: '2026-06-10T09:00:00Z',
    body: [
      P('Discovery on /store used to work in strict chronological order \u2014 newest storefronts first. That was fine when there were 40 manufacturers on Procur. With 400+ it stopped being useful. So we\u2019ve launched Featured Brands.'),
      H2('What is Featured Brands?'),
      P('A curated row of up to six manufacturer storefronts, pinned to the top of the public directory. The Procur editorial team picks them from the pool of verified sellers on a rolling four-week rotation.'),
      H2('How brands get picked'),
      UL([
        'KYC verified with clean paperwork',
        'At least 10 live products with real photography',
        'Sub-24hr response time to retailer messages',
        'A track record of on-time fulfilment on Procur orders',
      ]),
      H2('What it means for retailers'),
      P('Featured Brands is a shortcut, not a paywall. Every non-featured storefront still shows up in search and category filters exactly like before. The row simply gives retailers a curated starting point \u2014 particularly useful for first-time buyers.'),
      Q('We\u2019d rather point new retailers at 6 brands who\u2019ll answer their WhatsApp than let them get lost in 400.', 'Procur Team'),
    ],
  },
]
