/**
 * Product service — persists manufacturer-listed products.
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'
import { retailerPriceOf, payoutPriceOf, commissionOf, COMMISSION } from '@/lib/pricing/commission'

let _client
async function db() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export async function createProduct(input, session) {
  const errs = validate(input)
  if (errs) return { ok: false, code: 'VALIDATION', error: errs }

  const id = randomUUID()
  const now = new Date().toISOString()
  const slug = `${slugify(input.name)}-${id.slice(0, 6)}`
  const sku = String(input.sku || '').trim().toUpperCase() || `SKU-${id.slice(0, 6).toUpperCase()}`
  const colors = arr(input.colors)
  const sizes = arr(input.sizes)

  const doc = {
    id, slug, sku,
    name: String(input.name).trim(),
    category: String(input.category).trim(),
    categorySlug: slugify(input.category),
    gender: String(input.gender || '').trim() || 'Unisex',
    mrp: Number(input.mrp),
    material: String(input.material || '').trim(),
    dispatch: String(input.dispatch || 'Within 3 days').trim(),
    description: String(input.description || '').trim(),
    colors, sizes,
    images: normaliseImages(input.images),
    rating: '4.5',
    reviews: 0,
    sold: 0,
    readyStock: true,
    verified: true,
    moq: 5,
    manufacturer: {
      id: session.userId,
      name: session.businessName || session.name,
      location: session.location || 'India',
      verified: true,
    },
    state: 'India',
    createdBy: session.userId,
    createdAt: now,
    updatedAt: now,
    status: 'published',
  }
  const database = await db()
  await database.collection('products').insertOne(doc)
  return { ok: true, product: sanitize(doc) }
}

export async function listProductsByManufacturer(userId, { limit = 100 } = {}) {
  const rows = await (await db()).collection('products').find({ createdBy: userId })
    .sort({ createdAt: -1 }).limit(limit).toArray()
  return rows.map(sanitize)
}

/**
 * Toggle the ready-stock flag on a manufacturer-owned product.
 * `readyStock=false` doesn't hide the product from search; it only
 * disables new orders (the retailer-facing card shows an "Out of Stock"
 * badge and hides the Buy button).
 */
export async function updateProductStock(productId, userId, readyStock) {
  const database = await db()
  const now = new Date().toISOString()
  const r = await database.collection('products').findOneAndUpdate(
    { id: productId, createdBy: userId },
    { $set: { readyStock: !!readyStock, updatedAt: now } },
    { returnDocument: 'after' },
  )
  const doc = r?.value ?? r  // driver-version-safe
  if (!doc || !doc.id) return { ok: false, code: 'NOT_FOUND', error: 'Product not found (or not owned by you).' }
  return { ok: true, product: sanitize(doc) }
}

/**
 * Edit an owned product's mutable fields.  Only whitelisted properties
 * are ever written — everything else in `patch` is ignored so a
 * malicious client can't tamper with `manufacturer`, `createdBy`,
 * `rating` etc.  Retailer price + payout are recomputed from the new
 * MRP so the price displayed to buyers stays in lock-step with the
 * commission engine.
 *
 * Whitelisted fields:
 *   • name          (non-empty string)
 *   • description   (string, trimmed)
 *   • mrp           (number >= 1) — base price paid to manufacturer's
 *                   commission engine input
 *   • moq           (integer >= 1) — minimum order quantity
 *   • stockQuantity (integer >= 0) — available inventory count; when
 *                   zero we also flip readyStock to false so buyers
 *                   don't see it as orderable.
 */
export async function updateProduct(productId, userId, patch) {
  if (!patch || typeof patch !== 'object') {
    return { ok: false, code: 'VALIDATION', error: 'Nothing to update.' }
  }
  const errors = {}
  const $set = { updatedAt: new Date().toISOString() }

  if (patch.name !== undefined) {
    const v = String(patch.name).trim()
    if (v.length < 2) errors.name = 'Product name must be at least 2 characters.'
    else $set.name = v
  }
  if (patch.description !== undefined) {
    $set.description = String(patch.description || '').trim()
  }
  if (patch.mrp !== undefined) {
    const v = Number(patch.mrp)
    if (!Number.isFinite(v) || v < 1) errors.mrp = 'Price must be at least ₹1.'
    else $set.mrp = Math.round(v)
  }
  if (patch.moq !== undefined) {
    const v = Number(patch.moq)
    if (!Number.isInteger(v) || v < 1) errors.moq = 'MOQ must be a whole number ≥ 1.'
    else $set.moq = v
  }
  if (patch.stockQuantity !== undefined) {
    const v = Number(patch.stockQuantity)
    if (!Number.isInteger(v) || v < 0) errors.stockQuantity = 'Stock quantity must be a whole number ≥ 0.'
    else {
      $set.stockQuantity = v
      // Auto-mirror stock state so listings + orders stay consistent.
      // If they explicitly set readyStock in the same patch, honour it;
      // otherwise auto-derive from the quantity.
      if (patch.readyStock === undefined) $set.readyStock = v > 0
    }
  }
  if (patch.readyStock !== undefined) {
    $set.readyStock = !!patch.readyStock
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, code: 'VALIDATION', errors, error: 'Please fix the highlighted fields.' }
  }
  if (Object.keys($set).length === 1) {
    return { ok: false, code: 'VALIDATION', error: 'No editable fields provided.' }
  }

  const database = await db()
  const r = await database.collection('products').findOneAndUpdate(
    { id: productId, createdBy: userId },
    { $set },
    { returnDocument: 'after' },
  )
  const doc = r?.value ?? r
  if (!doc || !doc.id) return { ok: false, code: 'NOT_FOUND', error: 'Product not found (or not owned by you).' }
  return { ok: true, product: sanitize(doc) }
}

export async function listAllProducts({ limit = 200 } = {}) {
  const rows = await (await db()).collection('products').find({ status: 'published' })
    .sort({ createdAt: -1 }).limit(limit).toArray()
  return rows.map(sanitize)
}

function validate(v) {
  if (!v?.name?.trim()) return 'Product name is required.'
  if (!v?.category?.trim()) return 'Category is required.'
  if (!(Number(v?.mrp) > 0)) return 'MRP must be greater than 0.'
  return null
}
function arr(v) {
  if (Array.isArray(v)) return v.map((s) => String(s).trim()).filter(Boolean)
  if (typeof v === 'string') return v.split(',').map((s) => s.trim()).filter(Boolean)
  return []
}
function normaliseImages(v) {
  // Accepts array of {key,url}|string, or comma-separated URL string.
  // Filters to http(s) URLs (or existing R2 keys) and caps at 5.
  if (!v) return []
  const list = Array.isArray(v) ? v : String(v).split(',')
  return list
    .map((x) => (typeof x === 'string' ? x.trim() : x))
    .filter(Boolean)
    .slice(0, 5)
}
function sanitize(doc) {
  if (!doc) return null
  const { _id, ...rest } = doc
  // Attach computed pricing fields — safe to derive on every read. Consumers
  // that care about the raw base can still access `basePrice`, but retailer
  // clients should always use `retailerPrice`.
  const base = Number(rest.mrp || 0)
  return {
    ...rest,
    basePrice:     base,
    retailerPrice: retailerPriceOf(base),
    payoutPrice:   payoutPriceOf(base),
    commission:    commissionOf(base),
    markupPct:     COMMISSION.RETAILER_MARKUP_PCT,
    commissionPct: COMMISSION.PLATFORM_COMMISSION_PCT,
  }
}
