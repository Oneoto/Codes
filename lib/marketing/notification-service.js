/**
 * In-app Notification Service (aka "push" for the platform).
 * Admin blasts messages to a chosen audience; users see them in their
 * dashboard bell + a per-user unread count.
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const strip = (d) => { if (!d) return null; const { _id, ...r } = d; return r }

const AUDIENCES = new Set(['all', 'retailers', 'manufacturers'])
const TONES = new Set(['info', 'success', 'warning', 'promo'])

let _ready = false
async function ensureIndexes(db) {
  if (_ready) return
  await Promise.all([
    db.collection('notifications').createIndex({ sentAt: -1 }),
    db.collection('notifications').createIndex({ audience: 1, sentAt: -1 }),
  ])
  _ready = true
}

/* -------- Admin: send + list -------- */

export async function sendNotification({ title, message, audience, tone, ctaLabel, ctaHref, sentBy }) {
  const t = String(title || '').trim()
  const m = String(message || '').trim()
  const aud = String(audience || '').trim().toLowerCase()
  if (!t) return { ok: false, error: 'Title is required.' }
  if (t.length > 120) return { ok: false, error: 'Title must be ≤ 120 characters.' }
  if (!m) return { ok: false, error: 'Message is required.' }
  if (m.length > 500) return { ok: false, error: 'Message must be ≤ 500 characters.' }
  if (!AUDIENCES.has(aud)) return { ok: false, error: 'Invalid audience.' }
  const finalTone = TONES.has(tone) ? tone : 'info'

  const db = await getDb(); await ensureIndexes(db)
  const doc = {
    id: randomUUID(),
    title: t, message: m,
    audience: aud,
    tone: finalTone,
    ctaLabel: String(ctaLabel || '').trim() || null,
    ctaHref: String(ctaHref || '').trim() || null,
    sentBy: sentBy || null,
    sentAt: new Date().toISOString(),
    readBy: [],
    deliveredCount: null,   // filled below
  }
  const q = aud === 'all' ? { role: { $in: ['retailer', 'manufacturer'] } }
          : aud === 'retailers' ? { role: 'retailer' }
          : { role: 'manufacturer' }
  doc.deliveredCount = await db.collection('users').countDocuments({ ...q, tombstone: { $ne: true } })
  await db.collection('notifications').insertOne(doc)
  return { ok: true, notification: strip(doc) }
}

export async function listAllNotifications({ limit = 100 } = {}) {
  const db = await getDb(); await ensureIndexes(db)
  const rows = await db.collection('notifications').find({}).sort({ sentAt: -1 }).limit(limit).toArray()
  return rows.map(strip)
}

export async function deleteNotification(id) {
  const db = await getDb()
  const r = await db.collection('notifications').deleteOne({ id })
  if (!r.deletedCount) return { ok: false, error: 'Notification not found.' }
  return { ok: true }
}

/* -------- End-user: feed + mark-read -------- */

function audienceFor(role) {
  if (role === 'retailer')     return ['all', 'retailers']
  if (role === 'manufacturer') return ['all', 'manufacturers']
  return []
}

export async function listUserNotifications(userId, role, { limit = 50 } = {}) {
  const aud = audienceFor(role)
  if (aud.length === 0) return { items: [], unread: 0 }
  const db = await getDb(); await ensureIndexes(db)
  const rows = await db.collection('notifications')
    .find({ audience: { $in: aud } })
    .sort({ sentAt: -1 }).limit(limit).toArray()
  const items = rows.map((r) => ({
    ...strip(r),
    read: Array.isArray(r.readBy) && r.readBy.includes(userId),
    readBy: undefined,
  }))
  const unread = items.filter((n) => !n.read).length
  return { items, unread }
}

export async function markNotificationRead(id, userId) {
  const db = await getDb()
  const r = await db.collection('notifications').updateOne({ id }, { $addToSet: { readBy: userId } })
  if (!r.matchedCount) return { ok: false, error: 'Notification not found.' }
  return { ok: true }
}

export async function markAllNotificationsRead(userId, role) {
  const aud = audienceFor(role)
  if (aud.length === 0) return { ok: true }
  const db = await getDb()
  await db.collection('notifications').updateMany(
    { audience: { $in: aud } },
    { $addToSet: { readBy: userId } }
  )
  return { ok: true }
}
