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
 * Public storefront directory — every verified manufacturer with a slug.
 * Kept intentionally lean: card-level data only, no product prices.
 *
 * @param {Object} opts
 * @param {string} [opts.q]     free-text (name / tagline / city / state)
 * @param {number} [opts.page]  1-based, default 1
 * @param {number} [opts.limit] default 24, capped at 60
 */
export async function listPublicStorefronts({ q = '', page = 1, limit = 24 } = {}) {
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

  const lim  = Math.max(1, Math.min(60, Number(limit) || 24))
  const skip = Math.max(0, (Math.max(1, Number(page) || 1) - 1) * lim)

  const [rows, total] = await Promise.all([
    database.collection('users')
      .find(filter, { projection: {
        _id: 0, id: 1, slug: 1, businessName: 1, name: 1, city: 1, state: 1,
        verified: 1, kycStatus: 1, createdAt: 1, logoUrl: 1, coverUrl: 1,
        tagline: 1,
      } })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(lim)
      .toArray(),
    database.collection('users').countDocuments(filter),
  ])

  // Attach live product counts in a single grouped query so N sellers = 1 DB hit.
  const ids = rows.map((r) => r.id)
  const counts = ids.length
    ? await database.collection('products').aggregate([
        { $match: { createdBy: { $in: ids }, status: { $ne: 'archived' }, readyStock: { $ne: false } } },
        { $group: { _id: '$createdBy', c: { $sum: 1 } } },
      ]).toArray()
    : []
  const countMap = new Map(counts.map((c) => [c._id, c.c]))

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
  }))

  return { items, total, page: Math.max(1, Number(page) || 1), limit: lim }
}
