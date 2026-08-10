/**
 * Requirements service — retailer-submitted "I want this product" leads.
 *
 * Powers /submit-requirement (public form) + /admin/requirements (dashboard).
 * Stored in the `requirements` collection with a numeric-ish `code` for easy
 * reference in email/WhatsApp threads.
 */
import { randomUUID } from 'crypto'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'
import { sendEmail } from '@/lib/email/resend'

async function db() { return _sharedGetDb() }

const EMAIL_RE  = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE  = /^[+\d][\d\s\-()]{7,20}$/
const GST_RE    = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/

const STATUSES = ['new', 'in_review', 'quoted', 'closed', 'spam']

function validateInput(v) {
  const errors = {}
  const s = (k, min = 2, max = 200) => {
    const val = String(v?.[k] || '').trim()
    if (val.length < min) errors[k] = `${k} must be at least ${min} characters.`
    if (val.length > max) errors[k] = `${k} is too long.`
    return val
  }
  const retailerName    = s('retailerName', 2, 120)
  const productWanted   = s('productWanted', 2, 400)
  const uploadedByName  = s('uploadedByName', 2, 120)

  const gstin = String(v?.gstin || '').trim().toUpperCase()
  if (gstin && !GST_RE.test(gstin)) errors.gstin = 'Please enter a valid 15-character GSTIN (or leave blank).'

  const phone = String(v?.phone || '').trim()
  if (!phone) errors.phone = 'Phone number is required.'
  else if (!PHONE_RE.test(phone)) errors.phone = 'Please enter a valid phone number.'

  const emailRaw = String(v?.email || '').trim().toLowerCase()
  if (emailRaw && !EMAIL_RE.test(emailRaw)) errors.email = 'Please enter a valid email (or leave blank).'

  const targetMrp = Number(v?.targetMrp)
  if (!Number.isFinite(targetMrp) || targetMrp <= 0) errors.targetMrp = 'Target MRP must be a number greater than 0.'

  return { errors, cleaned: { retailerName, productWanted, uploadedByName, gstin, phone, email: emailRaw, targetMrp } }
}

/**
 * Persist a new requirement + email the two configured recipients.
 *
 * @param {Object} input                Raw form input.
 * @param {Object} [meta]
 * @param {string[]} [meta.imageUrls]   R2 URLs (uploaded via the same request).
 * @param {string}   [meta.origin]      Absolute origin so email deep-links work.
 * @param {string}   [meta.ip]          Best-effort remote IP (audit only).
 * @param {string}   [meta.userAgent]   User-Agent string (audit only).
 */
export async function createRequirement(input, meta = {}) {
  const { errors, cleaned } = validateInput(input)
  if (Object.keys(errors).length > 0) {
    return { ok: false, code: 'VALIDATION', errors, error: 'Please fix the highlighted fields.' }
  }
  const dbi = await db()
  const now = new Date()
  const seq = Date.now().toString(36).slice(-6).toUpperCase()
  const doc = {
    id:      randomUUID(),
    code:    `REQ-${seq}`,
    status:  'new',
    ...cleaned,
    images:  Array.isArray(meta.imageUrls) ? meta.imageUrls.slice(0, 5) : [],
    source:  'public_form',
    ip:      meta.ip || null,
    userAgent: meta.userAgent || null,
    createdAt: now,
    updatedAt: now,
  }
  await dbi.collection('requirements').insertOne(doc)

  // Fire-and-forget email so the API responds fast; log the outcome for audit.
  const origin = meta.origin || process.env.NEXT_PUBLIC_BASE_URL || ''
  const to = ['d@procur.in', 'kunal@procur.in']
  const subject = `New requirement ${doc.code} — ${cleaned.productWanted.slice(0, 60)}`
  const html = renderEmail(doc, origin)
  const text = renderEmailText(doc, origin)
  const emailRes = await sendEmail({ to, subject, html, text }).catch((e) => ({ ok: false, error: e?.message }))
  await dbi.collection('requirements').updateOne(
    { id: doc.id },
    { $set: {
        emailSent:   !!emailRes?.ok,
        emailId:     emailRes?.id || null,
        emailError:  emailRes?.ok ? null : (emailRes?.error || null),
      } }
  )

  const { _id, ...safe } = doc
  return { ok: true, requirement: { ...safe, emailSent: !!emailRes?.ok, emailId: emailRes?.id || null } }
}

function renderEmail(req, origin) {
  const adminUrl = origin ? `${origin}/admin/requirements` : '/admin/requirements'
  const imgs = (req.images || []).map((u) => u.startsWith('http') ? u : `${origin}${u}`)
  const imgHtml = imgs.length > 0
    ? `<div style="margin-top:12px;"><div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#64748b;font-weight:700;margin-bottom:6px;">Image(s) uploaded</div>${imgs.map((u) => `<a href="${u}" target="_blank"><img src="${u}" alt="Product" style="max-width:280px;border-radius:12px;border:1px solid #e2e8f0;margin:0 8px 8px 0;"/></a>`).join('')}</div>`
    : ''
  const row = (label, value) => `<tr><td style="padding:8px 12px;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;font-weight:700;">${label}</td><td style="padding:8px 12px;font-size:14px;color:#0f172a;font-weight:600;">${value || '—'}</td></tr>`
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:640px;margin:0 auto;padding:24px;background:#f8fafc;">
      <div style="background:linear-gradient(135deg,#0f172a,#1e40af);color:#fff;border-radius:16px;padding:24px;">
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:2px;opacity:.7;font-weight:600;">Procur · New retailer requirement</div>
        <h1 style="margin:6px 0 4px;font-size:22px;">${req.code}</h1>
        <div style="opacity:.8;font-size:13px;">${new Date(req.createdAt).toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata' })}</div>
      </div>
      <div style="background:#fff;border-radius:16px;margin-top:12px;padding:8px;border:1px solid #e2e8f0;">
        <table style="width:100%;border-collapse:collapse;">
          ${row('Retailer', req.retailerName)}
          ${row('Uploaded by', req.uploadedByName)}
          ${row('Phone',    req.phone)}
          ${row('Email',    req.email)}
          ${row('GSTIN',    req.gstin)}
          ${row('Product wanted', req.productWanted)}
          ${row('Target MRP',     `₹${Number(req.targetMrp).toLocaleString('en-IN')}`)}
        </table>
        <div style="padding:12px;">${imgHtml}</div>
      </div>
      <div style="text-align:center;margin-top:16px;">
        <a href="${adminUrl}" style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:12px 22px;border-radius:12px;font-weight:600;font-size:14px;">Open in Admin →</a>
      </div>
      <div style="text-align:center;margin-top:12px;font-size:11px;color:#64748b;">Auto-generated by Procur. Reply to this email to reach the retailer at ${req.email || 'no email provided'}.</div>
    </div>
  `
}

function renderEmailText(req, origin) {
  return [
    `New retailer requirement — ${req.code}`,
    ``,
    `Retailer:       ${req.retailerName}`,
    `Uploaded by:    ${req.uploadedByName}`,
    `Phone:          ${req.phone}`,
    `Email:          ${req.email || '—'}`,
    `GSTIN:          ${req.gstin || '—'}`,
    `Product wanted: ${req.productWanted}`,
    `Target MRP:     ₹${Number(req.targetMrp).toLocaleString('en-IN')}`,
    ``,
    `Images: ${(req.images || []).length}`,
    ``,
    `Open in admin: ${origin || ''}/admin/requirements`,
  ].join('\n')
}

/* ---------------- Admin queries + status ---------------- */

export async function listRequirements({ q = '', status = 'all', limit = 200 } = {}) {
  const dbi = await db()
  const filter = {}
  if (status && status !== 'all' && STATUSES.includes(status)) filter.status = status
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [
      { code: rx }, { retailerName: rx }, { productWanted: rx }, { phone: rx },
      { email: rx }, { gstin: rx }, { uploadedByName: rx },
    ]
  }
  const rows = await dbi.collection('requirements')
    .find(filter).sort({ createdAt: -1 }).limit(limit).toArray()
  return rows.map(({ _id, ...r }) => r)
}

export async function setRequirementStatus(id, status, adminNote = '') {
  if (!STATUSES.includes(String(status))) {
    return { ok: false, error: `Status must be one of: ${STATUSES.join(', ')}.` }
  }
  const dbi = await db()
  const $set = { status, updatedAt: new Date() }
  if (adminNote) $set.adminNote = String(adminNote).slice(0, 1000)
  const r = await dbi.collection('requirements').findOneAndUpdate(
    { id }, { $set }, { returnDocument: 'after' }
  )
  const doc = r?.value ?? r
  if (!doc || !doc.id) return { ok: false, error: 'Requirement not found.' }
  const { _id, ...safe } = doc
  return { ok: true, requirement: safe }
}
