/**
 * RFQ (Request For Quote) service.
 *
 * Persists retailer RFQs into MongoDB. Each RFQ captures the product snapshot,
 * manufacturer info, quantity/target price, delivery date and free-text notes
 * so that manufacturers can respond with a firm quotation later.
 *
 * Collections
 *   rfqs        - main RFQ documents (one per request)
 *   rfq_counter - monotonic counter used to generate human-readable RFQ numbers
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'

let _client
async function getDb() {
  if (!_client) {
    _client = new MongoClient(process.env.MONGO_URL)
    await _client.connect()
  }
  return _client.db(process.env.DB_NAME || 'procur')
}

/* ---------------- RFQ number generation ---------------- */

async function nextRfqNumber(db) {
  const now = new Date()
  const y = String(now.getUTCFullYear()).slice(-2)
  const m = String(now.getUTCMonth() + 1).padStart(2, '0')
  const d = String(now.getUTCDate()).padStart(2, '0')
  const bucket = `${y}${m}${d}`
  const r = await db.collection('rfq_counter').findOneAndUpdate(
    { _id: bucket },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  )
  const seq = (r?.value?.seq ?? r?.seq ?? 1)
  return `RFQ-${bucket}-${String(seq).padStart(4, '0')}`
}

/* ---------------- Validation ---------------- */

function normalizeRfq(input, session) {
  const rawQty = input.quantity
  const q = rawQty === undefined || rawQty === null || rawQty === ''
    ? undefined
    : Number(rawQty)
  const target = input.targetPrice ? Number(input.targetPrice) : null
  const requiredBy = input.requiredBy ? new Date(input.requiredBy) : null
  const notes = String(input.notes || '').slice(0, 1000)
  return {
    retailerId: session.userId,
    retailerEmail: session.email,
    retailerName: session.name,
    quantity: q,
    targetPrice: Number.isFinite(target) && target > 0 ? target : null,
    requiredBy: requiredBy && !isNaN(requiredBy.getTime()) ? requiredBy.toISOString() : null,
    notes,
    variant: input.variant || null,
    product: input.product || null,
    manufacturer: input.manufacturer || null,
  }
}

function validate(rfq) {
  if (!rfq.product?.id) return 'Product is required.'
  if (!rfq.manufacturer?.name) return 'Manufacturer is required.'
  if (rfq.quantity === undefined || !Number.isFinite(rfq.quantity) || rfq.quantity < 1) {
    return 'Quantity is required and must be at least 1.'
  }
  if (!rfq.requiredBy) return 'Required delivery date is required.'
  return null
}

/* ---------------- API ---------------- */

export async function createRfq(input, session) {
  const db = await getDb()
  const base = normalizeRfq(input, session)
  const err = validate(base)
  if (err) return { ok: false, code: 'VALIDATION', error: err }

  const id = randomUUID()
  const rfqNumber = await nextRfqNumber(db)
  const now = new Date().toISOString()

  const doc = {
    id,
    rfqNumber,
    status: 'submitted',
    ...base,
    createdAt: now,
    updatedAt: now,
    history: [{ at: now, event: 'submitted', by: session.userId }],
  }
  await db.collection('rfqs').insertOne(doc)
  return { ok: true, rfq: sanitize(doc) }
}

export async function listRfqsForRetailer(retailerId, { limit = 50 } = {}) {
  const db = await getDb()
  const rows = await db.collection('rfqs')
    .find({ retailerId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
  return rows.map(sanitize)
}

export async function countRfqsForRetailer(retailerId, { status } = {}) {
  const db = await getDb()
  const q = { retailerId }
  if (status) q.status = status
  return db.collection('rfqs').countDocuments(q)
}

export async function getRfq(id, retailerId) {
  const db = await getDb()
  const row = await db.collection('rfqs').findOne({ id, retailerId })
  return row ? sanitize(row) : null
}

function sanitize(doc) {
  if (!doc) return null
  const { _id, ...rest } = doc
  return rest
}
