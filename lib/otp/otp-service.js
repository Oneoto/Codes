/**
 * OTP orchestrator:
 *  - normalises phone -> E.164 +91
 *  - per-phone rate limiting (max 3 sends / 5 min, max 5 verifies / 10 min)
 *  - stores active txId in MongoDB keyed by phone with 5-min TTL
 *  - audit logs every attempt to 'kyc_audit_log'
 */
import { MongoClient } from 'mongodb'
import { normalizeIndianMobile, sendOtp as providerSend, verifyOtp as providerVerify, PROVIDER_NAME } from './providers/miniorange'

let _client
async function getDb() {
  if (!_client) {
    _client = new MongoClient(process.env.MONGO_URL)
    await _client.connect()
  }
  return _client.db(process.env.DB_NAME || 'procur')
}

let _indexesReady = false
async function ensureIndexes(db) {
  if (_indexesReady) return
  await Promise.all([
    db.collection('otp_sessions').createIndex({ phone: 1 }),
    db.collection('otp_sessions').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection('kyc_audit_log').createIndex({ createdAt: -1 }),
    db.collection('kyc_audit_log').createIndex({ phone: 1, createdAt: -1 }),
  ])
  _indexesReady = true
}

async function audit(entry) {
  try {
    const db = await getDb()
    await ensureIndexes(db)
    await db.collection('kyc_audit_log').insertOne({ ...entry, createdAt: new Date() })
  } catch (e) { console.warn('[otp-audit] failed:', e.message) }
}

async function countRecent(phone, kind, windowMs) {
  const db = await getDb()
  await ensureIndexes(db)
  const from = new Date(Date.now() - windowMs)
  return db.collection('kyc_audit_log').countDocuments({ kyc_type: 'otp', kind, phone, createdAt: { $gte: from } })
}

export async function requestOtp(rawMobile, ctx = {}) {
  const phone = normalizeIndianMobile(rawMobile)
  if (!phone) {
    await audit({ kyc_type: 'otp', kind: 'send', provider: PROVIDER_NAME, phone: rawMobile, status: 'invalid_phone' })
    return { ok: false, code: 'INVALID_PHONE', message: 'Enter a valid 10-digit Indian mobile.', status: 400 }
  }

  // Rate limit: max 3 sends / 5 minutes per phone
  const recent = await countRecent(phone, 'send', 5 * 60 * 1000)
  if (recent >= 3) {
    await audit({ kyc_type: 'otp', kind: 'send', provider: PROVIDER_NAME, phone, status: 'rate_limited' })
    return { ok: false, code: 'RATE_LIMITED', message: 'Too many OTP requests. Please wait 5 minutes.', status: 429 }
  }

  const started = Date.now()
  const r = await providerSend(phone)
  const latencyMs = Date.now() - started

  if (!r.ok) {
    await audit({ kyc_type: 'otp', kind: 'send', provider: PROVIDER_NAME, phone, status: 'failed', errorCode: r.code, errorMessage: r.message, latencyMs })
    const status = r.code === 'RATE_LIMITED' ? 429 : r.code === 'INVALID_PHONE' ? 400 : r.code === 'PROVIDER_MISCONFIGURED' ? 500 : 502
    return { ok: false, code: r.code, message: r.message, status }
  }

  // Persist the active txId keyed by phone (5 min TTL matching miniOrange OTP validity).
  const db = await getDb()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000)
  await db.collection('otp_sessions').updateOne(
    { phone },
    { $set: { phone, txId: r.txId, provider: PROVIDER_NAME, createdAt: now, updatedAt: now, expiresAt, verified: false } },
    { upsert: true }
  )

  await audit({ kyc_type: 'otp', kind: 'send', provider: PROVIDER_NAME, phone, status: 'sent', txId: r.txId, requestedBy: ctx.requestedBy, latencyMs })
  return { ok: true, phone, message: 'OTP sent successfully.', status: 200 }
}

export async function checkOtp(rawMobile, code, ctx = {}) {
  const phone = normalizeIndianMobile(rawMobile)
  if (!phone) return { ok: false, code: 'INVALID_PHONE', message: 'Enter a valid 10-digit Indian mobile.', status: 400 }

  // Attempt-limit: max 5 verifies / 10 minutes per phone
  const recent = await countRecent(phone, 'verify', 10 * 60 * 1000)
  if (recent >= 5) {
    await audit({ kyc_type: 'otp', kind: 'verify', provider: PROVIDER_NAME, phone, status: 'rate_limited' })
    return { ok: false, code: 'RATE_LIMITED', message: 'Too many verification attempts. Please try again in a few minutes.', status: 429 }
  }

  const db = await getDb()
  const session = await db.collection('otp_sessions').findOne({ phone })
  if (!session || !session.txId || (session.expiresAt && session.expiresAt < new Date())) {
    await audit({ kyc_type: 'otp', kind: 'verify', provider: PROVIDER_NAME, phone, status: 'missing_tx' })
    return { ok: false, code: 'MISSING_TX', message: 'OTP session expired. Please request a new OTP.', status: 410 }
  }

  const started = Date.now()
  const r = await providerVerify(session.txId, code)
  const latencyMs = Date.now() - started

  if (r.ok) {
    await db.collection('otp_sessions').updateOne({ phone }, { $set: { verified: true, verifiedAt: new Date() } })
    await audit({ kyc_type: 'otp', kind: 'verify', provider: PROVIDER_NAME, phone, status: 'verified', txId: session.txId, latencyMs })
    return { ok: true, phone, verifiedAt: new Date().toISOString(), status: 200 }
  }

  await audit({ kyc_type: 'otp', kind: 'verify', provider: PROVIDER_NAME, phone, status: 'failed', errorCode: r.code, errorMessage: r.message, txId: session.txId, latencyMs })
  const status = r.code === 'INVALID_CODE' ? 400 : r.code === 'EXPIRED' ? 410 : r.code === 'MISSING_TX' ? 410 : 502
  return { ok: false, code: r.code, message: r.message, status }
}
