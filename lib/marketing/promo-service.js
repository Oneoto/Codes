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
