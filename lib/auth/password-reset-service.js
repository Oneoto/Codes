/**
 * Password Reset Service
 * ----------------------
 * Handles the "Forgot Password" flow.
 *
 * Security design
 *  - Token: 32 random bytes (256 bits) hex-encoded. Sent in email link ONLY.
 *  - We NEVER store the raw token in the DB — only its SHA-256 hash. This
 *    means even a DB dump doesn't leak reset tokens.
 *  - TTL: 60 minutes. Enforced both server-side (expiresAt check) and via a
 *    MongoDB TTL index so old rows are auto-purged.
 *  - Single-use: `usedAt` is set on consume. Any subsequent attempt with the
 *    same link fails.
 *  - Enumeration-safe: the create endpoint ALWAYS returns "ok" whether the
 *    email exists or not. No user-existence oracle.
 *  - On successful reset, we invalidate any other pending tokens for the
 *    same user AND clear login-attempt lockouts for that identifier.
 */
import { MongoClient } from 'mongodb'
import { randomUUID, randomBytes, createHash, timingSafeEqual } from 'crypto'
import { hashPassword } from './password'
import { sendEmail } from '@/lib/email/resend'

const TOKEN_TTL_MINUTES = 60

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

let _ready = false
async function ensureIndexes(db) {
  if (_ready) return
  await Promise.all([
    // Fast lookup by hashed token.
    db.collection('password_resets').createIndex({ tokenHash: 1 }, { unique: true }),
    // TTL cleanup — Mongo will purge documents past expiresAt automatically.
    db.collection('password_resets').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    // Look up all outstanding tokens for a user (used to invalidate siblings).
    db.collection('password_resets').createIndex({ userId: 1 }),
  ])
  _ready = true
}

function sha256hex(input) {
  return createHash('sha256').update(String(input)).digest('hex')
}

function normalizeEmail(email) {
  return String(email || '').toLowerCase().trim()
}

/**
 * Create a password reset token if the email maps to an active credentials
 * user. Always resolves with { ok: true } so callers cannot enumerate.
 *
 * @param {string} email
 * @param {object} ctx { ip, userAgent } — used inside the email for the
 *                     "Was this you?" security note.
 */
export async function createPasswordResetToken(email, ctx = {}) {
  const normEmail = normalizeEmail(email)
  if (!normEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) {
    // Still return success to avoid leaking whether an email is valid or
    // registered, but skip all the side-effects.
    return { ok: true }
  }

  const db = await getDb()
  await ensureIndexes(db)

  const user = await db.collection('users').findOne({ email: normEmail })

  // If the user doesn't exist, or the account is an OAuth-only account with
  // no password to reset, silently no-op.
  if (!user || !user.password_hash) return { ok: true }

  // Generate a fresh token; hash it for storage.
  const rawToken = randomBytes(32).toString('hex')  // 64 hex chars
  const tokenHash = sha256hex(rawToken)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + TOKEN_TTL_MINUTES * 60_000)

  await db.collection('password_resets').insertOne({
    id: randomUUID(),
    tokenHash,
    userId: user.id,
    email: normEmail,
    createdAt: now,
    expiresAt,
    usedAt: null,
    ip: ctx?.ip || null,
    userAgent: (ctx?.userAgent || '').slice(0, 300),
  })

  // Build the reset link. NEXT_PUBLIC_BASE_URL is the canonical origin.
  const origin = process.env.NEXT_PUBLIC_BASE_URL || 'https://procur.in'
  const resetUrl = `${origin.replace(/\/+$/, '')}/reset-password?token=${rawToken}`

  // Fire the email but don't fail the caller if it bounces — we still show
  // the generic success message to preserve enumeration-safety.
  try {
    await sendEmail({
      to: normEmail,
      subject: 'Reset your Procur password',
      html: buildResetEmail({ user, resetUrl, expiresAt, ip: ctx?.ip, userAgent: ctx?.userAgent }),
    })
  } catch (e) {
    // Swallow — logged by the email lib.
  }

  return { ok: true, __devToken: process.env.NODE_ENV === 'development' ? rawToken : undefined }
}

/**
 * Consume a token: validate + rotate password + invalidate other tokens.
 * Returns { ok: true, userId } on success, { ok: false, code, error } otherwise.
 */
export async function consumePasswordResetToken(rawToken, newPassword) {
  const token = String(rawToken || '')
  const password = String(newPassword || '')

  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    return { ok: false, code: 'INVALID_TOKEN', error: 'This reset link is invalid.' }
  }
  if (password.length < 8) {
    return { ok: false, code: 'WEAK_PASSWORD', error: 'Password must be at least 8 characters.' }
  }
  if (password.length > 200) {
    return { ok: false, code: 'INVALID_PASSWORD', error: 'Password is too long.' }
  }

  const db = await getDb()
  await ensureIndexes(db)

  const tokenHash = sha256hex(token)
  const now = new Date()

  const record = await db.collection('password_resets').findOne({ tokenHash })
  if (!record) return { ok: false, code: 'INVALID_TOKEN', error: 'This reset link is invalid or has already been used.' }
  if (record.usedAt) return { ok: false, code: 'USED', error: 'This reset link has already been used. Request a new one.' }
  if (new Date(record.expiresAt).getTime() <= now.getTime()) {
    return { ok: false, code: 'EXPIRED', error: 'This reset link has expired. Please request a new one.' }
  }

  const user = await db.collection('users').findOne({ id: record.userId })
  if (!user) return { ok: false, code: 'INVALID_TOKEN', error: 'This reset link is no longer valid.' }

  const password_hash = await hashPassword(password)

  // Update user's password.
  await db.collection('users').updateOne(
    { id: user.id },
    { $set: { password_hash, updatedAt: new Date() } },
  )

  // Mark this token used + invalidate every other outstanding token for the
  // same user. Prevents a stolen token from being reused after reset.
  await db.collection('password_resets').updateOne(
    { tokenHash },
    { $set: { usedAt: now } },
  )
  await db.collection('password_resets').updateMany(
    { userId: user.id, usedAt: null, tokenHash: { $ne: tokenHash } },
    { $set: { usedAt: now, invalidatedBy: 'sibling_reset' } },
  )

  // Clear login-attempt lockouts so the user can log in with the new
  // password even if they'd previously been locked out.
  try {
    await db.collection('login_attempts').deleteMany({
      identifier: { $in: [`id:${user.email}`, `admin:${user.username || ''}`] },
    })
  } catch (e) { /* non-critical */ }

  // SEC: revoke every JWT that was issued to this user BEFORE the reset. Any
  // attacker still holding a valid signed access token now gets rejected on
  // the next API call (server-side check in getSessionFromCookies).
  try {
    const { revokeAllTokensForUser } = await import('./token-revocation')
    await revokeAllTokensForUser(user.id, 'password_reset')
  } catch (e) { /* non-critical, DB update below still stands */ }

  // Send confirmation email — this one is a security-critical notice: the
  // account owner should see it even if the attacker triggered the reset.
  try {
    await sendEmail({
      to: user.email,
      subject: 'Your Procur password was changed',
      html: buildConfirmationEmail({ user, ip: null }),
    })
  } catch (e) {
    // Non-critical.
  }

  return { ok: true, userId: user.id, email: user.email, role: user.role }
}

/**
 * Non-destructive check: does the token exist, not expired, not used?
 * Used by /reset-password page to show a nice error before the user types.
 */
export async function verifyPasswordResetToken(rawToken) {
  const token = String(rawToken || '')
  if (!/^[a-f0-9]{64}$/.test(token)) return { ok: false, code: 'INVALID_TOKEN' }
  const db = await getDb()
  await ensureIndexes(db)
  const rec = await db.collection('password_resets').findOne({ tokenHash: sha256hex(token) })
  if (!rec) return { ok: false, code: 'INVALID_TOKEN' }
  if (rec.usedAt) return { ok: false, code: 'USED' }
  if (new Date(rec.expiresAt).getTime() <= Date.now()) return { ok: false, code: 'EXPIRED' }
  return { ok: true, email: rec.email }
}

/* ------------------------------------------------------------------ */
/*  Email templates                                                   */
/* ------------------------------------------------------------------ */

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
))

function buildResetEmail({ user, resetUrl, expiresAt, ip, userAgent }) {
  const firstName = (user.name || user.email || '').split(/[@\s]/)[0]
  const expires = new Date(expiresAt).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
  })
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#2563eb,#1e40af);padding:28px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Procur \u00b7 Account Security</div>
      <h1 style="margin:6px 0 0;font-size:22px;">Reset your password</h1>
    </div>
    <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 12px;">Hi ${esc(firstName)},</p>
      <p style="margin:0 0 12px;">We received a request to reset your Procur password. Click the button below to choose a new one \u2014 this link is valid until <strong>${esc(expires)} IST</strong>.</p>
      <div style="text-align:center;margin:22px 0;">
        <a href="${esc(resetUrl)}"
           style="display:inline-block;background:#2563eb;color:#fff;padding:13px 28px;border-radius:999px;text-decoration:none;font-weight:700;font-size:14px;box-shadow:0 4px 12px rgba(37,99,235,.35);">
          Reset password
        </a>
      </div>
      <p style="margin:12px 0;font-size:13px;color:#64748b;">Or paste this link in your browser:<br/><span style="font-family:monospace;word-break:break-all;color:#334155;">${esc(resetUrl)}</span></p>
      <div style="margin-top:22px;padding:12px 14px;background:#f8fafc;border-left:3px solid #ef4444;border-radius:6px;font-size:13px;color:#334155;">
        <strong>Didn\u2019t request this?</strong> You can safely ignore this email. Your password won\u2019t change unless you click the link above and set a new one.
      </div>
      ${ip ? `<p style="margin:18px 0 0;font-size:12px;color:#94a3b8;">Requested from IP: ${esc(ip)}</p>` : ''}
      <p style="margin:8px 0 0;color:#64748b;font-size:12px;">\u2014 The Procur Team</p>
    </div>
    <div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;text-align:center;">Sent by Procur \u00b7 procur.in</div>
  </div></body></html>`
}

function buildConfirmationEmail({ user }) {
  const firstName = (user.name || user.email || '').split(/[@\s]/)[0]
  return `<!doctype html><html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#059669,#047857);padding:28px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.85;font-weight:700;">Procur \u00b7 Account Security</div>
      <h1 style="margin:6px 0 0;font-size:22px;">Password changed successfully</h1>
    </div>
    <div style="padding:24px 28px;color:#334155;font-size:14px;line-height:1.6;">
      <p style="margin:0 0 12px;">Hi ${esc(firstName)},</p>
      <p style="margin:0 0 12px;">This is a confirmation that the password for your Procur account was just changed. You can log in with your new password immediately.</p>
      <div style="margin-top:18px;padding:12px 14px;background:#fff1f2;border-left:3px solid #ef4444;border-radius:6px;font-size:13px;color:#334155;">
        <strong>Didn\u2019t make this change?</strong> Please contact us right away at <a href="mailto:hello@procur.in" style="color:#dc2626;">hello@procur.in</a> \u2014 your account may be at risk.
      </div>
      <p style="margin:18px 0 0;color:#64748b;font-size:12px;">\u2014 The Procur Team</p>
    </div>
    <div style="padding:16px 28px;background:#f8fafc;color:#94a3b8;font-size:11px;text-align:center;">Sent by Procur \u00b7 procur.in</div>
  </div></body></html>`
}
