/**
 * Support ticket service.
 * -----------------------
 * Public endpoint creates tickets (anonymous or signed-in). Admin endpoints
 * list, update status, and delete tickets. Stored in the `support_tickets`
 * MongoDB collection.
 *
 * Ticket shape:
 *   { id, name, email, category, subject, message, status ('open'|'in_progress'|'resolved'|'closed'),
 *     createdAt, updatedAt, userId (nullable), userRole, adminNote, ip, ua }
 */
import { randomUUID } from 'crypto'
import { getDb } from '@/lib/db/mongo'

let _indexReady
async function ensureIndexes(db) {
  if (_indexReady) return _indexReady
  _indexReady = (async () => {
    try {
      await db.collection('support_tickets').createIndex({ createdAt: -1 })
      await db.collection('support_tickets').createIndex({ status: 1, createdAt: -1 })
      await db.collection('support_tickets').createIndex({ email: 1, createdAt: -1 })
    } catch { /* index race — safe */ }
  })()
  return _indexReady
}

const VALID_STATUSES = new Set(['open', 'in_progress', 'resolved', 'closed'])
const VALID_CATEGORIES = new Set(['general', 'billing', 'onboarding', 'products', 'orders', 'technical', 'other'])

function pickIp(req) {
  if (!req?.headers) return null
  const xf = req.headers.get('x-forwarded-for')
  if (xf) return String(xf).split(',')[0].trim()
  return req.headers.get('x-real-ip') || null
}

export async function createTicket({ name, email, subject, message, category, session, req }) {
  const trimmed = {
    name:     String(name || '').trim().slice(0, 120),
    email:    String(email || '').trim().toLowerCase().slice(0, 200),
    subject:  String(subject || '').trim().slice(0, 200),
    message:  String(message || '').trim().slice(0, 4000),
    category: VALID_CATEGORIES.has(category) ? category : 'general',
  }
  if (!trimmed.email) return { ok: false, error: 'Email is required.' }
  if (!trimmed.subject) return { ok: false, error: 'Subject is required.' }
  if (!trimmed.message || trimmed.message.length < 10) return { ok: false, error: 'Please describe your issue in at least 10 characters.' }

  const db = await getDb()
  await ensureIndexes(db)
  const now = new Date().toISOString()
  const doc = {
    id: randomUUID(),
    ...trimmed,
    status: 'open',
    createdAt: now,
    updatedAt: now,
    userId:   session?.userId || null,
    userRole: session?.role   || null,
    adminNote: null,
    ip: pickIp(req),
    ua: req?.headers?.get('user-agent')?.slice(0, 300) || null,
  }
  await db.collection('support_tickets').insertOne(doc)
  // Strip internal-only fields on the way out.
  // eslint-disable-next-line no-unused-vars
  const { ip, ua, ...safe } = doc
  return { ok: true, ticket: safe }
}

export async function listTickets({ page = 1, limit = 50, status, q } = {}) {
  const db = await getDb()
  await ensureIndexes(db)
  const filter = {}
  if (status && VALID_STATUSES.has(status)) filter.status = status
  if (q) {
    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ subject: rx }, { message: rx }, { name: rx }, { email: rx }]
  }
  const skip = Math.max(0, (Math.max(1, page) - 1) * limit)
  const [items, total, counts] = await Promise.all([
    db.collection('support_tickets')
      .find(filter, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .skip(skip).limit(Math.max(1, Math.min(200, limit)))
      .toArray(),
    db.collection('support_tickets').countDocuments(filter),
    db.collection('support_tickets').aggregate([
      { $group: { _id: '$status', c: { $sum: 1 } } },
    ]).toArray(),
  ])
  const byStatus = { open: 0, in_progress: 0, resolved: 0, closed: 0 }
  for (const c of counts) if (byStatus.hasOwnProperty(c._id)) byStatus[c._id] = c.c
  return { items, total, page, limit, counts: byStatus }
}

export async function updateTicket(id, { status, adminNote } = {}) {
  const db = await getDb()
  const set = { updatedAt: new Date().toISOString() }
  if (status && VALID_STATUSES.has(status)) set.status = status
  if (typeof adminNote === 'string')        set.adminNote = adminNote.slice(0, 2000)
  const before = await db.collection('support_tickets').findOne({ id }, { projection: { _id: 0 } })
  if (!before) return { ok: false, error: 'Ticket not found.' }
  await db.collection('support_tickets').updateOne({ id }, { $set: set })
  const after = await db.collection('support_tickets').findOne({ id }, { projection: { _id: 0 } })
  return { ok: true, before, after }
}

export async function deleteTicket(id) {
  const db = await getDb()
  const r = await db.collection('support_tickets').deleteOne({ id })
  return { ok: r.deletedCount > 0 }
}
