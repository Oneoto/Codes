/**
 * Admin seed
 * ----------
 * Idempotently ensures the "stupidsid" super-admin account exists with the
 * agreed password. Safe to call from any admin route (self-heals if the doc
 * is missing or its hash drifts).
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'
import { hashPassword, verifyPassword } from './password'

const ADMIN_USERNAME = 'stupidsid'
const ADMIN_PASSWORD = 'NYE@2022'
const ADMIN_EMAIL = 'stupidsid@procur.in'  // secondary identifier

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

let _seeded = false

export async function ensureSuperAdmin() {
  if (_seeded) return
  const db = await getDb()
  await db.collection('users').createIndex({ username: 1 }, { unique: true, sparse: true }).catch(() => {})

  const existing = await db.collection('users').findOne({
    $or: [{ username: ADMIN_USERNAME }, { email: ADMIN_EMAIL }],
  })

  const now = new Date()
  if (!existing) {
    await db.collection('users').insertOne({
      id: randomUUID(),
      username: ADMIN_USERNAME,
      email: ADMIN_EMAIL,
      name: 'Super Admin',
      role: 'admin',
      provider: 'credentials',
      password_hash: await hashPassword(ADMIN_PASSWORD),
      emailVerified: true,
      mobileVerified: false,
      businessName: 'Procur Platform',
      createdAt: now,
      updatedAt: now,
    })
    _seeded = true
    return
  }

  // Self-heal: ensure role/username/password stay correct.
  const patch = { $set: { updatedAt: now } }
  let needUpdate = false
  if (existing.role !== 'admin') { patch.$set.role = 'admin'; needUpdate = true }
  if (existing.username !== ADMIN_USERNAME) { patch.$set.username = ADMIN_USERNAME; needUpdate = true }
  const passOk = existing.password_hash && (await verifyPassword(ADMIN_PASSWORD, existing.password_hash).catch(() => false))
  if (!passOk) { patch.$set.password_hash = await hashPassword(ADMIN_PASSWORD); needUpdate = true }
  if (needUpdate) await db.collection('users').updateOne({ id: existing.id }, patch)
  _seeded = true
}
