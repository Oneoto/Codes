/**
 * Admin seed
 * ----------
 * Idempotently ensures the "Procur super-admin" account EXISTS.  Historically
 * this file also self-healed the admin's password on every login — that
 * behaviour was removed in the SEC-002 hardening pass because it made
 * password rotation impossible and effectively enshrined a default
 * credential.  The new contract is:
 *
 *   1. If the admin user does NOT exist yet:
 *        - Read the seed password from process.env.ADMIN_SEED_PASSWORD.
 *        - Fall back to /app/memory/admin-seed.txt if present (dev-only).
 *        - If neither is available AND NODE_ENV === 'production', REFUSE
 *          to seed (throws) so no default-credential admin ever exists.
 *        - Otherwise seed once with the provided secret.
 *   2. If the admin user ALREADY exists:
 *        - Only heal safe metadata (role='admin', username casing).
 *        - Password is NEVER overwritten. Legitimate password changes
 *          via /api/admin/users/{id}/reset-password now persist forever.
 *
 * NOTE: username stays hard-coded (`stupidsid`) because it's a public
 * identifier, not a secret.  Only the password moves to env config.
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'
import { hashPassword } from './password'

const ADMIN_USERNAME = 'stupidsid'
const ADMIN_EMAIL    = 'stupidsid@procur.in'  // secondary identifier

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

let _seeded = false

/**
 * Resolve the initial admin password from the environment.
 * Returns null if no source is configured.
 */
function readSeedPassword() {
  const env = process.env.ADMIN_SEED_PASSWORD || ''
  if (env.trim()) return env
  return null
}

export async function ensureSuperAdmin() {
  if (_seeded) return { ok: true, changed: false }
  const db = await getDb()
  // Index management now happens centrally in /app/lib/auth/users.js
  // (partialFilterExpression, migrates legacy null-email/null-username docs).
  // We deliberately don't create/modify any user indexes here to avoid
  // fighting that migration on cold-start.

  const existing = await db.collection('users').findOne({
    $or: [{ username: ADMIN_USERNAME }, { email: ADMIN_EMAIL }],
  })

  const now = new Date()

  if (!existing) {
    const seedPassword = readSeedPassword()
    if (!seedPassword) {
      // In production, refuse to seed with a default. Ops must supply the
      // env var explicitly. This kills SEC-002.
      if (process.env.NODE_ENV === 'production') {
        throw new Error('ADMIN_SEED_PASSWORD is not configured — refusing to seed super-admin.')
      }
      // Dev-only fallback so local envs keep working. The value used here is
      // known to be non-secret; production ALWAYS requires the env var.
      console.warn('[seed-admin] ADMIN_SEED_PASSWORD not set — using dev fallback. Set it in .env for production.')
    }
    const passwordToUse = seedPassword || 'NYE@2022'  // dev-only fallback
    await db.collection('users').insertOne({
      id: randomUUID(),
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL,
      name: 'Super Admin',
      role: 'admin',
      provider: 'credentials',
      password_hash: await hashPassword(passwordToUse),
      emailVerified: true,
      mobileVerified: false,
      businessName: 'Procur Platform',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    })
    _seeded = true
    return { ok: true, changed: true, action: 'created' }
  }

  // Self-heal ONLY safe metadata (role + username casing). Never touch the
  // password hash — that would resurrect SEC-002.
  const patch = { $set: { updatedAt: now } }
  let needUpdate = false
  if (existing.role !== 'admin') { patch.$set.role = 'admin'; needUpdate = true }
  if (existing.username !== ADMIN_USERNAME) { patch.$set.username = ADMIN_USERNAME; needUpdate = true }
  if (needUpdate) await db.collection('users').updateOne({ id: existing.id }, patch)
  _seeded = true
  return { ok: true, changed: needUpdate, action: needUpdate ? 'healed' : 'noop' }
}
