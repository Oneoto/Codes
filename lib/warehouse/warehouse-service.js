/**
 * Warehouse Inquiry Service
 * -------------------------
 * Handles submissions from the /warehouse landing page.
 *   - Validates + stores in `warehouse_inquiries`
 *   - Fires acknowledgement emails to BOTH internal reviewers
 *     (siddharth@oneoto.in + devottam@procur.in) AND a courtesy
 *     confirmation to the applicant
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'
import { sendEmail } from '@/lib/email/resend'

const INTERNAL_INBOXES = ['siddharth@oneoto.in', 'devottam@procur.in']

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

let _ready = false
async function ensureIndexes(db) {
  if (_ready) return
  await Promise.all([
    db.collection('warehouse_inquiries').createIndex({ id: 1 }, { unique: true }),
    db.collection('warehouse_inquiries').createIndex({ email: 1 }),
    db.collection('warehouse_inquiries').createIndex({ createdAt: -1 }),
  ])
  _ready = true
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ))
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const GST_RE   = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{1}[Z]{1}[A-Z0-9]{1}$/
const PHONE_RE = /^[6-9]\d{9}$/

function genCode() {
  // WH-XXXXXX (8 hex chars uppercased)
  return 'WH-' + randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
}

export async function createWarehouseInquiry(payload, ctx = {}) {
  const p = payload || {}
  const fullName = String(p.fullName || '').trim()
  const email    = String(p.email || '').trim().toLowerCase()
  const phone    = String(p.phone || '').replace(/\D/g, '')
  const gst      = String(p.gst || '').trim().toUpperCase()
  const city     = String(p.city || '').trim()
  const skuCount = Number(p.skuCount || 0)

  const errors = {}
  if (!fullName || fullName.length < 2)        errors.fullName = 'Please enter your full name.'
  if (!EMAIL_RE.test(email))                    errors.email    = 'Please enter a valid email address.'
  if (!PHONE_RE.test(phone))                    errors.phone    = 'Enter a 10-digit Indian mobile number.'
  if (!GST_RE.test(gst))                        errors.gst      = 'Please enter a valid 15-character GSTIN.'
  if (!city || city.length < 2)                 errors.city     = 'Please enter your business registered city.'
  if (!Number.isFinite(skuCount) || skuCount <= 0 || skuCount > 5_000_000) {
    errors.skuCount = 'Enter approximate SKU count (1 to 5,000,000).'
  }
  if (Object.keys(errors).length) return { ok: false, code: 'VALIDATION', errors }

  const db = await getDb()
  await ensureIndexes(db)

  const now = new Date().toISOString()
  const doc = {
    id: randomUUID(),
    code: genCode(),
    fullName, email, phone, gst, city, skuCount,
    status: 'new',
    source: 'landing_form',
    createdAt: now,
    updatedAt: now,
    ip: ctx?.ip || null,
    userAgent: (ctx?.userAgent || '').slice(0, 300),
  }
  await db.collection('warehouse_inquiries').insertOne(doc)

  // Fire emails in parallel; do not fail the request if any bounce.
  const results = await Promise.allSettled([
    ...INTERNAL_INBOXES.map((to) => sendEmail({
      to,
      subject: `New Warehouse Inquiry · ${doc.code} · ${fullName}`,
      html: buildInternalEmail(doc),
    })),
    sendEmail({
      to: email,
      subject: `We received your Procur Warehouse inquiry · ${doc.code}`,
      html: buildApplicantEmail(doc),
    }),
  ])
  const emailsSent = results.filter((r) => r.status === 'fulfilled' && r.value?.ok !== false).length

  const { _id, ip, userAgent, ...safe } = doc
  return { ok: true, inquiry: safe, emailsSent }
}

/* ------------------------------------------------------------------ */
/*  Admin API                                                         */
/* ------------------------------------------------------------------ */

const VALID_STATUSES = new Set(['new', 'contacted', 'in_review', 'onboarded', 'rejected', 'on_hold'])

/**
 * Server-side redaction — the admin list endpoint should NOT leak IP /
 * userAgent to the browser bundle.
 */
function stripDoc(d) {
  if (!d) return null
  const { _id, ip, userAgent, ...rest } = d
  return rest
}

/**
 * List warehouse inquiries for the admin dashboard.
 *   status : one of VALID_STATUSES | 'all'
 *   q      : free-text search over fullName/email/code/city/gst/phone
 *   limit  : default 100 (max 500)
 */
export async function listWarehouseInquiriesAdmin({ status = 'all', q = '', limit = 100 } = {}) {
  const db = await getDb()
  await ensureIndexes(db)
  const filter = {}
  if (status && status !== 'all') filter.status = status
  const term = String(q || '').trim()
  if (term) {
    const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [
      { fullName: rx }, { email: rx }, { code: rx },
      { city: rx },     { gst: rx },   { phone: rx },
    ]
  }
  const cap = Math.max(1, Math.min(500, Number(limit) || 100))
  const cursor = db.collection('warehouse_inquiries').find(filter).sort({ createdAt: -1 }).limit(cap)
  const items = (await cursor.toArray()).map(stripDoc)

  // Counts across ALL statuses (ignore search filter for stable pill counts).
  const agg = await db.collection('warehouse_inquiries').aggregate([
    { $group: { _id: '$status', n: { $sum: 1 } } },
  ]).toArray()
  const counts = { all: 0, new: 0, contacted: 0, in_review: 0, onboarded: 0, rejected: 0, on_hold: 0 }
  agg.forEach((row) => { counts[row._id] = row.n; counts.all += row.n })

  // Aggregate SKU totals for a quick KPI card.
  const totals = await db.collection('warehouse_inquiries').aggregate([
    { $group: { _id: null, totalSku: { $sum: '$skuCount' } } },
  ]).toArray()
  return { items, counts, totalSku: totals?.[0]?.totalSku || 0 }
}

export async function getWarehouseInquiryAdmin(id) {
  const db = await getDb()
  const d = await db.collection('warehouse_inquiries').findOne({ id: String(id || '') })
  return d ? stripDoc(d) : null
}

/**
 * Update inquiry status. Records a history entry. Does NOT auto-email the
 * applicant on transitions — warehouse onboarding is a high-touch process,
 * so we leave outreach to the human account manager.
 */
export async function updateWarehouseInquiryStatusAdmin({ id, status, note = '', adminId = null }) {
  if (!id) return { ok: false, error: 'Missing inquiry id.' }
  const next = String(status || '').toLowerCase()
  if (!VALID_STATUSES.has(next)) {
    return { ok: false, error: `Invalid status. Allowed: ${[...VALID_STATUSES].join(', ')}` }
  }
  const db = await getDb()
  const current = await db.collection('warehouse_inquiries').findOne({ id: String(id) })
  if (!current) return { ok: false, error: 'Inquiry not found.' }

  const now = new Date().toISOString()
  const historyEntry = {
    at: now,
    event: `status:${next}`,
    from: current.status,
    to: next,
    by: adminId,
    note: String(note || '').slice(0, 500),
  }
  await db.collection('warehouse_inquiries').updateOne(
    { id: String(id) },
    {
      $set: {
        status: next,
        updatedAt: now,
        reviewedAt: now,
        reviewedBy: adminId,
        reviewNote: historyEntry.note || null,
      },
      $push: { history: historyEntry },
    },
  )

  const updated = await db.collection('warehouse_inquiries').findOne({ id: String(id) })
  return { ok: true, inquiry: stripDoc(updated) }
}

/* ------------------------------------------------------------------ */
/*  Email templates                                                   */
/* ------------------------------------------------------------------ */

function buildInternalEmail(d) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#2563eb,#7c3aed);padding:26px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Procur · Warehouse Lead</div>
      <h1 style="margin:6px 0 0;font-size:22px;">New warehousing inquiry</h1>
      <div style="margin-top:10px;background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:4px 14px;display:inline-block;font-family:monospace;font-size:13px;letter-spacing:1px;">${esc(d.code)}</div>
    </div>
    <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:8px 0;color:#64748b;width:38%;">Business owner</td><td style="padding:8px 0;color:#0f172a;font-weight:600;">${esc(d.fullName)}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Email</td><td style="padding:8px 0;color:#0f172a;border-top:1px solid #f1f5f9;"><a href="mailto:${esc(d.email)}" style="color:#2563eb;">${esc(d.email)}</a></td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Phone</td><td style="padding:8px 0;color:#0f172a;border-top:1px solid #f1f5f9;"><a href="tel:+91${esc(d.phone)}" style="color:#2563eb;">+91 ${esc(d.phone)}</a></td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">GSTIN</td><td style="padding:8px 0;color:#0f172a;border-top:1px solid #f1f5f9;font-family:monospace;">${esc(d.gst)}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Registered city</td><td style="padding:8px 0;color:#0f172a;border-top:1px solid #f1f5f9;">${esc(d.city)}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Approx SKUs</td><td style="padding:8px 0;color:#0f172a;border-top:1px solid #f1f5f9;font-weight:700;">${Number(d.skuCount).toLocaleString('en-IN')}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-top:1px solid #f1f5f9;">Submitted</td><td style="padding:8px 0;color:#0f172a;border-top:1px solid #f1f5f9;">${new Date(d.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} IST</td></tr>
      </table>
      <div style="margin-top:20px;padding:14px 16px;background:#eff6ff;border-left:3px solid #2563eb;border-radius:6px;font-size:13px;">
        <strong>Next step:</strong> Reach out within 4 business hours with a warehouse-slot proposal + Procur Express hyperlocal coverage summary for ${esc(d.city)}.
      </div>
    </div>
    <div style="padding:14px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;text-align:center;">Auto-forwarded from procur.in/warehouse</div>
  </div></body></html>`
}

function buildApplicantEmail(d) {
  const first = (d.fullName || '').split(/\s+/)[0] || 'there'
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#2563eb,#7c3aed);padding:28px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Procur · Warehouse</div>
      <h1 style="margin:6px 0 0;font-size:22px;">We received your inquiry</h1>
    </div>
    <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 12px;">Hi ${esc(first)},</p>
      <p style="margin:0 0 12px;">Thanks for showing interest in <strong>Procur Warehouse & Last-mile Fulfillment</strong>. Our warehousing team has received your submission and will reach out with a personalised slot + pricing proposal within <strong>1 business day</strong>.</p>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:14px 16px;margin:16px 0;">
        <div style="font-size:11px;color:#1e40af;letter-spacing:1px;text-transform:uppercase;font-weight:700;">Your reference code</div>
        <div style="margin-top:4px;font-size:20px;font-weight:800;font-family:monospace;letter-spacing:1px;">${esc(d.code)}</div>
      </div>
      <div style="margin:16px 0;padding:14px 16px;background:#f8fafc;border-radius:12px;">
        <div style="font-size:12px;color:#64748b;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:8px;">Summary of your request</div>
        <div style="font-size:13px;color:#334155;line-height:1.9;">
          <div><strong>${esc(d.fullName)}</strong> · ${esc(d.city)}</div>
          <div>~ ${Number(d.skuCount).toLocaleString('en-IN')} SKUs to warehouse</div>
          <div style="font-family:monospace;font-size:12px;color:#64748b;">GSTIN ${esc(d.gst)}</div>
        </div>
      </div>
      <p style="margin:16px 0 0;color:#64748b;font-size:12px;">Questions? Reply to this email or write to <a href="mailto:hello@procur.in" style="color:#2563eb;">hello@procur.in</a>.</p>
      <p style="margin:8px 0 0;color:#64748b;font-size:12px;">— Team Procur</p>
    </div>
    <div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;text-align:center;">Sent by Procur · procur.in</div>
  </div></body></html>`
}
