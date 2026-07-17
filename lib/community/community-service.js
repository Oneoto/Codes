/**
 * Community Member Service
 * ------------------------
 * Handles submissions from the /community registration form.
 *   - Validates + sanitises + stores in `community_members`
 *   - Prevents obvious duplicates by email or phone (24-hour window)
 *   - Fires notification email to D@procur.in and courtesy confirmation to the applicant
 *
 * Kept intentionally consistent with `/lib/warehouse/warehouse-service.js`
 * so the admin/list/status APIs can be added later using the same pattern.
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'
import { sendEmail } from '@/lib/email/resend'

const INTERNAL_INBOX = 'D@procur.in'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

let _ready = false
async function ensureIndexes(db) {
  if (_ready) return
  await Promise.all([
    db.collection('community_members').createIndex({ id: 1 }, { unique: true }),
    db.collection('community_members').createIndex({ email: 1 }),
    db.collection('community_members').createIndex({ phone: 1 }),
    db.collection('community_members').createIndex({ createdAt: -1 }),
    db.collection('community_members').createIndex({ memberType: 1 }),
    db.collection('community_members').createIndex({ primaryInterest: 1 }),
  ])
  _ready = true
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ))
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^[6-9]\d{9}$/

export const MEMBER_TYPES = [
  'Manufacturer', 'Retailer', 'D2C Brand', 'Creator',
  'Warehouse Partner', 'Logistics Partner', 'Industry Professional', 'Student', 'Other',
]

export const PRIMARY_INTERESTS = [
  'Business Connections', 'Manufacturer Connect', 'Retail Growth',
  'Creator and Brand Connect', 'Warehousing and Fulfilment', 'Marketing',
  'Technology and Data', 'Events and Workshops', 'General Community Updates',
]

export const EXPERIENCE_STAGES = [
  'Exploring an Idea', 'Early Stage', 'Growing', 'Established',
  'Industry Professional', 'Student or Learner',
]

export async function createCommunityMember(payload, ctx = {}) {
  const p = payload || {}
  const fullName        = String(p.fullName || '').trim()
  const email           = String(p.email || '').trim().toLowerCase()
  const phoneRaw        = String(p.phone || '').replace(/\D/g, '')
  const phone           = phoneRaw.startsWith('91') && phoneRaw.length === 12 ? phoneRaw.slice(2) : phoneRaw
  const organisation    = String(p.organisation || '').trim().slice(0, 200)
  const city            = String(p.city || '').trim()
  const state           = String(p.state || '').trim()
  const website         = String(p.website || '').trim().slice(0, 300)
  const memberType      = String(p.memberType || '').trim()
  const primaryInterest = String(p.primaryInterest || '').trim()
  const experienceStage = String(p.experienceStage || '').trim()
  const message         = String(p.message || '').trim().slice(0, 2000)
  const consent         = !!p.consent

  const errors = {}
  if (!fullName || fullName.length < 2)      errors.fullName        = 'Please enter your full name.'
  if (!EMAIL_RE.test(email))                 errors.email           = 'Please enter a valid email address.'
  if (!PHONE_RE.test(phone))                 errors.phone           = 'Enter a 10-digit Indian mobile number.'
  if (!city || city.length < 2)              errors.city            = 'Please enter your city.'
  if (!state || state.length < 2)            errors.state           = 'Please enter your state.'
  if (!MEMBER_TYPES.includes(memberType))    errors.memberType      = 'Please select who you are.'
  if (!PRIMARY_INTERESTS.includes(primaryInterest)) errors.primaryInterest = 'Please select a primary interest.'
  if (experienceStage && !EXPERIENCE_STAGES.includes(experienceStage)) errors.experienceStage = 'Invalid stage.'
  if (!consent)                              errors.consent         = 'Consent is required to join the community.'

  if (Object.keys(errors).length) return { ok: false, code: 'VALIDATION', errors }

  const db = await getDb()
  await ensureIndexes(db)

  // Duplicate check within the last 24 hours (same email OR same phone).
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const duplicate = await db.collection('community_members').findOne({
    $or: [{ email }, { phone }],
    createdAt: { $gte: dayAgo },
  })
  if (duplicate) {
    return {
      ok: false, code: 'DUPLICATE',
      error: 'A submission with this email or phone was received recently. Our team will get in touch soon.',
    }
  }

  const now = new Date().toISOString()
  const doc = {
    id: randomUUID(),
    fullName, email, phone, organisation, city, state, website,
    memberType, primaryInterest, experienceStage, message,
    consent: true,
    consentAt: now,
    status: 'new',
    source: 'community_form',
    createdAt: now,
    updatedAt: now,
    ip: ctx?.ip || null,
    userAgent: (ctx?.userAgent || '').slice(0, 300),
  }
  await db.collection('community_members').insertOne(doc)

  // Best-effort email notifications (do not fail the request if provider is down).
  let emailsSent = 0
  try {
    const results = await Promise.allSettled([
      sendEmail({
        to: INTERNAL_INBOX,
        subject: `New Procur Community Registration — ${fullName}`,
        html: buildInternalEmail(doc),
        replyTo: email,
      }),
      sendEmail({
        to: email,
        subject: 'Welcome to the Procur Community',
        html: buildApplicantEmail(doc),
      }),
    ])
    emailsSent = results.filter((r) => r.status === 'fulfilled' && r.value?.ok !== false).length
  } catch { /* swallow */ }

  const { _id, ip, userAgent, ...safe } = doc
  return { ok: true, member: safe, emailsSent }
}

/* ---------- Email templates ---------- */

function row(label, value) {
  return `<tr><td style="padding:8px 0;color:#64748b;width:38%;border-top:1px solid #f1f5f9;">${esc(label)}</td><td style="padding:8px 0;color:#0f172a;border-top:1px solid #f1f5f9;">${value}</td></tr>`
}

function buildInternalEmail(d) {
  const submittedIst = new Date(d.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
  const consentIst   = new Date(d.consentAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
  const website = d.website ? `<a href="${esc(d.website.startsWith('http') ? d.website : 'https://' + d.website)}" style="color:#2563eb;">${esc(d.website)}</a>` : '—'
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#0ea5e9,#7c3aed);padding:26px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Procur · Community</div>
      <h1 style="margin:6px 0 0;font-size:22px;">New Procur Community Registration</h1>
    </div>
    <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr><td style="padding:8px 0;color:#64748b;width:38%;">Full Name</td><td style="padding:8px 0;color:#0f172a;font-weight:600;">${esc(d.fullName)}</td></tr>
        ${row('Email', `<a href="mailto:${esc(d.email)}" style="color:#2563eb;">${esc(d.email)}</a>`)}
        ${row('Phone', `<a href="tel:+91${esc(d.phone)}" style="color:#2563eb;">+91 ${esc(d.phone)}</a>`)}
        ${row('Organisation', esc(d.organisation) || '—')}
        ${row('City / State', `${esc(d.city)}, ${esc(d.state)}`)}
        ${row('Member Type', esc(d.memberType))}
        ${row('Primary Interest', esc(d.primaryInterest))}
        ${row('Experience / Stage', esc(d.experienceStage) || '—')}
        ${row('Website / LinkedIn', website)}
        ${row('Message', `<div style="white-space:pre-wrap;">${esc(d.message) || '—'}</div>`)}
        ${row('Consent Timestamp', esc(consentIst) + ' IST')}
        ${row('Submitted', esc(submittedIst) + ' IST')}
      </table>
    </div>
    <div style="padding:14px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;text-align:center;">Auto-forwarded from procur.in/community</div>
  </div></body></html>`
}

function buildApplicantEmail(d) {
  const first = (d.fullName || '').split(/\s+/)[0] || 'there'
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#0ea5e9,#7c3aed);padding:28px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Procur · Community</div>
      <h1 style="margin:6px 0 0;font-size:22px;">Welcome to the Procur Community</h1>
    </div>
    <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 12px;">Hi ${esc(first)},</p>
      <p style="margin:0 0 12px;">Thank you for introducing yourself to the <strong>Procur Community</strong>. Our team will review your details and share relevant community updates and opportunities.</p>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:14px 16px;margin:16px 0;font-size:13px;">
        You told us you’re interested in <strong>${esc(d.primaryInterest)}</strong> as a <strong>${esc(d.memberType)}</strong>.
      </div>
      <p style="margin:16px 0 0;color:#64748b;font-size:12px;">Questions? Reply to this email or write to <a href="mailto:D@procur.in" style="color:#2563eb;">D@procur.in</a>.</p>
      <p style="margin:8px 0 0;color:#64748b;font-size:12px;">— Team Procur</p>
    </div>
    <div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;text-align:center;">Sent by Procur · procur.in</div>
  </div></body></html>`
}
