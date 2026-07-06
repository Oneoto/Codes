/**
 * MongoDB-backed cache + audit for KYC verifications.
 * Collections: 'kyc_gst_cache', 'kyc_audit_log'
 */
import { MongoClient } from 'mongodb'

let _client
async function getDb() {
  if (!_client) {
    _client = new MongoClient(process.env.MONGO_URL)
    await _client.connect()
  }
  const dbName = process.env.DB_NAME || 'procur'
  return _client.db(dbName)
}

let _indexesReady = false
async function ensureIndexes(db) {
  if (_indexesReady) return
  await Promise.all([
    db.collection('kyc_gst_cache').createIndex({ gstin: 1 }, { unique: true }),
    db.collection('kyc_gst_cache').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('kyc_audit_log').createIndex({ createdAt: -1 }),
    db.collection('kyc_audit_log').createIndex({ gstin: 1, createdAt: -1 }),
  ])
  _indexesReady = true
}

export async function readGstCache(gstin) {
  const db = await getDb()
  await ensureIndexes(db)
  return db.collection('kyc_gst_cache').findOne({ gstin })
}

/** Cache TTL: 30 days for Active, 7 days otherwise. */
function ttlMs(data) {
  const active = /active/i.test(String(data?.registrationStatus || ''))
  return active ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000
}

export async function writeGstCache(gstin, provider, data) {
  const db = await getDb()
  await ensureIndexes(db)
  const now = new Date()
  const expiresAt = new Date(now.getTime() + ttlMs(data))
  await db.collection('kyc_gst_cache').updateOne(
    { gstin },
    { $set: { gstin, provider, data, verifiedAt: now, expiresAt, updatedAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true }
  )
  return { verifiedAt: now, expiresAt }
}

export async function writeAudit(entry) {
  try {
    const db = await getDb()
    await ensureIndexes(db)
    await db.collection('kyc_audit_log').insertOne({
      ...entry,
      createdAt: new Date(),
    })
  } catch (e) {
    // Never let audit failures block a verification response.
    console.warn('[kyc-audit] write failed:', e.message)
  }
}
