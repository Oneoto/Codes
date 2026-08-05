/**
 * Seller Orders Service
 * ---------------------
 * Splits a parent retailer order into per-manufacturer sub-orders and manages
 * their independent lifecycle (accept / reject / ready_for_dispatch / dispatched
 * / delivered). Each manufacturer only sees their own portion.
 *
 * Collections:
 *   - seller_orders          (one doc per manufacturer per parent order)
 *   - seller_order_counter   (monotonic day-bucket sequence for SORD-YYMMDD-####)
 */
import { randomUUID } from 'crypto'
import { priceSnapshot, retailerPriceOf, payoutPriceOf, commissionOf, COMMISSION } from '@/lib/pricing/commission'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'

async function getDb() { return _sharedGetDb() }


/* ---------------- Public code helpers (deterministic, no schema change) ------ */

/** Convert an internal UUID to a friendly display code, e.g. RET-A1B2C3 / MFR-A1B2C3. */
export function friendlyCode(prefix, uuid) {
  const hex = String(uuid || '').replace(/-/g, '').toUpperCase()
  return `${prefix}-${hex.slice(0, 6)}`
}
export const retailerCodeFromId = (id) => friendlyCode('RET', id)
export const manufacturerCodeFromId = (id) => friendlyCode('MFR', id)

/* ---------------- Status machine ------------------------------------------- */

export const STATUS = {
  placed:              { label: 'Placed',              next: ['accepted', 'rejected'] },
  accepted:            { label: 'Accepted',            next: ['ready_for_dispatch', 'rejected'] },
  ready_for_dispatch:  { label: 'Ready for Dispatch',  next: ['dispatched'] },
  dispatched:          { label: 'Dispatched',          next: ['delivered'] },
  delivered:           { label: 'Delivered',           next: [] },
  rejected:            { label: 'Rejected',            next: [] },
}

function isAllowedTransition(from, to) {
  return STATUS[from]?.next?.includes(to) === true
}

/* ---------------- Number generator ----------------------------------------- */

async function nextSellerOrderNumber(db) {
  const now = new Date()
  const y = String(now.getUTCFullYear()).slice(-2)
  const m = String(now.getUTCMonth() + 1).padStart(2, '0')
  const d = String(now.getUTCDate()).padStart(2, '0')
  const bucket = `${y}${m}${d}`
  const r = await db.collection('seller_order_counter').findOneAndUpdate(
    { _id: bucket },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  )
  const seq = (r?.value?.seq ?? r?.seq ?? 1)
  return `SORD-${bucket}-${String(seq).padStart(4, '0')}`
}

/* ---------------- Item enrichment ------------------------------------------ */

/**
 * Given raw cart items (from the retailer), look up each SKU in the `products`
 * collection and attach the AUTHORITATIVE price snapshot server-side.
 *
 * SEC-101 hardening (2026-06):
 *   - We NEVER trust the client-supplied `mrp`. Even if the browser sends
 *     `mrp: 1` for a ₹1,200 shoe, the enriched item's `retailerPrice` /
 *     `basePrice` come exclusively from the DB.
 *   - If a SKU is missing from `products`, the item is marked `unknownSku:true`
 *     and its prices are zero. The caller (order-service) rejects the order
 *     if any item is unknown, so counterfeit-SKU orders never make it into
 *     the DB.
 *
 * Return shape: { items:[{...enriched}], unknownSkus:[sku,...] }
 */
export async function enrichItemsWithManufacturer(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return { items: [], unknownSkus: [] }
  }
  // Cart lines historically carry the product's UUID `id` in the `sku`
  // field, but real DB products also have a distinct `sku` string
  // (e.g. "DEMO1010"). To stay compatible with:
  //   • products that only have `id`
  //   • products that only have `sku`
  //   • products where both are set
  // we look the row up by EITHER field, preserving case-insensitivity for
  // proper SKU codes while allowing UUIDs to match as-is.
  const rawKeys = [...new Set(items.map((it) => String(it.sku || '').trim()).filter(Boolean))]
  if (rawKeys.length === 0) return { items, unknownSkus: [] }
  const upperKeys = rawKeys.map((k) => k.toUpperCase())
  const db = await getDb()
  const products = await db.collection('products').find({
    $or: [
      { sku: { $in: upperKeys } },
      { sku: { $in: rawKeys } },
      { id:  { $in: rawKeys } },
    ],
  }).project({ _id: 0, id: 1, sku: 1, mrp: 1, name: 1, slug: 1, images: 1, manufacturer: 1, pairsPerCarton: 1 }).toArray()
  // Build a lookup keyed by every id/sku we saw so we can match either form.
  const map = new Map()
  for (const p of products) {
    if (p.id)  map.set(String(p.id), p)
    if (p.sku) { map.set(String(p.sku), p); map.set(String(p.sku).toUpperCase(), p) }
  }
  const unknownSkus = []
  const enriched = items.map((it) => {
    const key = String(it.sku || '').trim()
    const prod = map.get(key) || map.get(key.toUpperCase())
    if (!prod) {
      unknownSkus.push(it.sku)
      return {
        ...it,
        unknownSku: true,
        basePrice: 0, retailerPrice: 0, payoutPrice: 0, commission: 0, mrp: 0,
      }
    }
    // Trust the DB, always. Client fields (name, image, slug) are refreshed
    // from the DB too so a stale client cache can't mis-label the item.
    const base = Number(prod.mrp || 0)
    const retail = retailerPriceOf(base)
    return {
      ...it,
      sku:      prod.sku || prod.id,   // canonicalise to DB sku, fall back to id
      name:     prod.name,
      slug:     prod.slug || it.slug || null,
      image:    it.image || (Array.isArray(prod.images) ? prod.images[0] : null),
      basePrice:     base,
      retailerPrice: retail,
      payoutPrice:   payoutPriceOf(base),
      commission:    commissionOf(base),
      markupPct:     COMMISSION.RETAILER_MARKUP_PCT,
      commissionPct: COMMISSION.PLATFORM_COMMISSION_PCT,
      mrp: retail,
      // Canonical carton size from the DB (may be overridden by the client-
      // supplied field via ...it above, but we fall back to the DB value
      // when the cart didn't carry one).
      pairsPerCarton: Number(it.pairsPerCarton) > 0
        ? Number(it.pairsPerCarton)
        : (Number(prod.pairsPerCarton) > 0 ? Number(prod.pairsPerCarton) : null),
      manufacturerId:   prod.manufacturer?.id   || null,
      manufacturerName: prod.manufacturer?.name || null,
    }
  })
  return { items: enriched, unknownSkus }
}

/* ---------------- Split & persist per-manufacturer sub-orders -------------- */

export async function createSellerOrdersFromParent(parentOrder) {
  const groups = new Map()  // manufacturerId -> { manufacturerName, items[] }
  for (const it of parentOrder.items || []) {
    const mId = it.manufacturerId
    if (!mId) continue
    if (!groups.has(mId)) groups.set(mId, { manufacturerName: it.manufacturerName || null, items: [] })
    groups.get(mId).items.push(it)
  }
  if (groups.size === 0) return []

  const db = await getDb()
  const now = new Date().toISOString()
  const created = []

  for (const [manufacturerId, group] of groups.entries()) {
    // Retailer-facing subtotal (what the customer paid, informational only).
    const retailerSubtotal = group.items.reduce((s, it) => s + Number(it.retailerPrice || it.mrp || 0) * Number(it.quantity || 0), 0)
    // Manufacturer earning after platform commission — the number that matters.
    const payoutSubtotal   = group.items.reduce((s, it) => s + Number(it.payoutPrice || 0) * Number(it.quantity || 0), 0)
    const commissionTotal  = group.items.reduce((s, it) => s + Number(it.commission || 0) * Number(it.quantity || 0), 0)
    const itemCount        = group.items.reduce((s, it) => s + Number(it.quantity || 0), 0)
    const doc = {
      id: randomUUID(),
      sellerOrderNumber: await nextSellerOrderNumber(db),
      parentOrderId: parentOrder.id,
      parentOrderNumber: parentOrder.orderNumber,
      retailerId: parentOrder.retailerId,
      retailerCode: retailerCodeFromId(parentOrder.retailerId),
      retailerName: parentOrder.retailerName || null,
      retailerEmail: parentOrder.retailerEmail || null,
      manufacturerId,
      manufacturerCode: manufacturerCodeFromId(manufacturerId),
      manufacturerName: group.manufacturerName || null,
      items: group.items,
      // Manufacturer sees `subtotal` = payout amount (their net earning).
      subtotal:          payoutSubtotal,
      // Extra context for reporting UIs.
      retailerSubtotal,
      commissionTotal,
      itemCount,
      commissionPct: COMMISSION.PLATFORM_COMMISSION_PCT,
      markupPct:     COMMISSION.RETAILER_MARKUP_PCT,
      status: 'placed',
      payoutStatus: 'pending',       // updated when weekly payout runs
      payoutId: null,
      address: parentOrder.address || null,
      paymentMethod: parentOrder.paymentMethod || 'cod',
      paymentStatus: parentOrder.paymentStatus || 'pending',
      history: [{ at: now, event: 'placed', by: parentOrder.retailerId }],
      rejectionReason: null,
      createdAt: now,
      updatedAt: now,
    }
    await db.collection('seller_orders').insertOne(doc)
    created.push(sanitize(doc))
  }
  return created
}

/* ---------------- Queries ---------------------------------------------------- */

export async function listSellerOrdersForManufacturer(manufacturerId, { limit = 100 } = {}) {
  const db = await getDb()
  const rows = await db.collection('seller_orders')
    .find({ manufacturerId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
  return rows.map(sanitizeForManufacturer)
}

export async function getSellerOrderForManufacturer(id, manufacturerId) {
  const db = await getDb()
  const row = await db.collection('seller_orders').findOne({ id, manufacturerId })
  return row ? sanitizeForManufacturer(row) : null
}

export async function listSellerOrdersForParent(parentOrderId) {
  const db = await getDb()
  const rows = await db.collection('seller_orders')
    .find({ parentOrderId })
    .sort({ createdAt: 1 })
    .toArray()
  return rows.map(sanitize)
}

/* ---------------- Status transitions ---------------------------------------- */

export async function updateSellerOrderStatus({ id, manufacturerId, status, reason, role = 'manufacturer' }) {
  if (!STATUS[status]) return { ok: false, code: 'INVALID_STATUS', error: 'Invalid status.' }
  // Manufacturers can only complete their side of the flow — accept, reject,
  // and mark ready_for_dispatch. Moving to dispatched/delivered is a
  // logistics/ops action reserved for admin (and, in future, courier).
  const MANUFACTURER_ALLOWED = new Set(['accepted', 'rejected', 'ready_for_dispatch'])
  if (role === 'manufacturer' && !MANUFACTURER_ALLOWED.has(status)) {
    return {
      ok: false,
      code: 'FORBIDDEN_STATUS',
      error: 'Manufacturers can only accept, reject or mark ready for dispatch. Dispatched and delivered are handled by our logistics team.',
    }
  }
  const db = await getDb()
  const current = await db.collection('seller_orders').findOne({ id, manufacturerId })
  if (!current) return { ok: false, code: 'NOT_FOUND', error: 'Order not found.' }
  if (!isAllowedTransition(current.status, status)) {
    return {
      ok: false, code: 'INVALID_TRANSITION',
      error: `Cannot change status from "${STATUS[current.status]?.label || current.status}" to "${STATUS[status].label}".`,
    }
  }
  if (status === 'rejected' && !String(reason || '').trim()) {
    return { ok: false, code: 'REASON_REQUIRED', error: 'Please provide a reason for rejection.' }
  }
  const now = new Date().toISOString()
  const update = {
    $set: { status, updatedAt: now, ...(status === 'rejected' ? { rejectionReason: String(reason).trim() } : {}) },
    $push: { history: { at: now, event: status, by: manufacturerId, ...(reason ? { reason } : {}) } },
  }
  await db.collection('seller_orders').updateOne({ id }, update)
  const updated = await db.collection('seller_orders').findOne({ id })
  return { ok: true, order: sanitize(updated) }
}

/* ---------------- Admin queries + logistics ---------------------------------- */

/**
 * Admin list — every seller_orders doc, optionally filtered by status.
 * `status` may be a single status string or a comma-separated list.
 * `q` performs a case-insensitive search across order number / retailer /
 * manufacturer / tracking number.
 */
export async function adminListSellerOrders({ status, q, limit = 200 } = {}) {
  const db = await getDb()
  const filter = {}
  if (status) {
    const statuses = String(status).split(',').map((s) => s.trim()).filter(Boolean)
    if (statuses.length === 1) filter.status = statuses[0]
    else if (statuses.length > 1) filter.status = { $in: statuses }
  }
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [
      { sellerOrderNumber: rx },
      { parentOrderNumber: rx },
      { retailerName: rx },
      { retailerCode: rx },
      { manufacturerName: rx },
      { manufacturerCode: rx },
      { 'logistics.trackingNumber': rx },
      { 'logistics.provider': rx },
    ]
  }
  const rows = await db.collection('seller_orders')
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 200, 500))
    .toArray()
  return rows.map(sanitize)
}

/** Admin fetch by id (no manufacturer scoping). */
export async function adminGetSellerOrder(id) {
  const db = await getDb()
  const row = await db.collection('seller_orders').findOne({ id })
  return row ? sanitize(row) : null
}

/**
 * Admin action: dispatch a seller order.
 * Requires the order to currently be in `ready_for_dispatch`.
 * `logistics` must include a provider + tracking number and may include a
 * docUrl (URL of the uploaded shipping label PDF/image) + free-form notes.
 */
export async function adminDispatchSellerOrder({ id, actor, logistics }) {
  const provider       = String(logistics?.provider || '').trim()
  const trackingNumber = String(logistics?.trackingNumber || '').trim()
  const docUrl         = logistics?.docUrl ? String(logistics.docUrl).trim() : null
  const docName        = logistics?.docName ? String(logistics.docName).trim() : null
  const notes          = logistics?.notes ? String(logistics.notes).slice(0, 800) : null

  if (!provider)       return { ok: false, code: 'VALIDATION', error: 'Logistics provider is required.' }
  if (!trackingNumber) return { ok: false, code: 'VALIDATION', error: 'Tracking / AWB number is required.' }

  const db = await getDb()
  const current = await db.collection('seller_orders').findOne({ id })
  if (!current) return { ok: false, code: 'NOT_FOUND', error: 'Order not found.' }
  if (!isAllowedTransition(current.status, 'dispatched')) {
    return {
      ok: false, code: 'INVALID_TRANSITION',
      error: `Cannot dispatch an order that is "${STATUS[current.status]?.label || current.status}". Only orders marked Ready for Dispatch can be handed over to logistics.`,
    }
  }

  const now = new Date().toISOString()
  const logisticsDoc = {
    provider,
    trackingNumber,
    docUrl: docUrl || null,
    docName: docName || null,
    notes: notes || null,
    assignedBy:   actor?.userId || null,
    assignedName: actor?.name || actor?.email || 'Procur Admin',
    assignedAt:   now,
  }
  await db.collection('seller_orders').updateOne({ id }, {
    $set: { status: 'dispatched', logistics: logisticsDoc, updatedAt: now },
    $push: { history: { at: now, event: 'dispatched', by: actor?.userId || null, provider, trackingNumber } },
  })
  const updated = await db.collection('seller_orders').findOne({ id })
  return { ok: true, order: sanitize(updated) }
}

/** Admin action: mark dispatched order as delivered. */
export async function adminMarkDelivered({ id, actor }) {
  const db = await getDb()
  const current = await db.collection('seller_orders').findOne({ id })
  if (!current) return { ok: false, code: 'NOT_FOUND', error: 'Order not found.' }
  if (!isAllowedTransition(current.status, 'delivered')) {
    return {
      ok: false, code: 'INVALID_TRANSITION',
      error: `Cannot mark delivered from "${STATUS[current.status]?.label || current.status}". The order must be dispatched first.`,
    }
  }
  const now = new Date().toISOString()
  await db.collection('seller_orders').updateOne({ id }, {
    $set: { status: 'delivered', deliveredAt: now, updatedAt: now },
    $push: { history: { at: now, event: 'delivered', by: actor?.userId || null } },
  })
  const updated = await db.collection('seller_orders').findOne({ id })
  return { ok: true, order: sanitize(updated) }
}

/* ---------------- Utilities ------------------------------------------------- */

function sanitize(doc) {
  if (!doc) return null
  const { _id, ...rest } = doc
  return rest
}

/**
 * Manufacturer-facing view. Strips retailer PII (email, mobile) and the
 * retailer's email from the top-level fields so a factory can NEVER
 * bypass the platform and contact the buyer directly.  City/state/pincode
 * are preserved because those are required for logistics label printing.
 */
function sanitizeForManufacturer(doc) {
  const base = sanitize(doc)
  if (!base) return null
  const { retailerEmail, address, ...rest } = base
  const safeAddress = address && typeof address === 'object'
    ? (() => {
        const { email, mobile, phone, ...clean } = address
        return clean
      })()
    : address
  return { ...rest, retailerEmail: null, address: safeAddress }
}
