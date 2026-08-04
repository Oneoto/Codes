/**
 * MongoDB user store. Fresh 'users' collection.
 * Roles: 'manufacturer' | 'retailer' | 'admin'
 */
import { randomUUID } from 'crypto'
import { hashPassword, verifyPassword } from './password'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'
import { normalizeIndianMobile } from '@/lib/otp/providers/miniorange'

async function getDb() { return _sharedGetDb() }

/** Uppercase, strip whitespace. GSTINs are always 15 alnum chars. */
export function normalizeGstin(input) {
  const s = String(input || '').toUpperCase().replace(/\s+/g, '').trim()
  return /^[0-9A-Z]{15}$/.test(s) ? s : null
}

/**
 * Normalise a mobile input to the same shape (E.164 +91) that the OTP flow
 * stores. Returns null if it's not a valid 10-digit Indian mobile.
 */
export function normalizeMobileInput(input) {
  if (!input) return null
  return normalizeIndianMobile(input) || null
}


let _ready = false
async function ensureIndexes(db) {
  if (_ready) return
  const users = db.collection('users')

  // MIGRATION — some legacy documents were saved with `email: null` or
  // `username: null` (users signed up via mobile-OTP only).  A sparse
  // unique index still indexes those explicit-null docs and rejects the
  // 2nd one with E11000 { email: null }.  We normalise those legacy
  // rows by REMOVING the null field entirely (partial indexes then
  // simply ignore them) BEFORE we (re)build the indexes so the create
  // step can never fail because of pre-existing duplicates.
  await users.updateMany({ email:    null }, { $unset: { email: '' } })
  await users.updateMany({ username: null }, { $unset: { username: '' } })
  await users.updateMany({ mobile:   null }, { $unset: { mobile:   '' } })
  await users.updateMany({ gstin:    null }, { $unset: { gstin:    '' } })

  // Drop the OLD sparse-unique indexes if they exist (best-effort — the
  // driver throws if the index is not present, which we ignore).  We
  // then re-create them with a partialFilterExpression so only real
  // string values participate in the unique constraint.
  const indexes = await users.indexes().catch(() => [])
  for (const idxName of ['email_1', 'username_1', 'mobile_1', 'gstin_1']) {
    if (indexes.some((i) => i.name === idxName)) {
      await users.dropIndex(idxName).catch(() => {})
    }
  }

  await Promise.all([
    users.createIndex({ email: 1 }, {
      unique: true,
      name: 'email_1',
      partialFilterExpression: { email: { $type: 'string' } },
    }),
    users.createIndex({ username: 1 }, {
      unique: true,
      name: 'username_1',
      partialFilterExpression: { username: { $type: 'string' } },
    }),
    // Mobile now UNIQUE (partial). One phone -> one account.
    users.createIndex({ mobile: 1 }, {
      unique: true,
      name: 'mobile_1',
      partialFilterExpression: { mobile: { $type: 'string' } },
    }),
    // GSTIN unique (partial). One GST registration -> one account.
    users.createIndex({ gstin: 1 }, {
      unique: true,
      name: 'gstin_1',
      partialFilterExpression: { gstin: { $type: 'string' } },
    }),
    db.collection('login_attempts').createIndex({ identifier: 1 }),
    db.collection('login_attempts').createIndex({ ts: 1 }, { expireAfterSeconds: 60 * 60 }),
  ])
  _ready = true
}

function sanitize(user) {
  if (!user) return null
  const { password_hash, _id, ...rest } = user
  return rest
}

export async function findUserByEmail(email) {
  const db = await getDb()
  await ensureIndexes(db)
  return db.collection('users').findOne({ email: String(email || '').toLowerCase().trim() })
}

export async function findUserByUsername(username) {
  const db = await getDb()
  await ensureIndexes(db)
  return db.collection('users').findOne({ username: String(username || '').toLowerCase().trim() })
}

/** Resolve by email OR username (case-insensitive). */
export async function findUserByIdentifier(identifier) {
  const q = String(identifier || '').toLowerCase().trim()
  if (!q) return null
  if (q.includes('@')) return findUserByEmail(q)
  return findUserByUsername(q)
}

export async function findUserById(id) {
  const db = await getDb()
  await ensureIndexes(db)
  return db.collection('users').findOne({ id })
}

export async function findUserByMobile(mobile) {
  const db = await getDb()
  await ensureIndexes(db)
  const norm = normalizeMobileInput(mobile)
  if (!norm) return null
  return db.collection('users').findOne({ mobile: norm })
}

/** Find a user by GSTIN (case- + whitespace-insensitive). */
export async function findUserByGstin(gstin) {
  const db = await getDb()
  await ensureIndexes(db)
  const norm = normalizeGstin(gstin)
  if (!norm) return null
  return db.collection('users').findOne({ gstin: norm })
}

/**
 * Roles a normal user can self-assign at registration / OTP signup.
 * `admin` is deliberately excluded — admin accounts must be seeded server-side
 * (see /app/lib/auth/seed-admin.js) or minted by an existing admin through
 * /api/admin/users. This is defense-in-depth for SEC-001 (role injection).
 */
const SELF_SERVICE_ROLES = new Set(['retailer', 'manufacturer'])
export function normalizeSelfServiceRole(input) {
  const r = String(input || '').toLowerCase().trim()
  return SELF_SERVICE_ROLES.has(r) ? r : 'retailer'
}

export async function createUser({ email, password, name, role = 'retailer', mobile, gstin, provider = 'credentials', allowPrivilegedRole = false }) {
  const db = await getDb()
  await ensureIndexes(db)
  const normEmail  = email  ? String(email).toLowerCase().trim() : null
  const normMobile = mobile ? normalizeMobileInput(mobile)        : null
  const normGstin  = gstin  ? normalizeGstin(gstin)               : null

  // Reject upfront so the caller receives a friendly error code — the DB
  // unique index is defense-in-depth for race conditions but E11000 messages
  // are unfriendly to display.
  if (normEmail) {
    const existing = await db.collection('users').findOne({ email: normEmail })
    if (existing) return { ok: false, code: 'EMAIL_EXISTS' }
  }
  if (normMobile) {
    const existing = await db.collection('users').findOne({ mobile: normMobile })
    if (existing) return { ok: false, code: 'MOBILE_EXISTS' }
  }
  if (normGstin) {
    const existing = await db.collection('users').findOne({ gstin: normGstin })
    if (existing) return { ok: false, code: 'GSTIN_EXISTS' }
  }
  if (mobile && !normMobile) {
    return { ok: false, code: 'INVALID_MOBILE' }
  }
  if (gstin && !normGstin) {
    return { ok: false, code: 'INVALID_GSTIN' }
  }

  // SEC-001: Force role through the self-service allowlist unless the caller
  // has explicitly proven it is authorised (e.g. an existing admin creating
  // another admin via /api/admin/users with allowPrivilegedRole=true).
  const safeRole = allowPrivilegedRole ? String(role || 'retailer') : normalizeSelfServiceRole(role)
  const doc = {
    id: randomUUID(),
    email: normEmail,
    mobile: normMobile,
    gstin: normGstin,
    name: name || (normEmail ? normEmail.split('@')[0] : null),
    role: safeRole,
    provider,
    password_hash: password ? await hashPassword(password) : null,
    emailVerified: false,
    mobileVerified: !!normMobile,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  try {
    await db.collection('users').insertOne(doc)
  } catch (e) {
    // Race condition — another request slipped in between our uniqueness
    // check and the insert. Translate the DB error to our friendly codes.
    if (e && e.code === 11000) {
      const key = Object.keys(e.keyPattern || {})[0] || ''
      if (key === 'email')  return { ok: false, code: 'EMAIL_EXISTS' }
      if (key === 'mobile') return { ok: false, code: 'MOBILE_EXISTS' }
      if (key === 'gstin')  return { ok: false, code: 'GSTIN_EXISTS' }
      return { ok: false, code: 'DUPLICATE' }
    }
    throw e
  }
  return { ok: true, user: sanitize(doc) }
}

export async function verifyCredentials(emailOrUsername, password) {
  const user = await findUserByIdentifier(emailOrUsername)
  if (!user || !user.password_hash) return null
  const ok = await verifyPassword(password, user.password_hash)
  if (!ok) return null
  return sanitize(user)
}

export async function upsertOAuthUser({ provider, email, name, providerAccountId }) {
  const db = await getDb()
  await ensureIndexes(db)
  const normEmail = String(email || '').toLowerCase().trim()
  const existing = await db.collection('users').findOne({ email: normEmail })
  if (existing) {
    await db.collection('users').updateOne(
      { id: existing.id },
      { $set: { emailVerified: true, updatedAt: new Date() }, $addToSet: { linkedProviders: { provider, providerAccountId } } }
    )
    return sanitize(existing)
  }
  const doc = {
    id: randomUUID(),
    email: normEmail,
    name: name || normEmail.split('@')[0],
    role: 'retailer',
    provider,
    linkedProviders: [{ provider, providerAccountId }],
    emailVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
  await db.collection('users').insertOne(doc)
  return sanitize(doc)
}

/** Brute-force: 5 failed attempts / 15 min per identifier locks it out. */
export async function recordLoginAttempt(identifier, success) {
  const db = await getDb()
  await ensureIndexes(db)
  if (success) {
    await db.collection('login_attempts').deleteMany({ identifier })
    return { locked: false }
  }
  await db.collection('login_attempts').insertOne({ identifier, ts: new Date() })
  const since = new Date(Date.now() - 15 * 60 * 1000)
  const recent = await db.collection('login_attempts').countDocuments({ identifier, ts: { $gte: since } })
  return { locked: recent >= 5, recent }
}

export async function isLockedOut(identifier) {
  const db = await getDb()
  await ensureIndexes(db)
  const since = new Date(Date.now() - 15 * 60 * 1000)
  const recent = await db.collection('login_attempts').countDocuments({ identifier, ts: { $gte: since } })
  return recent >= 5
}

export { sanitize as sanitizeUser }
