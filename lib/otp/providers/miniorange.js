/**
 * miniOrange Multi-Factor Auth provider — OTP over SMS.
 * Docs: https://developers.miniorange.com/docs/idp/api/multi-factor-authentication
 *
 * Endpoints:
 *   POST /moas/api/auth/challenge   -> send OTP
 *   POST /moas/api/auth/validate    -> verify OTP against a txId
 *
 * Headers on every call:
 *   Content-Type: application/json
 *   Customer-Key: <customer key>
 *   Timestamp:    <current ms>
 *   Authorization: sha512(customerKey + timestamp + apiKey)
 */
import crypto from 'crypto'

const PROVIDER = 'miniorange'
const DEFAULT_TIMEOUT_MS = 15000

function env() {
  return {
    base: process.env.MINIORANGE_BASE_URL || 'https://login.xecurify.com',
    ck: process.env.MINIORANGE_CUSTOMER_KEY,
    ak: process.env.MINIORANGE_API_KEY,
  }
}

function buildHeaders(ck, ak) {
  const ts = Date.now().toString()
  const authorization = crypto.createHash('sha512').update(`${ck}${ts}${ak}`).digest('hex')
  return {
    'Content-Type': 'application/json',
    'Customer-Key': ck,
    'Timestamp': ts,
    'Authorization': authorization,
  }
}

/** Normalise to E.164 with +91 prefix for Indian mobiles. */
export function normalizeIndianMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (!digits) return null
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `+91${digits}`
  if (digits.startsWith('0') && digits.length === 11) return `+91${digits.slice(1)}`
  return null // invalid
}

async function postJson(url, body, opts = {}) {
  const { ck, ak } = env()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: buildHeaders(ck, ak),
      body: JSON.stringify(body),
      signal: controller.signal,
    })
    const text = await res.text()
    let json = {}
    try { json = text ? JSON.parse(text) : {} } catch { json = { _raw: text } }
    return { status: res.status, ok: res.ok, json }
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Send an SMS OTP to a phone in +91 E.164 format.
 * @returns {Promise<{ok:boolean, txId?:string, message?:string, code?:string, raw?:object}>}
 */
export async function sendOtp(phoneE164) {
  const { ck, ak, base } = env()
  if (!ck || !ak) return { ok: false, code: 'PROVIDER_MISCONFIGURED', message: 'miniOrange credentials missing on server' }
  if (!/^\+91[6-9]\d{9}$/.test(phoneE164)) return { ok: false, code: 'INVALID_PHONE', message: 'Enter a valid 10-digit Indian mobile' }

  const body = { customerKey: ck, phone: phoneE164, authType: 'SMS', transactionName: 'procur-onboarding' }

  let res
  try { res = await postJson(`${base}/moas/api/auth/challenge`, body) }
  catch (e) { return { ok: false, code: 'NETWORK_ERROR', message: e?.message || 'Network error contacting OTP provider' } }

  if (!res.ok) return { ok: false, code: 'UPSTREAM_ERROR', message: `HTTP ${res.status}`, raw: res.json }
  const j = res.json
  const sendStatus = j?.phoneDelivery?.sendStatus
  if (j.status === 'SUCCESS' && (sendStatus === 'SUCCESS' || sendStatus == null)) {
    return { ok: true, txId: j.txId, message: j.message, sendStatus, raw: j }
  }
  // Common failure: "The transaction limit has been exceeded."
  const msg = j.message || 'Unable to send OTP'
  if (/limit/i.test(msg)) return { ok: false, code: 'RATE_LIMITED', message: msg, raw: j }
  return { ok: false, code: 'SEND_FAILED', message: msg, raw: j }
}

/**
 * Verify the OTP the user entered against a previously issued txId.
 * @returns {Promise<{ok:boolean, message?:string, code?:string, raw?:object}>}
 */
export async function verifyOtp(txId, token) {
  const { ck, ak, base } = env()
  if (!ck || !ak) return { ok: false, code: 'PROVIDER_MISCONFIGURED', message: 'miniOrange credentials missing' }
  if (!txId) return { ok: false, code: 'MISSING_TX', message: 'No OTP request in progress. Please request an OTP.' }
  const clean = String(token || '').replace(/\D/g, '')
  if (clean.length < 4 || clean.length > 10) return { ok: false, code: 'INVALID_CODE', message: 'Enter the 6-digit OTP.' }

  const body = { customerKey: ck, txId, token: clean, authType: 'SMS' }

  let res
  try { res = await postJson(`${base}/moas/api/auth/validate`, body) }
  catch (e) { return { ok: false, code: 'NETWORK_ERROR', message: e?.message || 'Network error verifying OTP' } }

  if (!res.ok) return { ok: false, code: 'UPSTREAM_ERROR', message: `HTTP ${res.status}`, raw: res.json }
  const j = res.json
  if (j.status === 'SUCCESS') return { ok: true, message: j.message, raw: j }

  const msg = String(j.message || 'OTP verification failed')
  if (/invalid/i.test(msg)) return { ok: false, code: 'INVALID_CODE', message: msg, raw: j }
  if (/expired/i.test(msg)) return { ok: false, code: 'EXPIRED', message: msg, raw: j }
  if (/no such/i.test(msg)) return { ok: false, code: 'MISSING_TX', message: 'OTP session expired. Please request a new OTP.', raw: j }
  return { ok: false, code: 'VERIFY_FAILED', message: msg, raw: j }
}

export const PROVIDER_NAME = PROVIDER
