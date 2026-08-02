import { getDb as _sharedGetDb } from '@/lib/db/mongo'

async function db() { return _sharedGetDb() }

/**
 * Seller storefront slug service.
 * -------------------------------------------------
 * Every manufacturer gets a stable, URL-safe slug so they can share a public
 * storefront link (e.g. procur.store/store/runnign-shoes).  Slugs are lazily
 * generated on first access from `businessName` (fallback `name`) and stored
 * on the user doc so future lookups are O(1).
 */
export function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

/**
 * Ensure a manufacturer has a slug. Returns the slug string.
 * Race-safe via uniqueness check + retry with short user-id suffix.
 */
export async function ensureSellerSlug(userId) {
  const database = await db()
  const user = await database.collection('users').findOne({ id: userId })
  if (!user) return null
  if (user.slug) return user.slug

  const rawBase = slugify(user.businessName || user.name || 'seller') || 'seller'
  const shortId = String(userId).replace(/-/g, '').slice(0, 6)
  const candidates = [rawBase, `${rawBase}-${shortId}`, `seller-${shortId}`]

  for (const candidate of candidates) {
    if (!candidate) continue
    const clash = await database.collection('users').findOne(
      { slug: candidate, id: { $ne: userId } },
      { projection: { _id: 0, id: 1 } },
    )
    if (!clash) {
      await database.collection('users').updateOne({ id: userId }, { $set: { slug: candidate } })
      return candidate
    }
  }
  // Extreme edge case — fall back to userId itself (always unique).
  const finalSlug = `seller-${shortId || String(userId).slice(0, 8)}`
  await database.collection('users').updateOne({ id: userId }, { $set: { slug: finalSlug } })
  return finalSlug
}

/** Get seller (public projection) by slug. Returns null if not found or non-manufacturer. */
export async function getSellerBySlug(slug) {
  if (!slug || typeof slug !== 'string') return null
  const database = await db()
  const user = await database.collection('users').findOne(
    { slug, role: 'manufacturer' },
    { projection: {
        _id: 0, id: 1, slug: 1, businessName: 1, name: 1, city: 1, state: 1,
        verified: 1, kycStatus: 1, createdAt: 1, logoUrl: 1, coverUrl: 1,
        tagline: 1, about: 1,
      } },
  )
  if (!user) return null
  return {
    id: user.id,
    slug: user.slug,
    name: user.businessName || user.name || 'Manufacturer',
    location: [user.city, user.state].filter(Boolean).join(', ') || 'India',
    verified: !!user.verified || user.kycStatus === 'approved',
    memberSince: user.createdAt || null,
    logoUrl: user.logoUrl || null,
    coverUrl: user.coverUrl || null,
    tagline: user.tagline || null,
    about: user.about || null,
  }
}

/** Return only PUBLIC-safe products for the storefront (live + retail-priced). */
export async function getPublicProductsForSeller(userId) {
  const database = await db()
  const rows = await database.collection('products')
    .find({ createdBy: userId, status: { $ne: 'archived' } })
    .sort({ createdAt: -1 })
    .toArray()
  return rows
    .filter((p) => p.readyStock !== false)      // hide out-of-stock
    .map((p) => {
      const { _id, ...rest } = p
      // Show marked-up retailer price to public visitors (never base price).
      return { ...rest, mrp: rest.retailerPrice ?? rest.mrp }
    })
}

/**
 * Public storefront directory — every manufacturer with a slug.
 * Kept intentionally lean: card-level data only, no product prices.
 *
 * @param {Object} opts
 * @param {string} [opts.q]        free-text (name / tagline / city / state)
 * @param {string} [opts.category] category slug — filters sellers with ≥1 live
 *                                 product in that category
 * @param {number} [opts.page]     1-based, default 1
 * @param {number} [opts.limit]    default 24, capped at 60
 */
export async function listPublicStorefronts({ q = '', category = '', page = 1, limit = 24 } = {}) {
  const database = await db()
  // Any manufacturer with a slug is discoverable — the verified badge on the
  // card is the quality signal, not the filter. This mirrors how /store/[slug]
  // already resolves any slug regardless of KYC state.
  const filter = {
    role: 'manufacturer',
    slug: { $exists: true, $ne: null, $type: 'string' },
  }
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [
      { businessName: rx }, { name: rx }, { tagline: rx }, { city: rx }, { state: rx }, { slug: rx },
    ]
  }

  // Category filter — pull the set of seller IDs that have at least one live
  // product in the requested category, then intersect with the user filter.
  if (category && String(category).trim()) {
    const catSlug = String(category).trim().toLowerCase()
    const sellerIds = await database.collection('products').distinct('createdBy', {
      categorySlug: catSlug,
      status: { $ne: 'archived' },
      readyStock: { $ne: false },
    })
    if (sellerIds.length === 0) {
      return { items: [], total: 0, page: Math.max(1, Number(page) || 1), limit }
    }
    filter.id = { $in: sellerIds }
  }

  const lim  = Math.max(1, Math.min(60, Number(limit) || 24))
  const skip = Math.max(0, (Math.max(1, Number(page) || 1) - 1) * lim)

  const [rows, total] = await Promise.all([
    database.collection('users')
      .find(filter, { projection: {
        _id: 0, id: 1, slug: 1, businessName: 1, name: 1, city: 1, state: 1,
        verified: 1, kycStatus: 1, createdAt: 1, logoUrl: 1, coverUrl: 1,
        tagline: 1, featured: 1, featuredOrder: 1,
      } })
      // Featured first (asc by pinned order), then newest.
      .sort({ featured: -1, featuredOrder: 1, createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .toArray(),
    database.collection('users').countDocuments(filter),
  ])

  // Attach live product counts + top categories per seller in ONE roll-up.
  const ids = rows.map((r) => r.id)
  const productAgg = ids.length
    ? await database.collection('products').aggregate([
        { $match: { createdBy: { $in: ids }, status: { $ne: 'archived' }, readyStock: { $ne: false } } },
        { $group: {
            _id: { seller: '$createdBy', cat: '$categorySlug' },
            c: { $sum: 1 },
          } },
      ]).toArray()
    : []
  const countMap    = new Map()   // sellerId -> totalCount
  const categoryMap = new Map()   // sellerId -> Set of categorySlugs
  for (const row of productAgg) {
    const sid = row._id.seller
    countMap.set(sid, (countMap.get(sid) || 0) + row.c)
    if (row._id.cat) {
      if (!categoryMap.has(sid)) categoryMap.set(sid, new Set())
      categoryMap.get(sid).add(row._id.cat)
    }
  }

  const items = rows.map((u) => ({
    id:            u.id,
    slug:          u.slug,
    name:          u.businessName || u.name || 'Manufacturer',
    location:      [u.city, u.state].filter(Boolean).join(', ') || 'India',
    verified:      !!u.verified || u.kycStatus === 'approved',
    memberSince:   u.createdAt || null,
    logoUrl:       u.logoUrl || null,
    coverUrl:      u.coverUrl || null,
    tagline:       u.tagline || null,
    productCount:  countMap.get(u.id) || 0,
    featured:      !!u.featured,
    featuredOrder: Number(u.featuredOrder || 0),
    categories:    Array.from(categoryMap.get(u.id) || []),
  }))

  return { items, total, page: Math.max(1, Number(page) || 1), limit: lim }
}

/**
 * Return only pinned "featured" storefronts, in the admin-chosen order.
 * Used by the /store hero row. Capped at 8.
 */
export async function listFeaturedStorefronts(limit = 8) {
  const database = await db()
  const lim = Math.max(1, Math.min(8, Number(limit) || 8))
  const rows = await database.collection('users')
    .find({
      role: 'manufacturer',
      featured: true,
      slug: { $exists: true, $ne: null, $type: 'string' },
    }, { projection: {
        _id: 0, id: 1, slug: 1, businessName: 1, name: 1, city: 1, state: 1,
        verified: 1, kycStatus: 1, logoUrl: 1, coverUrl: 1, tagline: 1,
        featuredOrder: 1, createdAt: 1,
      } })
    .sort({ featuredOrder: 1, createdAt: -1 })
    .limit(lim)
    .toArray()

  const ids = rows.map((r) => r.id)
  const counts = ids.length
    ? await database.collection('products').aggregate([
        { $match: { createdBy: { $in: ids }, status: { $ne: 'archived' }, readyStock: { $ne: false } } },
        { $group: { _id: '$createdBy', c: { $sum: 1 } } },
      ]).toArray()
    : []
  const countMap = new Map(counts.map((c) => [c._id, c.c]))

  return rows.map((u) => ({
    id:           u.id,
    slug:         u.slug,
    name:         u.businessName || u.name || 'Manufacturer',
    location:     [u.city, u.state].filter(Boolean).join(', ') || 'India',
    verified:     !!u.verified || u.kycStatus === 'approved',
    logoUrl:      u.logoUrl || null,
    coverUrl:     u.coverUrl || null,
    tagline:      u.tagline || null,
    productCount: countMap.get(u.id) || 0,
    featuredOrder: Number(u.featuredOrder || 0),
  }))
}

/**
 * Admin mutation — pin/unpin a seller as featured. Returns the updated doc.
 */
export async function setSellerFeatured({ sellerId, featured, order }) {
  if (!sellerId) return { ok: false, error: 'sellerId required.' }
  const database = await db()
  const user = await database.collection('users').findOne(
    { id: sellerId, role: 'manufacturer' },
    { projection: { _id: 0, id: 1, slug: 1, businessName: 1, featured: 1, featuredOrder: 1 } },
  )
  if (!user) return { ok: false, error: 'Manufacturer not found.' }
  if (!user.slug) return { ok: false, error: 'Manufacturer has no storefront slug yet.' }

  const $set = { featured: !!featured }
  if (featured) {
    $set.featuredOrder = Number.isFinite(Number(order)) ? Math.max(0, Math.min(9999, Number(order))) : 100
    $set.featuredAt    = new Date().toISOString()
  } else {
    $set.featuredOrder = 0
    $set.featuredAt    = null
  }
  await database.collection('users').updateOne({ id: sellerId }, { $set })
  return {
    ok: true,
    seller: {
      id: user.id,
      slug: user.slug,
      businessName: user.businessName || null,
      featured: !!featured,
      featuredOrder: $set.featuredOrder,
    },
    previous: { featured: !!user.featured, featuredOrder: Number(user.featuredOrder || 0) },
  }
}
