/**
 * Sub-Admin service.
 * ------------------
 * Sub-admins are trusted operators the Super Admin invites to help run the
 * marketplace. They can create sellers, upload/edit products on their
 * behalf, and process orders (dispatch + deliver), but cannot touch users,
 * audit logs, reports, settings or other sub-admins. All routes in this
 * module are gated to `role === 'admin'` (super admin) at the API layer.
 */
import { randomUUID } from 'crypto'
import { getDb } from '@/lib/db/mongo'
import { hashPassword } from './password'

/** Public shape returned to the console (no password hash). */
function sanitize(doc) {
  if (!doc) return null
  const { password_hash, _id, ...rest } = doc
  return rest
}

/** Username policy — lowercase, alphanumeric + dot / underscore, 3-32 chars. */
export function normalizeUsername(input) {
  const s = String(input || '').toLowerCase().trim()
  return /^[a-z0-9._]{3,32}$/.test(s) ? s : null
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * List every sub-admin sorted by newest first. Excludes password_hash.
 * `q` = case-insensitive contains match across username / name / email.
 */
export async function listSubAdmins({ q } = {}) {
  const db = await getDb()
  const filter = { role: 'sub_admin' }
  if (q && String(q).trim()) {
    const rx = new RegExp(String(q).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ username: rx }, { name: rx }, { email: rx }]
  }
  const rows = await db.collection('users')
    .find(filter, { projection: { password_hash: 0 } })
    .sort({ createdAt: -1 })
    .limit(500)
    .toArray()
  return rows.map(sanitize)
}

/**
 * Create a new sub-admin.
 * Body: { username (required), name (required), password (required, >=8),
 *         email (optional) }
 */
export async function createSubAdmin({ username, name, email, password }, actor) {
  const uName = normalizeUsername(username)
  if (!uName) return { ok: false, code: 'INVALID_USERNAME', error: 'Username must be 3-32 chars, lowercase, letters/numbers/dot/underscore only.' }
  const cleanName = String(name || '').trim()
  if (!cleanName) return { ok: false, code: 'INVALID_NAME', error: 'Full name is required.' }
  const cleanPassword = String(password || '')
  if (cleanPassword.length < 8) return { ok: false, code: 'WEAK_PASSWORD', error: 'Password must be at least 8 characters.' }
  const cleanEmail = email ? String(email).toLowerCase().trim() : null
  if (cleanEmail && !EMAIL_RE.test(cleanEmail)) {
    return { ok: false, code: 'INVALID_EMAIL', error: 'Please enter a valid email.' }
  }

  const db = await getDb()
  // Username must be unique across the whole users collection (partial
  // unique index already exists — this is defense-in-depth for a nicer
  // error message).
  const dupU = await db.collection('users').findOne({ username: uName })
  if (dupU) return { ok: false, code: 'USERNAME_EXISTS', error: 'Duplicate account found — this username is already taken.' }
  if (cleanEmail) {
    const dupE = await db.collection('users').findOne({ email: cleanEmail })
    if (dupE) return { ok: false, code: 'EMAIL_EXISTS', error: 'Duplicate account found — this email is already registered.' }
  }

  const now = new Date()
  const doc = {
    id: randomUUID(),
    username: uName,
    email: cleanEmail,
    name: cleanName,
    role: 'sub_admin',
    provider: 'credentials',
    password_hash: await hashPassword(cleanPassword),
    status: 'active',
    emailVerified: false,
    mobileVerified: false,
    createdBy: actor?.userId || 'super_admin',
    createdByName: actor?.name || actor?.email || null,
    createdAt: now,
    updatedAt: now,
  }
  try {
    await db.collection('users').insertOne(doc)
  } catch (e) {
    if (e && e.code === 11000) {
      const key = Object.keys(e.keyPattern || {})[0]
      if (key === 'username') return { ok: false, code: 'USERNAME_EXISTS', error: 'Duplicate account found — this username is already taken.' }
      if (key === 'email')    return { ok: false, code: 'EMAIL_EXISTS',    error: 'Duplicate account found — this email is already registered.' }
    }
    throw e
  }
  return { ok: true, subAdmin: sanitize(doc) }
}

/** Fetch a single sub-admin by id. */
export async function getSubAdmin(id) {
  const db = await getDb()
  const row = await db.collection('users').findOne(
    { id, role: 'sub_admin' },
    { projection: { password_hash: 0 } },
  )
  return row ? sanitize(row) : null
}

/**
 * Update a sub-admin.
 * Accepts:  { name?, email?, status?, password? }
 * `status` must be 'active' | 'suspended'.
 * `password`, when present, must be >=8 chars — replaces the hash.
 */
export async function updateSubAdmin(id, patch = {}) {
  const db = await getDb()
  const current = await db.collection('users').findOne({ id, role: 'sub_admin' })
  if (!current) return { ok: false, code: 'NOT_FOUND', error: 'Sub-admin not found.' }

  const set = { updatedAt: new Date() }
  if (patch.name !== undefined) {
    const n = String(patch.name || '').trim()
    if (!n) return { ok: false, code: 'INVALID_NAME', error: 'Name cannot be blank.' }
    set.name = n
  }
  if (patch.email !== undefined) {
    const e = patch.email ? String(patch.email).toLowerCase().trim() : null
    if (e && !EMAIL_RE.test(e)) return { ok: false, code: 'INVALID_EMAIL', error: 'Please enter a valid email.' }
    if (e) {
      const dup = await db.collection('users').findOne({ email: e, id: { $ne: id } })
      if (dup) return { ok: false, code: 'EMAIL_EXISTS', error: 'This email is already in use.' }
    }
    set.email = e
  }
  if (patch.status !== undefined) {
    if (!['active', 'suspended'].includes(patch.status)) {
      return { ok: false, code: 'INVALID_STATUS', error: 'Status must be active or suspended.' }
    }
    set.status = patch.status
  }
  if (patch.password !== undefined) {
    const pw = String(patch.password || '')
    if (pw.length < 8) return { ok: false, code: 'WEAK_PASSWORD', error: 'Password must be at least 8 characters.' }
    set.password_hash = await hashPassword(pw)
    // Also revoke existing sessions so the sub-admin is forced to sign in
    // again with the new credentials.
    set.tokensRevokedAt = new Date()
  }

  await db.collection('users').updateOne({ id }, { $set: set })
  const updated = await db.collection('users').findOne({ id }, { projection: { password_hash: 0 } })
  return { ok: true, subAdmin: sanitize(updated) }
}

/** Hard-delete a sub-admin. */
export async function deleteSubAdmin(id) {
  const db = await getDb()
  const current = await db.collection('users').findOne({ id, role: 'sub_admin' })
  if (!current) return { ok: false, code: 'NOT_FOUND', error: 'Sub-admin not found.' }
  await db.collection('users').deleteOne({ id })
  return { ok: true }
}
