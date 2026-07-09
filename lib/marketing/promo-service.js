/**
 * Promo Codes
 * -----------
 * MVP CRUD for platform-wide promo codes.
 *   { code (unique, uppercased), kind: 'flat' | 'percent', value, minOrder,
 *     maxDiscount, validFrom, validTo, usageLimit, usedCount, active }
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const strip = (d) => { if (!d) return null; const { _id, ...r } = d; return r }

let _ready = false
async function ensureIndexes(db) {
  if (_ready) return
  await db.collection('promo_codes').createIndex({ code: 1 }, { unique: true })
  _ready = true
}

export async function listPromoCodes() {
  const db = await getDb(); await ensureIndexes(db)
  const rows = await db.collection('promo_codes').find({}).sort({ createdAt: -1 }).toArray()
  return rows.map(strip)
}

export async function createPromoCode(input, createdBy) {
  const db = await getDb(); await ensureIndexes(db)
  const code = String(input?.code || '').toUpperCase().trim()
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) return { ok: false, error: 'Code must be 3–24 chars: A–Z, 0–9, _ or -.' }
  const kind = input?.kind === 'percent' ? 'percent' : 'flat'
  const value = Number(input?.value || 0)
  if (!Number.isFinite(value) || value <= 0) return { ok: false, error: 'Value must be > 0.' }
  if (kind === 'percent' && value > 90) return { ok: false, error: 'Percent value cannot exceed 90.' }
  const dupe = await db.collection('promo_codes').findOne({ code })
  if (dupe) return { ok: false, error: 'Code already exists.' }
  const now = new Date().toISOString()
  const doc = {
    id: randomUUID(),
    code, kind, value,
    minOrder:    Number(input?.minOrder || 0),
    maxDiscount: Number(input?.maxDiscount || 0),
    validFrom:   input?.validFrom || now,
    validTo:     input?.validTo || null,
    usageLimit:  Number(input?.usageLimit || 0),   // 0 = unlimited
    usedCount:   0,
    active:      input?.active !== false,
    description: String(input?.description || '').slice(0, 200) || null,
    createdBy,
    createdAt: now,
    updatedAt: now,
  }
  await db.collection('promo_codes').insertOne(doc)
  return { ok: true, promo: strip(doc) }
}

export async function togglePromoCode(id) {
  const db = await getDb()
  const cur = await db.collection('promo_codes').findOne({ id })
  if (!cur) return { ok: false, error: 'Not found.' }
  await db.collection('promo_codes').updateOne({ id }, { $set: { active: !cur.active, updatedAt: new Date().toISOString() } })
  const updated = await db.collection('promo_codes').findOne({ id })
  return { ok: true, promo: strip(updated) }
}

export async function deletePromoCode(id) {
  const db = await getDb()
  const r = await db.collection('promo_codes').deleteOne({ id })
  return { ok: r.deletedCount > 0 }
}

/* --------------------------------------------------------------------- */
/*  Redemption                                                            */
/* --------------------------------------------------------------------- */

/**
 * Compute the rupee discount a promo code would grant on an order.
 * Pure function of the promo row + subtotal — used by both preview
 * (POST /api/promo/validate) and the actual order redemption path.
 *
 * @param {object} promo  A promo_codes doc.
 * @param {number} subtotal  Order subtotal (item value, pre-tax, pre-fees).
 * @returns {{ discount:number, reason?:string }} Zero discount + reason
 *   string if the promo is not applicable.
 */
export function computePromoDiscount(promo, subtotal) {
  if (!promo) return { discount: 0, reason: 'Promo not found.' }
  const sub = Math.max(0, Number(subtotal || 0))
  if (!promo.active) return { discount: 0, reason: 'This promo code is currently inactive.' }
  const now = Date.now()
  if (promo.validFrom && new Date(promo.validFrom).getTime() > now) {
    return { discount: 0, reason: 'This promo isn\u2019t active yet.' }
  }
  if (promo.validTo && new Date(promo.validTo).getTime() < now) {
    return { discount: 0, reason: 'This promo has expired.' }
  }
  if (Number(promo.usageLimit || 0) > 0 && Number(promo.usedCount || 0) >= Number(promo.usageLimit)) {
    return { discount: 0, reason: 'This promo\u2019s usage limit has been reached.' }
  }
  if (Number(promo.minOrder || 0) > 0 && sub < Number(promo.minOrder)) {
    return {
      discount: 0,
      reason: `Order subtotal must be at least \u20b9${Number(promo.minOrder).toLocaleString('en-IN')} to use this code.`,
    }
  }
  let discount = 0
  if (promo.kind === 'percent') {
    discount = Math.round((sub * Number(promo.value || 0)) / 100)
    const cap = Number(promo.maxDiscount || 0)
    if (cap > 0) discount = Math.min(discount, cap)
  } else {
    discount = Math.round(Number(promo.value || 0))
  }
  // Never let the discount exceed the item subtotal itself \u2014 that would let
  // an aggressive promo pay for taxes/fees, which is not our intent.
  discount = Math.min(discount, sub)
  discount = Math.max(0, discount)
  return { discount }
}

/**
 * Preview a promo code against a given subtotal WITHOUT incrementing usage.
 * Called by POST /api/promo/validate from the checkout page.
 */
export async function previewPromoCode(rawCode, subtotal) {
  const code = String(rawCode || '').toUpperCase().trim()
  if (!code) return { ok: false, error: 'Enter a promo code.' }
  const db = await getDb()
  const promo = await db.collection('promo_codes').findOne({ code })
  if (!promo) return { ok: false, code: 'NOT_FOUND', error: 'That promo code doesn\u2019t exist.' }
  const { discount, reason } = computePromoDiscount(promo, subtotal)
  if (discount <= 0) return { ok: false, code: 'INELIGIBLE', error: reason || 'Promo not applicable to this order.' }
  return {
    ok: true,
    promo: {
      id:          promo.id,
      code:        promo.code,
      kind:        promo.kind,
      value:       promo.value,
      description: promo.description || null,
      minOrder:    promo.minOrder || 0,
      maxDiscount: promo.maxDiscount || 0,
    },
    discount,
  }
}

/**
 * Atomically redeem a promo code:
 *  - Re-validates the promo at insert-time (guards against a stale preview).
 *  - Atomically increments usedCount IF usageLimit hasn\u2019t been reached
 *    (via a conditional $inc + $expr).
 *
 * Returns the concrete discount to apply. If the code fails validation at
 * this point (e.g. someone else pushed us past the limit), returns { ok:false }.
 */
export async function redeemPromoCode(rawCode, subtotal, { redeemedBy, orderId } = {}) {
  const code = String(rawCode || '').toUpperCase().trim()
  if (!code) return { ok: false, error: 'Missing promo code.' }
  const db = await getDb()
  const promo = await db.collection('promo_codes').findOne({ code })
  if (!promo) return { ok: false, code: 'NOT_FOUND', error: 'That promo code doesn\u2019t exist.' }
  const { discount, reason } = computePromoDiscount(promo, subtotal)
  if (discount <= 0) return { ok: false, code: 'INELIGIBLE', error: reason || 'Promo not applicable.' }

  const filter = {
    id: promo.id,
    active: true,
    $expr: {
      $or: [
        { $eq: [{ $ifNull: ['$usageLimit', 0] }, 0] },
        { $lt: [{ $ifNull: ['$usedCount', 0] }, { $ifNull: ['$usageLimit', 0] }] },
      ],
    },
  }
  const now = new Date().toISOString()
  const upd = await db.collection('promo_codes').findOneAndUpdate(
    filter,
    { $inc: { usedCount: 1 }, $set: { updatedAt: now } },
    { returnDocument: 'after' },
  )
  const updated = upd?.value || upd
  if (!updated) {
    return { ok: false, code: 'RACE', error: 'This promo\u2019s usage limit was just reached. Please try another code.' }
  }
  await db.collection('promo_redemptions').insertOne({
    id: randomUUID(),
    promoId:  promo.id,
    code:     promo.code,
    kind:     promo.kind,
    value:    promo.value,
    discount,
    subtotal,
    orderId:    orderId || null,
    redeemedBy: redeemedBy || null,
    redeemedAt: now,
  })
  return {
    ok: true,
    discount,
    snapshot: {
      id:          promo.id,
      code:        promo.code,
      kind:        promo.kind,
      value:       promo.value,
      description: promo.description || null,
      discount,
      redeemedAt:  now,
    },
  }
}
