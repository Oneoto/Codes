/**
 * Token Revocation Service
 * ------------------------
 * SEC: previously, JWTs remained valid on the server until their `exp` claim
 * even after "logout" cleared cookies — so a stolen access token could be
 * replayed. This module gives us server-side revocation:
 *
 *  1. **Per-token denylist** — every issued JWT carries a `jti` (uuid). On
 *     logout we insert { jti, expiresAt } into `token_denylist`. A TTL index
 *     auto-purges rows once past `expiresAt` (no manual GC needed).
 *
 *  2. **User-level cutoff** — for events that must invalidate ALL of a user's
 *     outstanding tokens at once (password reset, role change, admin
 *     "force logout"), we bump `users.tokensRevokedAt`. Session checks then
 *     ensure `token.iat > user.tokensRevokedAt`. This avoids having to
 *     denylist every outstanding jti — one write invalidates the fleet.
 *
 * `isTokenRevoked(payload)` combines both checks and is called by every
 * session validator.
 */
import { MongoClient } from 'mongodb'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

let _ready = false
async function ensureIndexes(db) {
  if (_ready) return
  await Promise.all([
    db.collection('token_denylist').createIndex({ jti: 1 }, { unique: true }),
    // TTL — Mongo purges the row once `expiresAt` is in the past.
    db.collection('token_denylist').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('token_denylist').createIndex({ userId: 1 }),
  ])
  _ready = true
}

/**
 * Add a single token to the denylist (used on logout for both AT and RT).
 *   payload : verified JWT payload (must contain `jti`, `sub`, `exp`)
 *   reason  : short label — 'logout' | 'admin_revoke' | 'compromise'
 */
export async function revokeToken(payload, reason = 'logout') {
  if (!payload || !payload.jti || !payload.exp) return { ok: false, reason: 'no_jti' }
  const db = await getDb()
  await ensureIndexes(db)
  const expiresAt = new Date(payload.exp * 1000)
  try {
    await db.collection('token_denylist').updateOne(
      { jti: payload.jti },
      {
        $set: {
          jti: payload.jti,
          userId: payload.sub || null,
          expiresAt,
          reason,
          revokedAt: new Date(),
        },
      },
      { upsert: true },
    )
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e?.message || 'denylist_write_failed' }
  }
}

/**
 * Revoke EVERY outstanding token for a user in O(1) — by advancing the
 * per-user cutoff timestamp. Cheap: one $set on the user doc.
 *
 * Used by:
 *   - Password reset (already integrated in password-reset-service via the
 *     users.updatedAt bump — this call makes the intent explicit and precise).
 *   - Admin "force logout".
 *   - Future role changes.
 */
export async function revokeAllTokensForUser(userId, reason = 'password_reset') {
  if (!userId) return { ok: false, reason: 'missing_user' }
  const db = await getDb()
  const now = new Date()
  await db.collection('users').updateOne(
    { id: userId },
    { $set: { tokensRevokedAt: now, tokensRevokedReason: reason } },
  )
  return { ok: true, at: now }
}

/**
 * Central revocation check called from getSessionFromCookies + admin variants.
 * Returns true if the token is revoked and must be rejected.
 *
 * @param {object} payload   verified JWT payload
 * @param {object|null} user OPTIONAL — the user doc for tokensRevokedAt check
 *                           (pass null if the caller doesn't have it, and we'll
 *                           skip the user-level check — the per-jti denylist
 *                           still runs).
 */
export async function isTokenRevoked(payload, user = null) {
  if (!payload) return true

  // User-level cutoff check.
  if (user && user.tokensRevokedAt) {
    const cutoff = Math.floor(new Date(user.tokensRevokedAt).getTime() / 1000)
    if ((payload.iat || 0) <= cutoff) return true
  }

  // Per-jti denylist. If the JWT was minted before we started adding `jti`s,
  // skip this check gracefully.
  if (!payload.jti) return false
  const db = await getDb()
  await ensureIndexes(db)
  const hit = await db.collection('token_denylist').findOne(
    { jti: payload.jti },
    { projection: { _id: 1 } },
  )
  return !!hit
}
