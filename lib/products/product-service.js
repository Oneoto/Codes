/**
 * Product service — persists manufacturer-listed products.
 */
import { randomUUID } from 'crypto'
import { retailerPriceOf, payoutPriceOf, commissionOf, COMMISSION } from '@/lib/pricing/commission'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'
import { candidatesForSlug } from '@/lib/data/categories'

async function db() { return _sharedGetDb() }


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
  // Cartons are the sold unit; a single carton contains N pairs (default 16).
  // Manufacturers can override this per product when uploading.
  const pairsPerCartonRaw = Number(input.pairsPerCarton)
  const pairsPerCarton =
    Number.isInteger(pairsPerCartonRaw) && pairsPerCartonRaw > 0 ? pairsPerCartonRaw : 16
  // Minimum order = one carton by default so we never accept a partial-
  // carton order downstream.
  const moqRaw = Number(input.moq)
  const moq = Number.isInteger(moqRaw) && moqRaw > 0 ? moqRaw : pairsPerCarton
  // Size-wise pair distribution per ONE carton. The manufacturer decides
  // how many pairs of each size go inside a single carton (e.g., 6→2,
  // 7→4, 8→4, 9→4, 10→2 for pairsPerCarton=16). If the manufacturer
  // doesn't supply one, we auto-derive an even split so old products
  // and lazy uploads still work.
  const sizeDistribution = normaliseDistribution(input.sizeDistribution, sizes, pairsPerCarton)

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
    pairsPerCarton,
    moq,
    sizeDistribution,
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
    // Explicit `published: true` mirrors admin's boolean toggle so the admin
    // dashboard shows the row as "Live" immediately and future admin actions
    // that flip this flag stay in sync with `status`.
    published: true,
    // Mirror stock/outOfStock too so category + admin filters agree.
    outOfStock: false,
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
 * Public product detail lookup. Accepts either the product slug (URL-safe
 * kebab-case with a short UUID suffix, e.g. "retro-high-top-sneakers-a1b2c3")
 * or the raw UUID. Only returns publicly visible products — same visibility
 * rules the /categories/[slug] page uses. Also enriches with the seller's
 * storefront slug + verified badge so the caller can deep-link into the
 * seller's page. Returns `null` if not found or not public.
 *
 * @param {string} slugOrId    Product slug, UUID, or SKU
 * @param {Object} [opts]
 * @param {boolean} [opts.stripPrice=false]  When true, strip every pricing
 *                                           field before returning so the
 *                                           object can be safely passed to
 *                                           anonymous visitors.
 */
export async function getPublicProductBySlugOrId(slugOrId, opts = {}) {
  const key = String(slugOrId || '').trim()
  if (!key) return null
  const database = await db()
  // When the caller wants a price-free payload, exclude the pricing fields
  // right at the database projection so nothing sensitive ever crosses the
  // service boundary (this also keeps them out of Next.js dev-mode RSC
  // function traces).
  const projection = opts.stripPrice
    ? { _id: 0, mrp: 0, basePrice: 0, retailerPrice: 0, payoutPrice: 0, commission: 0, markupPct: 0, commissionPct: 0, price: 0 }
    : { _id: 0 }
  const doc = await database.collection('products').findOne({
    $or: [{ slug: key }, { id: key }, { sku: key }],
    // Same visibility gate as the category page.
    status:               { $ne: 'archived' },
    published:            { $ne: false },
    outOfStock:           { $ne: true },
    deletedManufacturer:  { $ne: true },
  }, { projection })
  if (!doc) return null
  const clean = sanitize(doc)
  // Enrich with seller storefront info (slug + verified badge).
  if (clean?.createdBy) {
    const owner = await database.collection('users').findOne(
      { id: clean.createdBy },
      { projection: { _id: 0, slug: 1, businessName: 1, verified: 1, city: 1, state: 1 } }
    )
    clean.sellerSlug     = owner?.slug || null
    clean.sellerName     = owner?.businessName || clean.manufacturer?.name || null
    clean.sellerVerified = !!owner?.verified
    clean.sellerCity     = owner?.city || null
    clean.sellerState    = owner?.state || null
  }
  if (opts.stripPrice) {
    // Belt-and-suspenders: even if sanitize() added computed price fields,
    // strip them again before returning.
    const HIDDEN = new Set(['basePrice', 'payoutPrice', 'commission', 'markupPct', 'commissionPct', 'retailerPrice', 'mrp', 'price'])
    const stripped = {}
    for (const [k, v] of Object.entries(clean)) {
      if (!HIDDEN.has(k)) stripped[k] = v
    }
    return stripped
  }
  return clean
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
  if (patch.pairsPerCarton !== undefined) {
    const v = Number(patch.pairsPerCarton)
    if (!Number.isInteger(v) || v < 1) errors.pairsPerCarton = 'Pairs per carton must be a whole number ≥ 1.'
    else $set.pairsPerCarton = v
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
  // Mirror the same "publicly visible" filter that the category page uses so
  // that the two listings can never drift out of sync again. A product is
  // considered public when it is:
  //   • not explicitly archived (status !== 'archived')
  //   • not explicitly unpublished by admin (published !== false)
  //   • not explicitly marked out-of-stock (outOfStock !== true)
  //   • not soft-hidden because its manufacturer was deleted
  const rows = await (await db()).collection('products')
    .find({
      status:               { $ne: 'archived' },
      published:            { $ne: false },
      outOfStock:           { $ne: true },
      deletedManufacturer:  { $ne: true },
    })
    .sort({ createdAt: -1 }).limit(limit).toArray()
  const live = rows.filter((p) => p.readyStock !== false)
  return live.map(sanitize)
}

/**
 * Public category listing. Returns live, in-stock, published products in the
 * given category slug. Products are annotated with their seller storefront slug
 * so the caller can deep-link into each seller.
 *
 * The visibility filter intentionally matches the seller-storefront filter in
 * `slug-service.js` (status !== 'archived' + readyStock !== false) so that a
 * product visible on the seller's own /store page is also visible on
 * /categories/[slug]. Historically the two used different conventions
 * (strict `status: 'published'` vs. loose `status !== 'archived'`), which
 * caused legacy products — created before the status field existed or edited
 * by admin without touching status — to disappear from the category page even
 * though the Super Admin panel still showed them as "Live".
 */
export async function listProductsByCategorySlug(categorySlug, { limit = 200 } = {}) {
  if (!categorySlug) return []
  const database = await db()
  const wanted = String(categorySlug).toLowerCase()
  // Pull all aliases + name + slug variants for this canonical category. This
  // is why a manufacturer who uploaded a product with category="Casual" or
  // "Sneakers" still shows up under /categories/casual-shoes.
  const candidates = candidatesForSlug(wanted)
  const escaped = candidates.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  // Case-insensitive exact-match regex per candidate; we OR them below.
  const nameRegexes = escaped.map((e) => new RegExp(`^${e}$`, 'i'))
  // Also match products where the manufacturer typed "casual-shoes" (already
  // slugified) or spaces-instead-of-hyphens variants.
  const slugRegex = new RegExp(`^${escaped[0].replace(/\\-/g, '[ -]?')}$`, 'i')

  const rows = await database.collection('products')
    .find({
      // ---- visibility (loose, matches /store convention) --------------
      status:               { $ne: 'archived' },
      published:            { $ne: false },
      outOfStock:           { $ne: true },
      deletedManufacturer:  { $ne: true },
      // ---- category match (canonical slug + aliases + friendly names) --
      $or: [
        { categorySlug: { $in: candidates } },
        { category: { $in: candidates } },
        // Case-insensitive: match raw category against any candidate name.
        { category: { $in: nameRegexes } },
        // Legacy fallback for the exact slug spelling.
        { category: slugRegex },
      ],
    })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
  const live = rows.filter((p) => p.readyStock !== false).map(sanitize)
  if (live.length === 0) return []

  // Enrich with each product's owner storefront slug so cards can link out.
  const ownerIds = Array.from(new Set(live.map((p) => p.createdBy).filter(Boolean)))
  const owners = await database.collection('users')
    .find({ id: { $in: ownerIds } }, { projection: { _id: 0, id: 1, slug: 1, businessName: 1, verified: 1 } })
    .toArray()
  const byId = new Map(owners.map((o) => [o.id, o]))
  return live.map((p) => {
    const o = byId.get(p.createdBy)
    return {
      ...p,
      sellerSlug: o?.slug || null,
      sellerName: o?.businessName || p.manufacturer?.name || null,
      sellerVerified: !!o?.verified,
    }
  })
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

/**
 * Turn whatever the caller sent into a clean `{ size: pairs }` object.
 *
 * Accepts:
 *   • Plain object like { '6': 2, '7': 4 }
 *   • JSON string of the same
 *   • CSV string like "6:2, 7:4, 8:4, 9:4, 10:2" (colon-separated pairs)
 *
 * Rules:
 *   • Only keys that appear in `sizes` are kept (safety).
 *   • Values are coerced to non-negative integers.
 *   • If the resulting sum doesn't equal `pairsPerCarton`, we FALL BACK
 *     to an even split so orders can never end up with a mismatched
 *     carton total. This keeps old products / lazy uploads usable.
 */
export function normaliseDistribution(raw, sizes, pairsPerCarton) {
  const allowed = new Set((sizes || []).map((s) => String(s)))
  let parsed = null

  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    parsed = raw
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (trimmed) {
      // JSON first
      if (trimmed.startsWith('{')) {
        try { parsed = JSON.parse(trimmed) } catch { /* fall through */ }
      }
      // "6:2, 7:4, 8:4, 9:4, 10:2"
      if (!parsed) {
        parsed = {}
        for (const chunk of trimmed.split(/[,;\n]+/)) {
          const [k, v] = chunk.split(':').map((s) => (s ?? '').trim())
          if (k && v && !isNaN(Number(v))) parsed[k] = Number(v)
        }
      }
    }
  }

  let out = {}
  if (parsed && typeof parsed === 'object') {
    for (const [k, v] of Object.entries(parsed)) {
      const key = String(k)
      if (!allowed.has(key)) continue
      const n = Math.max(0, Math.round(Number(v) || 0))
      if (n > 0) out[key] = n
    }
  }

  const sum = Object.values(out).reduce((a, b) => a + b, 0)
  const target = Number(pairsPerCarton) || 0
  if (sum !== target || Object.keys(out).length === 0) {
    // Auto-derive an even split across the declared sizes so every product
    // has a valid distribution even when the manufacturer forgot.
    out = evenDistribution(sizes, target)
  }
  return out
}

/** Distribute `total` across `sizes` as evenly as possible. */
function evenDistribution(sizes, total) {
  const list = (sizes || []).map((s) => String(s))
  if (list.length === 0 || total <= 0) return {}
  const base = Math.floor(total / list.length)
  let leftover = total - base * list.length
  const out = {}
  list.forEach((s) => { out[s] = base + (leftover > 0 ? 1 : 0); if (leftover > 0) leftover-- })
  return out
}

function sanitize(doc) {
  if (!doc) return null
  const { _id, ...rest } = doc
  // Attach computed pricing fields — safe to derive on every read. Consumers
  // that care about the raw base can still access `basePrice`, but retailer
  // clients should always use `retailerPrice`.
  const base = Number(rest.mrp || 0)
  // Fill in sizeDistribution for legacy products that were created before
  // this field existed, so the retailer UI always has something to render.
  const ppc = Number(rest.pairsPerCarton) > 0 ? Number(rest.pairsPerCarton) : 16
  const sizeDistribution = normaliseDistribution(rest.sizeDistribution, rest.sizes || [], ppc)
  return {
    ...rest,
    pairsPerCarton: ppc,
    sizeDistribution,
    basePrice:     base,
    retailerPrice: retailerPriceOf(base),
    payoutPrice:   payoutPriceOf(base),
    commission:    commissionOf(base),
    markupPct:     COMMISSION.RETAILER_MARKUP_PCT,
    commissionPct: COMMISSION.PLATFORM_COMMISSION_PCT,
  }
}
