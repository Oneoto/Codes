/**
 * Bank Details Service
 * --------------------
 * Persists the account/UPI details on the users doc for both retailers
 * (refunds) and manufacturers (weekly payouts).
 *
 * Schema on users.bankDetails = {
 *   accountHolderName, bankName, accountNumber, ifsc, upi,
 *   updatedAt, verified: false
 * }
 */
import { MongoClient } from 'mongodb'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/
const UPI_RE  = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/

export function validateBankDetails(v) {
  const acc = String(v?.accountNumber || '').replace(/\s+/g, '')
  const ifsc = String(v?.ifsc || '').toUpperCase().trim()
  const upi = String(v?.upi || '').trim()
  const holder = String(v?.accountHolderName || '').trim()
  const bank = String(v?.bankName || '').trim()

  // Either full bank OR UPI must be present.
  const hasBank = acc && ifsc && holder && bank
  const hasUpi = !!upi
  if (!hasBank && !hasUpi) return 'Provide either full bank details or a UPI ID.'

  if (hasBank) {
    if (holder.length < 2) return 'Account holder name is required.'
    if (bank.length < 2) return 'Bank name is required.'
    if (!/^\d{9,18}$/.test(acc)) return 'Account number must be 9-18 digits.'
    if (!IFSC_RE.test(ifsc)) return 'IFSC code looks invalid (format: XXXX0XXXXXX).'
  }
  if (hasUpi && !UPI_RE.test(upi)) return 'UPI ID looks invalid (e.g. name@bank).'
  return null
}

export async function getBankDetails(userId) {
  const db = await getDb()
  const u = await db.collection('users').findOne({ id: userId }, { projection: { _id: 0, bankDetails: 1 } })
  return u?.bankDetails || null
}

export async function saveBankDetails(userId, input) {
  const err = validateBankDetails(input)
  if (err) return { ok: false, error: err }
  const bank = {
    accountHolderName: String(input.accountHolderName || '').trim() || null,
    bankName:          String(input.bankName || '').trim() || null,
    accountNumber:     String(input.accountNumber || '').replace(/\s+/g, '') || null,
    ifsc:              String(input.ifsc || '').toUpperCase().trim() || null,
    upi:               String(input.upi || '').trim() || null,
    updatedAt: new Date().toISOString(),
    verified: false,
  }
  const db = await getDb()
  await db.collection('users').updateOne({ id: userId }, { $set: { bankDetails: bank } })
  return { ok: true, bankDetails: bank }
}

/**
 * Return a SAFE-to-serialize copy of the bank details block.
 *
 * SEC-fix: Previously this spread the entire `b` (including raw
 * accountNumber + full UPI) alongside the masked value — defeating the point
 * of masking. We now hard-strip PII and expose only:
 *   - non-sensitive metadata (accountHolderName, bankName, ifsc, verified, updatedAt)
 *   - redacted views: accountNumberMasked ("******1234") and upiMasked ("j***@bank")
 *
 * A `hasAccountNumber` / `hasUpi` flag is included so the UI can decide
 * whether to render "currently: ***1234" style hints.
 */
export function maskBank(b) {
  if (!b) return null
  const acc = String(b.accountNumber || '')
  const upi = String(b.upi || '')

  const accountNumberMasked = acc
    ? '*'.repeat(Math.max(0, acc.length - 4)) + acc.slice(-4)
    : null

  // UPI: keep first char + provider (after @), redact the middle.
  //   "jyoti.sharma@okhdfc"  ->  "j***@okhdfc"
  //   "abcd@ybl"             ->  "a***@ybl"
  let upiMasked = null
  if (upi) {
    const [handle = '', provider = ''] = upi.split('@')
    const head = handle ? handle[0] : '*'
    upiMasked = `${head}***${provider ? '@' + provider : ''}`
  }

  return {
    accountHolderName: b.accountHolderName || null,
    bankName:          b.bankName || null,
    ifsc:              b.ifsc || null,
    verified:          !!b.verified,
    updatedAt:         b.updatedAt || null,
    accountNumberMasked,
    upiMasked,
    hasAccountNumber:  !!acc,
    hasUpi:            !!upi,
  }
}
