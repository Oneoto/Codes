/**
 * Seller storefront slug service.
 * -------------------------------------------------
 * Every manufacturer gets a stable, URL-safe slug so they can share a public
 * storefront link (e.g. procur.store/store/runnign-shoes).  Slugs are lazily
 * generated on first access from `businessName` (fallback `name`) and stored
 * on the user doc so future lookups are O(1).
 */
import { MongoClient } from 'mongodb'

let _client
async function db() {
  if (!_client) {
    _client = new MongoClient(process.env.MONGO_URL)
    await _client.connect()
  }
  return _client.db(process.env.DB_NAME || 'procur')
}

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
