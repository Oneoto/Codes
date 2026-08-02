/**
 * Admin Audit Log service.
 * ------------------------
 * Records every sensitive admin action to `admin_audit_logs` so nothing
 * disappears silently — approvals, status changes, edits, deletes, promos,
 * refunds, payouts, notification blasts, settings mutations, and admin logins.
 *
 * Design rules:
 *   • NEVER throws. Audit writes must not break the parent request.
 *   • Actor is resolved from a session snapshot passed in by the caller.
 *   • IP + UA are extracted from the request headers when available.
 *   • Free-form `summary` carries a human-readable one-liner for the feed.
 *   • Optional `before`/`after` snapshots are stored for diffable actions.
 *   • Index on (at desc), (actorId, at), (action, at) for filter+scan.
 */
import { randomUUID } from 'crypto'
import { getDb } from '@/lib/db/mongo'

let _indexReady
async function ensureIndexes(db) {
  if (_indexReady) return _indexReady
  _indexReady = (async () => {
    try {
      await db.collection('admin_audit_logs').createIndex({ at: -1 })
      await db.collection('admin_audit_logs').createIndex({ actorId: 1, at: -1 })
      await db.collection('admin_audit_logs').createIndex({ action: 1, at: -1 })
      await db.collection('admin_audit_logs').createIndex({ entity: 1, entityId: 1, at: -1 })
    } catch { /* dev index race — safe */ }
  })()
  return _indexReady
}

function pickIp(req) {
  if (!req) return null
  const h = req.headers || (req.get ? { get: (k) => req.get(k) } : null)
  if (!h) return null
  const xf = h.get ? h.get('x-forwarded-for') : h['x-forwarded-for']
  if (xf) return String(xf).split(',')[0].trim()
  const real = h.get ? h.get('x-real-ip') : h['x-real-ip']
  return real || null
}
function pickUa(req) {
  if (!req) return null
  const h = req.headers || null
  if (!h) return null
  const ua = h.get ? h.get('user-agent') : h['user-agent']
  return ua ? String(ua).slice(0, 300) : null
}

/**
 * Log a sensitive admin action.
 *
 * @param {Object} args
 * @param {Object} [args.actor]   — session snapshot { userId, role, name, email, username }.
 * @param {string} args.action    — dot-namespaced (e.g. 'admin.user.status_change').
 * @param {string} [args.entity]  — 'user' | 'product' | 'order' | 'promo' | ...
 * @param {string} [args.entityId]
 * @param {string} [args.summary] — one-line human-readable.
 * @param {any}    [args.before]  — snapshot before change (auto-trimmed to 4KB).
 * @param {any}    [args.after]   — snapshot after change (auto-trimmed to 4KB).
 * @param {any}    [args.meta]    — extra structured detail (e.g. { targetId, count }).
 * @param {'success'|'failure'} [args.status] — default 'success'.
 * @param {Request} [args.req]    — Next.js request for IP + UA capture.
 */
export async function logAdmin(args) {
  try {
    const { actor = {}, action, entity, entityId, summary, before, after, meta, status = 'success', req } = args || {}
    if (!action || typeof action !== 'string') return { ok: false }
    const db = await getDb()
    await ensureIndexes(db)
    const now = new Date()
    const at = now.toISOString()
    const doc = {
      id: randomUUID(),
      at,
      dayKey: at.slice(0, 10),
      action: action.slice(0, 120),
      status,
      actorId: actor.userId || null,
      actorName: actor.name || actor.email || actor.username || null,
      actorRole: actor.role || null,
      entity: entity ? String(entity).slice(0, 40) : null,
      entityId: entityId ? String(entityId).slice(0, 120) : null,
      summary: summary ? String(summary).slice(0, 500) : null,
      before: trim(before),
      after: trim(after),
      meta: trim(meta),
      ip: pickIp(req),
      ua: pickUa(req),
    }
    await db.collection('admin_audit_logs').insertOne(doc)
    return { ok: true }
  } catch {
    return { ok: false }
  }
}

/** Truncate a JSON payload so no single log row blows up the collection. */
function trim(value) {
  if (value == null) return null
  try {
    const s = JSON.stringify(value)
    if (s.length <= 4000) return value
    return { _truncated: true, preview: s.slice(0, 3800) + '…' }
  } catch {
    return null
  }
}

/**
 * List audit logs with pagination + optional filters. Admin-only usage.
 */
export async function listAdminAuditLogs({ page = 1, limit = 50, action, actorId, entity, from, to, q } = {}) {
  const db = await getDb()
  const filter = {}
  if (action)  filter.action  = action
  if (actorId) filter.actorId = actorId
  if (entity)  filter.entity  = entity
  if (from || to) {
    filter.at = {}
    if (from) filter.at.$gte = new Date(from).toISOString()
    if (to)   filter.at.$lte = new Date(to).toISOString()
  }
  if (q) {
    const rx = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [
      { summary: rx }, { actorName: rx }, { entityId: rx }, { action: rx },
    ]
  }
  const skip = Math.max(0, (page - 1) * limit)
  const [items, total] = await Promise.all([
    db.collection('admin_audit_logs')
      .find(filter, { projection: { _id: 0 } })
      .sort({ at: -1 })
      .skip(skip)
      .limit(Math.max(1, Math.min(200, limit)))
      .toArray(),
    db.collection('admin_audit_logs').countDocuments(filter),
  ])
  return { items, total, page, limit }
}

/** Distinct action names for filter dropdown. */
export async function listAuditActions() {
  const db = await getDb()
  const actions = await db.collection('admin_audit_logs').distinct('action')
  return actions.sort()
}
