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

/**
 * Append an admin reply to a ticket and (best-effort) email it to the user.
 *
 * Every reply is stored on the ticket doc under `replies[]` so the admin UI
 * can render the full conversation history. When Resend is configured we
 * also fire off a transactional email — email failure DOES NOT undo the
 * reply write, we just flag `emailed: false` on the reply record so the
 * admin can see the delivery status.
 */
export async function addReply(id, { message, adminId, adminName }) {
  const trimmed = String(message || '').trim()
  if (trimmed.length < 5) return { ok: false, error: 'Reply must be at least 5 characters.' }
  const db = await getDb()
  const ticket = await db.collection('support_tickets').findOne({ id })
  if (!ticket) return { ok: false, error: 'Ticket not found.' }

  const reply = {
    id: randomUUID(),
    message: trimmed.slice(0, 6000),
    adminId: adminId || null,
    adminName: adminName || 'Procur Support',
    at: new Date().toISOString(),
    emailed: false,
    emailError: null,
  }

  // Try to email the user. Lazy-import so the support module doesn't force
  // the Resend SDK into every consumer.
  try {
    const { sendEmail } = await import('@/lib/email/resend')
    const html = buildReplyHtml({ ticket, reply })
    const text = `${reply.message}\n\n— ${reply.adminName}, Procur Support\nRef: #${ticket.id.slice(0, 8)}`
    const r = await sendEmail({
      to: ticket.email,
      subject: `Re: ${ticket.subject} (Procur support #${ticket.id.slice(0, 8)})`,
      html,
      text,
      replyTo: process.env.RESEND_REPLY_TO || 'support@procur.in',
    })
    reply.emailed    = !!r.ok
    reply.emailError = r.ok ? null : (r.error || 'Unknown error')
  } catch (e) {
    reply.emailed = false
    reply.emailError = String(e?.message || e).slice(0, 300)
  }

  const now = new Date().toISOString()
  // If the ticket was `open`, auto-move it to `in_progress` on first reply so
  // the admin doesn't have to remember to flip the status manually.
  const nextStatus = ticket.status === 'open' ? 'in_progress' : ticket.status
  await db.collection('support_tickets').updateOne(
    { id },
    { $push: { replies: reply }, $set: { status: nextStatus, updatedAt: now, lastReplyAt: now } },
  )
  const after = await db.collection('support_tickets').findOne({ id }, { projection: { _id: 0 } })
  return { ok: true, reply, ticket: after }
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** Minimal branded HTML email — inline styles for max client compatibility. */
function buildReplyHtml({ ticket, reply }) {
  const body = esc(reply.message).replace(/\n/g, '<br>')
  const original = esc(ticket.message).replace(/\n/g, '<br>')
  const ref = ticket.id.slice(0, 8)
  return `<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a">
    <div style="padding:24px 24px 16px;background:linear-gradient(120deg,#f97316,#ef4444,#ec4899);color:#fff;border-radius:16px 16px 0 0">
      <div style="font-size:20px;font-weight:800;letter-spacing:.05em">PROCUR SUPPORT</div>
      <div style="font-size:12px;opacity:.9;margin-top:4px">Reference #${ref}</div>
    </div>
    <div style="padding:24px;background:#ffffff;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px">
      <p style="margin:0 0 8px;font-size:14px;color:#475569">Hi ${esc(ticket.name || 'there')},</p>
      <p style="margin:0 0 16px;font-size:14px;color:#475569">Thanks for reaching out. Here's an update on your ticket:</p>
      <div style="font-size:15px;line-height:1.65;color:#0f172a;padding:16px;background:#fff7ed;border-left:4px solid #f97316;border-radius:8px">${body}</div>
      <p style="margin:20px 0 4px;font-size:13px;color:#334155">— ${esc(reply.adminName)}<br><span style="color:#64748b">Procur Support</span></p>
      <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
      <div style="font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;font-weight:700">Original message</div>
      <div style="margin-top:6px;font-size:13px;color:#64748b;line-height:1.55">${original}</div>
      <div style="margin-top:24px;font-size:12px;color:#94a3b8">
        Reply to this email or write to <a href="mailto:support@procur.in" style="color:#2563eb;text-decoration:none">support@procur.in</a> to continue the conversation.
      </div>
    </div>
  </div>`
}
