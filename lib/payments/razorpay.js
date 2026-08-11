/**
 * Razorpay SDK + signature verification helpers.
 *
 * Amounts are integer paise (multiply rupees by 100). Razorpay's Node SDK
 * throws on init if the keys are missing so we do a soft-guard here for local
 * dev without keys set.
 */
import Razorpay from 'razorpay'
import crypto from 'node:crypto'

let _client = null
export function getRazorpay() {
  if (_client) return _client
  const key_id = process.env.RAZORPAY_KEY_ID
  const key_secret = process.env.RAZORPAY_KEY_SECRET
  if (!key_id || !key_secret) {
    throw new Error('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env.')
  }
  _client = new Razorpay({ key_id, key_secret })
  return _client
}

export function rupeesToPaise(rupees) {
  const n = Number(rupees)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.round(n * 100)
}

function safeEqualHex(a, b) {
  if (!a || !b || a.length !== b.length) return false
  try { return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8')) }
  catch { return false }
}

/**
 * HMAC-SHA256(order_id|payment_id) with the Key Secret.
 * Called after Checkout returns { razorpay_order_id, razorpay_payment_id, razorpay_signature }.
 */
export function verifyCheckoutSignature(orderId, paymentId, receivedSignature) {
  const secret = process.env.RAZORPAY_KEY_SECRET
  if (!secret) return false
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex')
  return safeEqualHex(expected, receivedSignature)
}

/**
 * HMAC-SHA256(raw_body) with the Webhook Secret.
 * Body MUST be the raw bytes/string — do not JSON.parse then stringify.
 */
export function verifyWebhookSignature(rawBody, receivedSignature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET
  if (!secret) return false
  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex')
  return safeEqualHex(expected, receivedSignature)
}
