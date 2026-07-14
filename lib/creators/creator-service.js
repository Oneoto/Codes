/**
 * Creator Connect Service
 * -----------------------
 * Manages creator registration submissions from the /creator-connect landing
 * page.  Every creator profile lands in the `creators` collection with
 * status='pending_review'; the ops team is emailed a summary; the creator
 * gets a friendly confirmation.
 *
 * Design notes
 *  - We do NOT auto-create a `users` row for a creator on submit — approval
 *    is a manual admin step (future admin/creators panel). The creator
 *    profile stays in its own collection so we can attach richer fields
 *    without polluting the auth model.
 *  - `creatorId` is a UUID; a short human-friendly code (CR-XXXXXX) is also
 *    generated so ops can reference the profile easily.
 *  - Payload validation happens here too (Zod is the frontend guard; server
 *    still re-validates to prevent tampering).
 */
import { MongoClient } from 'mongodb'
import { randomUUID, randomBytes } from 'crypto'
import { sendEmail } from '@/lib/email/resend'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const OPS_EMAIL = process.env.CREATOR_OPS_EMAIL || 'hello@procur.in'

const PLATFORMS  = new Set(['instagram', 'youtube', 'facebook', 'linkedin', 'other'])
const CATEGORIES = new Set([
  'instagram_creator', 'youtube_creator', 'ugc_creator', 'fashion_influencer',
  'sneaker_reviewer', 'product_photographer', 'videographer', 'lifestyle_creator',
  'micro_influencer', 'regional_creator', 'other',
])

const trim = (v, max = 400) => String(v == null ? '' : v).trim().slice(0, max)
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
))
const stripDoc = (d) => { if (!d) return null; const { _id, ...r } = d; return r }

function makeCreatorCode() {
  return 'CR-' + randomBytes(3).toString('hex').toUpperCase()  // e.g. CR-A9F31C
}

/* ------------------------------------------------------------------ */
/*  Validation                                                        */
/* ------------------------------------------------------------------ */

function validate(input) {
  const errors = {}
  const push = (k, m) => { errors[k] = m }
  const fullName = trim(input.fullName, 120)
  if (fullName.length < 2) push('fullName', 'Please enter your full name.')
  const email = trim(input.email, 200).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) push('email', 'Enter a valid email address.')
  const phone = String(input.phone || '').replace(/\D/g, '').slice(-10)
  if (phone.length !== 10) push('phone', 'Enter a 10-digit mobile number.')
  const city = trim(input.city, 80);   if (!city)  push('city',  'City is required.')
  const state = trim(input.state, 80); if (!state) push('state', 'State is required.')

  const primaryPlatform = String(input.primaryPlatform || '').toLowerCase()
  if (!PLATFORMS.has(primaryPlatform)) push('primaryPlatform', 'Choose a valid primary platform.')
  const profileUrl = trim(input.profileUrl, 300)
  if (!/^https?:\/\//i.test(profileUrl)) push('profileUrl', 'Provide a full profile URL starting with https://')

  const followers = Number(input.followers || 0)
  if (!(followers >= 0)) push('followers', 'Followers must be zero or more.')
  const category = String(input.contentCategory || '').toLowerCase()
  if (!CATEGORIES.has(category)) push('contentCategory', 'Pick a content category.')

  if (input.aboutYou && String(input.aboutYou).trim().length < 40) {
    push('aboutYou', 'Please write at least a couple of sentences (min 40 chars).')
  }
  if (!input.confirmAccurate) push('confirmAccurate', 'You must confirm the information is accurate.')
  if (!input.acceptTerms)     push('acceptTerms',     'Please accept the Terms & Privacy Policy.')

  return { ok: Object.keys(errors).length === 0, errors, normalized: {
    fullName, email, phone, city, state,
    dob: trim(input.dob, 20) || null,
    primaryPlatform,
    profileUrl,
    followers,
    monthlyReach:    Number(input.monthlyReach || 0),
    engagementRate:  Math.max(0, Math.min(100, Number(input.engagementRate || 0))),
    contentLanguage: trim(input.contentLanguage, 60) || 'English',
    contentCategory: category,
    yearsExperience: Math.max(0, Number(input.yearsExperience || 0)),
    portfolioUrls:   Array.isArray(input.portfolioUrls) ? input.portfolioUrls.slice(0, 10) : [],
    mediaKitUrl:     trim(input.mediaKitUrl, 400) || null,
    previousBrands:  trim(input.previousBrands, 800),
    portfolioWebsite: trim(input.portfolioWebsite, 300),
    aboutYou: trim(input.aboutYou, 2000),
  } }
}

/* ------------------------------------------------------------------ */
/*  Public API                                                        */
/* ------------------------------------------------------------------ */

/**
 * Register a new creator profile.
 * @param {object} input   Raw request body.
 * @param {object} ctx     Optional { session } — set if the visitor is logged in.
 */
export async function createCreatorRegistration(input, ctx = {}) {
  const v = validate(input || {})
  if (!v.ok) {
    return { ok: false, code: 'VALIDATION', errors: v.errors, error: 'Please fix the highlighted fields.' }
  }
  const db = await getDb()
  await db.collection('creators').createIndex({ email: 1 }, { unique: true }).catch(() => {})
  await db.collection('creators').createIndex({ code: 1 }, { unique: true, sparse: true }).catch(() => {})

  const existing = await db.collection('creators').findOne({ email: v.normalized.email })
  if (existing) {
    return { ok: false, code: 'DUPLICATE', error: 'A creator profile already exists for this email. Our team will get back to you soon.' }
  }

  const now = new Date().toISOString()
  const id = randomUUID()
  // Try up to 3 times to avoid a rare code collision.
  let code = makeCreatorCode()
  for (let i = 0; i < 3; i++) {
    const clash = await db.collection('creators').findOne({ code })
    if (!clash) break
    code = makeCreatorCode()
  }

  const doc = {
    id,
    code,
    status: 'pending_review',
    ...v.normalized,
    source: 'creator-connect-landing',
    submittedBy: ctx?.session?.userId || null,
    submittedFrom: ctx?.ip || null,
    createdAt: now,
    updatedAt: now,
    history: [{ at: now, event: 'submitted', by: ctx?.session?.userId || null }],
  }
  await db.collection('creators').insertOne(doc)

  // Fire-and-mostly-forget email side-effects. We report their status but
  // don't fail the API if Resend blips.
  const emails = await Promise.all([
    sendEmail({
      to: v.normalized.email,
      subject: `Welcome to Procur Creator Connect · ${code}`,
      html: buildCreatorEmail(doc),
    }).catch((e) => ({ ok: false, error: e?.message || 'send failed' })),
    sendEmail({
      to: OPS_EMAIL,
      subject: `[Creator] New application · ${code} · ${v.normalized.fullName}`,
      html: buildOpsEmail(doc),
    }).catch((e) => ({ ok: false, error: e?.message || 'send failed' })),
  ])

  return {
    ok: true,
    creator: {
      id: doc.id,
      code: doc.code,
      status: doc.status,
      fullName: doc.fullName,
      email: doc.email,
    },
    emails: { creator: emails[0], ops: emails[1] },
  }
}

export async function getCreatorByCode(code) {
  const db = await getDb()
  const d = await db.collection('creators').findOne({ code: String(code || '').toUpperCase() })
  return d ? stripDoc(d) : null
}

/* ------------------------------------------------------------------ */
/*  Admin API                                                         */
/* ------------------------------------------------------------------ */

const VALID_STATUSES = new Set(['pending_review', 'approved', 'rejected', 'on_hold'])

/**
 * List creator submissions for the admin dashboard.
 * @param {object} opts
 *   - status : one of 'pending_review'|'approved'|'rejected'|'on_hold'|'all'
 *   - q      : free-text search over name/email/code/city
 *   - limit  : default 100 (max 500)
 */
export async function listCreatorsAdmin({ status = 'all', q = '', limit = 100 } = {}) {
  const db = await getDb()
  const filter = {}
  if (status && status !== 'all') filter.status = status
  const term = String(q || '').trim()
  if (term) {
    const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [
      { fullName: rx }, { email: rx }, { code: rx }, { city: rx }, { state: rx }, { phone: rx },
    ]
  }
  const cap = Math.max(1, Math.min(500, Number(limit) || 100))
  const cursor = db.collection('creators').find(filter).sort({ createdAt: -1 }).limit(cap)
  const items = (await cursor.toArray()).map(stripDoc)

  // Aggregate counts across ALL statuses for the tab pills (ignore search filter
  // so the pill counts stay stable while the user types).
  const agg = await db.collection('creators').aggregate([
    { $group: { _id: '$status', n: { $sum: 1 } } },
  ]).toArray()
  const counts = { all: 0, pending_review: 0, approved: 0, rejected: 0, on_hold: 0 }
  agg.forEach((row) => { counts[row._id] = row.n; counts.all += row.n })

  return { items, counts }
}

export async function getCreatorAdmin(id) {
  const db = await getDb()
  const d = await db.collection('creators').findOne({ id: String(id || '') })
  return d ? stripDoc(d) : null
}

/**
 * Approve / reject / put on hold. Records history + sends email on
 * approve|reject transitions. Idempotent — a no-op transition still bumps
 * updatedAt so admins can see when they last touched the record.
 */
export async function updateCreatorStatusAdmin({ id, status, note = '', adminId = null }) {
  if (!id) return { ok: false, error: 'Missing creator id.' }
  const next = String(status || '').toLowerCase()
  if (!VALID_STATUSES.has(next)) {
    return { ok: false, error: `Invalid status. Allowed: ${[...VALID_STATUSES].join(', ')}` }
  }
  const db = await getDb()
  const current = await db.collection('creators').findOne({ id: String(id) })
  if (!current) return { ok: false, error: 'Creator not found.' }

  const now = new Date().toISOString()
  const historyEntry = {
    at: now,
    event: `status:${next}`,
    from: current.status,
    to: next,
    by: adminId,
    note: String(note || '').slice(0, 500),
  }
  await db.collection('creators').updateOne(
    { id: String(id) },
    {
      $set: { status: next, updatedAt: now, reviewedAt: now, reviewedBy: adminId, reviewNote: historyEntry.note || null },
      $push: { history: historyEntry },
    },
  )

  // Fire creator-facing email on approve/reject (skip if nothing changed).
  let emailResult = { ok: true, skipped: true }
  if (current.status !== next && (next === 'approved' || next === 'rejected')) {
    try {
      emailResult = await sendEmail({
        to: current.email,
        subject: next === 'approved'
          ? `You're in! Procur Creator Connect · ${current.code}`
          : `Update on your Creator Connect application · ${current.code}`,
        html: buildDecisionEmail({ ...current, status: next, reviewNote: historyEntry.note }),
      })
    } catch (e) { emailResult = { ok: false, error: e?.message || 'send failed' } }
  }

  const updated = await db.collection('creators').findOne({ id: String(id) })
  return { ok: true, creator: stripDoc(updated), email: emailResult }
}

/* ------------------------------------------------------------------ */
/*  Decision email                                                    */
/* ------------------------------------------------------------------ */

function buildDecisionEmail(c) {
  const approved = c.status === 'approved'
  const accent = approved ? '#059669' : '#dc2626'
  const gradient = approved
    ? 'linear-gradient(135deg,#059669,#047857)'
    : 'linear-gradient(135deg,#dc2626,#991b1b)'
  const title = approved ? 'You\u2019re verified!' : 'Application update'
  const intro = approved
    ? 'Great news \u2014 our team has reviewed your profile and you\u2019re now a <strong>verified Procur Creator</strong>. You\u2019ll start receiving campaign invitations that match your niche.'
    : 'Thanks for taking the time to apply to Procur Creator Connect. After reviewing your profile, we\u2019re unable to move forward at this time. Keep creating \u2014 you\u2019re welcome to re-apply in 60 days once your portfolio grows.'
  const cta = approved
    ? `<a href="https://procur.in/creator-connect" style="display:inline-block;margin-top:14px;background:${accent};color:#fff;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:700;font-size:14px;">Explore Creator Hub</a>`
    : ''
  const reviewNote = c.reviewNote
    ? `<div style="margin-top:14px;padding:12px 14px;background:#f8fafc;border-left:3px solid ${accent};border-radius:6px;font-size:13px;color:#334155;"><strong>Note from our team:</strong><br/>${esc(c.reviewNote)}</div>`
    : ''

  return `<!doctype html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:${gradient};padding:28px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Procur \u00b7 Creator Connect</div>
      <h1 style="margin:6px 0 0;font-size:22px;">${title}</h1>
    </div>
    <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 12px;">Hi ${esc(c.fullName.split(' ')[0])},</p>
      <p style="margin:0 0 12px;">${intro}</p>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:14px 16px;margin:16px 0;">
        <div style="font-size:11px;color:#1e40af;letter-spacing:1px;text-transform:uppercase;font-weight:700;">Your Creator ID</div>
        <div style="margin-top:4px;font-size:20px;font-weight:800;font-family:monospace;letter-spacing:1px;">${esc(c.code)}</div>
      </div>
      ${reviewNote}
      ${cta}
      <p style="margin:20px 0 0;color:#64748b;font-size:12px;">\u2014 The Procur Creator Success Team</p>
    </div>
    <div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;text-align:center;">Sent by Procur \u00b7 procur.in</div>
  </div></body></html>`
}

/* ------------------------------------------------------------------ */
/*  Email templates                                                   */
/* ------------------------------------------------------------------ */

function buildCreatorEmail(c) {
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#2563eb,#1e40af);padding:28px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Procur · Creator Connect</div>
      <h1 style="margin:6px 0 0;font-size:22px;">Welcome aboard, ${esc(c.fullName.split(' ')[0])}!</h1>
      <div style="margin-top:8px;font-size:13px;opacity:0.95;">Your application is now with our team.</div>
    </div>
    <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 12px;">Thanks for applying to <strong>Procur Creator Connect</strong>. We received your profile and our creator success team will review it within <strong>2–3 business days</strong>.</p>
      <div style="background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;padding:14px 16px;margin:16px 0;">
        <div style="font-size:11px;color:#1e40af;letter-spacing:1px;text-transform:uppercase;font-weight:700;">Your Creator ID</div>
        <div style="margin-top:4px;font-size:20px;font-weight:800;font-family:monospace;letter-spacing:1px;">${esc(c.code)}</div>
        <div style="margin-top:6px;font-size:12px;color:#475569;">Keep this handy — you can quote it when reaching out to our team.</div>
      </div>
      <p style="margin:12px 0;">While you wait, here's what to expect next:</p>
      <ol style="margin:0 0 12px;padding-left:20px;">
        <li>Our team verifies your profile and portfolio.</li>
        <li>You get access to brand campaign invitations.</li>
        <li>Approved creators receive early product drops.</li>
      </ol>
      <p style="margin:16px 0 0;">Questions? Just reply to this email.</p>
      <p style="margin:8px 0 0;color:#64748b;font-size:12px;">— The Procur Creator Success Team</p>
    </div>
    <div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;text-align:center;">Sent by Procur · procur.in</div>
  </div></body></html>`
}

function buildOpsEmail(c) {
  const rows = [
    ['Creator ID',      c.code],
    ['Name',            c.fullName],
    ['Email',           c.email],
    ['Phone',           '+91 ' + c.phone],
    ['City · State',    `${c.city}, ${c.state}`],
    ['Primary Platform', c.primaryPlatform],
    ['Profile URL',     c.profileUrl],
    ['Followers',       Number(c.followers || 0).toLocaleString('en-IN')],
    ['Monthly Reach',   Number(c.monthlyReach || 0).toLocaleString('en-IN')],
    ['Engagement Rate', c.engagementRate + '%'],
    ['Language',        c.contentLanguage],
    ['Category',        c.contentCategory],
    ['Experience',      c.yearsExperience + ' yrs'],
    ['Portfolio URL',   c.portfolioWebsite || '—'],
    ['Media kit',       c.mediaKitUrl || '—'],
  ]
  const tr = rows.map(([k, v]) => `<tr><td style="padding:8px 10px;color:#64748b;border-bottom:1px solid #e2e8f0;width:170px;">${esc(k)}</td><td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${esc(v)}</td></tr>`).join('')

  return `<div style="font-family:-apple-system,sans-serif;max-width:640px;margin:0 auto;padding:20px;">
    <h2 style="margin:0 0 12px;">New Creator Application · <span style="font-family:monospace;">${esc(c.code)}</span></h2>
    <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;">${tr}</table>
    ${c.previousBrands ? `<p style="margin-top:16px;"><strong>Previous brands:</strong><br/>${esc(c.previousBrands).replace(/\n/g, '<br/>')}</p>` : ''}
    ${c.aboutYou       ? `<p style="margin-top:16px;"><strong>Pitch:</strong><br/>${esc(c.aboutYou).replace(/\n/g, '<br/>')}</p>` : ''}
    ${(c.portfolioUrls && c.portfolioUrls.length) ? `<p style="margin-top:16px;"><strong>Portfolio files:</strong><br/>${c.portfolioUrls.map((u) => `<a href="${esc(u)}" style="color:#2563eb;">${esc(u)}</a>`).join('<br/>')}</p>` : ''}
    <p style="margin-top:16px;color:#64748b;font-size:12px;">Received ${new Date(c.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST</p>
  </div>`
}
