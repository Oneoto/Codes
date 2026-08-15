/**
 * Offers landing page service
 * ---------------------------
 * Super-admin curated promotional landing page (/offers):
 *   • 1 hero banner + 2 small banners (each optionally deep-links to a category)
 *   • a hand-picked list of products, each with a special manual offer price
 *
 * Storage: singleton document { id: 'main' } in the `offers_page` collection.
 *
 * SECURITY: the offer price is server-authoritative. order-service consults
 * getActiveOfferPriceMap() at checkout so a tampered client can never invent
 * a price. Anonymous visitors NEVER receive price fields (consistent with the
 * /p/[slug] public page policy) — only discountPct is public.
 */
import { getDb } from '@/lib/db/mongo'
import { retailerPriceOf } from '@/lib/pricing/commission'

const DOC_ID = 'main'
const MAX_PRODUCTS = 24

// Same visibility gate used by the category + public product pages.
const PRODUCT_VISIBILITY = {
  status: { $ne: 'archived' },
  published: { $ne: false },
  outOfStock: { $ne: true },
  deletedManufacturer: { $ne: true },
}

function defaults() {
  return {
    id: DOC_ID,
    enabled: false,
    title: 'Limited-Time Wholesale Offers',
    subtitle: 'Hand-picked carton deals for Procur retailers. Special prices, short window.',
    heroBanner: { image: '', categorySlug: '' },
    smallBanners: [
      { image: '', categorySlug: '' },
      { image: '', categorySlug: '' },
    ],
    products: [], // [{ sku, offerPrice }] — offerPrice is ₹ per pair
    endsAt: null, // ISO datetime — offer auto-expires (prices stop applying) after this
    updatedAt: null,
    updatedBy: null,
  }
}

/** True when the campaign has an end date and it's in the past. */
function isExpired(cfg) {
  if (!cfg?.endsAt) return false
  const t = Date.parse(cfg.endsAt)
  return Number.isFinite(t) && t <= Date.now()
}

function normBanner(b) {
  return {
    image: String(b?.image || '').trim().slice(0, 600),
    categorySlug: String(b?.categorySlug || '').trim().slice(0, 80),
  }
}

function imgUrl(x) {
  if (!x) return null
  if (typeof x === 'string') return x
  return x.url || null
}

/** Full raw config for the admin console. */
export async function getOffersConfigAdmin() {
  const db = await getDb()
  const doc = await db.collection('offers_page').findOne({ id: DOC_ID })
  if (!doc) return defaults()
  const { _id, ...rest } = doc
  return { ...defaults(), ...rest }
}

/** Validate + persist the config. Super-admin gating happens at the route. */
export async function saveOffersConfig(input, session) {
  const db = await getDb()
  const cfg = defaults()
  cfg.enabled = !!input.enabled
  cfg.title = String(input.title || cfg.title).trim().slice(0, 120)
  cfg.subtitle = String(input.subtitle || '').trim().slice(0, 240)
  cfg.heroBanner = normBanner(input.heroBanner)
  const sb = Array.isArray(input.smallBanners) ? input.smallBanners : []
  cfg.smallBanners = [normBanner(sb[0]), normBanner(sb[1])]

  // Optional end date — must be a parseable datetime. Stored as ISO. An empty
  // value means "no expiry". (We intentionally allow past dates so the admin
  // can end a campaign immediately by backdating.)
  const rawEndsAt = String(input.endsAt || '').trim()
  if (rawEndsAt) {
    const t = Date.parse(rawEndsAt)
    if (!Number.isFinite(t)) {
      return { ok: false, error: 'End date is not a valid date/time.' }
    }
    cfg.endsAt = new Date(t).toISOString()
  } else {
    cfg.endsAt = null
  }

  const rawProducts = Array.isArray(input.products) ? input.products : []
  if (rawProducts.length > MAX_PRODUCTS) {
    return { ok: false, error: `Max ${MAX_PRODUCTS} products on the offers page.` }
  }
  const seen = new Set()
  const products = []
  for (const p of rawProducts) {
    const sku = String(p?.sku || '').trim()
    const offerPrice = Math.round(Number(p?.offerPrice))
    if (!sku) return { ok: false, error: 'Every offer product needs a SKU.' }
    if (seen.has(sku)) return { ok: false, error: `Duplicate product in list: ${sku}` }
    seen.add(sku)
    if (!Number.isFinite(offerPrice) || offerPrice <= 0) {
      return { ok: false, error: `${sku}: offer price must be a positive number (₹ per pair).` }
    }
    products.push({ sku, offerPrice })
  }

  // Every SKU must exist and be publicly sellable — otherwise the landing
  // page (and worse, checkout) would break for that card.
  if (products.length > 0) {
    const rows = await db.collection('products')
      .find({ sku: { $in: products.map((p) => p.sku) }, ...PRODUCT_VISIBILITY })
      .project({ _id: 0, sku: 1 })
      .toArray()
    const found = new Set(rows.map((r) => r.sku))
    const missing = products.filter((p) => !found.has(p.sku)).map((p) => p.sku)
    if (missing.length > 0) {
      return { ok: false, error: `These SKUs are not available for sale: ${missing.join(', ')}` }
    }
  }

  cfg.products = products
  cfg.updatedAt = new Date().toISOString()
  cfg.updatedBy = session?.userId || null

  await db.collection('offers_page').updateOne({ id: DOC_ID }, { $set: cfg }, { upsert: true })
  return { ok: true, config: cfg }
}

/**
 * Public payload for the /offers landing page.
 * When includePrices=false (anonymous visitor) the price fields are omitted
 * entirely — only discountPct survives (safe: reveals no absolute price).
 */
export async function getPublicOffersPage({ includePrices = false } = {}) {
  const cfg = await getOffersConfigAdmin()
  if (!cfg.enabled) return { enabled: false }
  // Auto-expire: after endsAt the page behaves exactly like a disabled page
  // (no products, no prices) — the frontend shows an "offer ended" state.
  if (isExpired(cfg)) return { enabled: false, expired: true }

  let items = []
  const skus = cfg.products.map((p) => p.sku)
  if (skus.length > 0) {
    const db = await getDb()
    const rows = await db.collection('products')
      .find({ sku: { $in: skus }, ...PRODUCT_VISIBILITY })
      .project({ _id: 0, sku: 1, name: 1, slug: 1, images: 1, category: 1, pairsPerCarton: 1, mrp: 1, gender: 1 })
      .toArray()
    const bySku = new Map(rows.map((r) => [r.sku, r]))
    items = cfg.products.map(({ sku, offerPrice }) => {
      const prod = bySku.get(sku)
      if (!prod) return null
      const original = retailerPriceOf(prod.mrp)
      const discountPct = original > offerPrice ? Math.round(((original - offerPrice) / original) * 100) : 0
      const base = {
        sku,
        name: prod.name,
        slug: prod.slug || null,
        image: Array.isArray(prod.images) ? imgUrl(prod.images[0]) : null,
        category: prod.category || null,
        gender: prod.gender || null,
        pairsPerCarton: Number(prod.pairsPerCarton) || null,
        discountPct,
      }
      if (includePrices) {
        base.offerPrice = offerPrice
        base.originalPrice = original
      }
      return base
    }).filter(Boolean)
  }

  return {
    enabled: true,
    title: cfg.title,
    subtitle: cfg.subtitle,
    endsAt: cfg.endsAt || null,
    heroBanner: cfg.heroBanner,
    smallBanners: cfg.smallBanners,
    products: items,
  }
}

/**
 * sku → offerPrice map for the order service. Empty map when the page is
 * disabled OR the campaign has expired, so stale checkout tabs can't buy at
 * offer prices after the campaign ends.
 */
export async function getActiveOfferPriceMap() {
  const cfg = await getOffersConfigAdmin()
  const map = new Map()
  if (!cfg.enabled || isExpired(cfg)) return map
  for (const p of cfg.products) map.set(p.sku, Number(p.offerPrice))
  return map
}
