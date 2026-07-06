/**
 * KYC Provider Contract
 * ---------------------
 * Every provider (GST, PAN, Aadhaar, Bank, UPI, RC, etc.) must export a function
 * that implements this signature:
 *
 *   async function verify(input, opts) => KycVerificationResult
 *
 * KycVerificationResult = {
 *   success: boolean,
 *   provider: string,
 *   kyc_type: 'gst' | 'pan' | 'aadhaar' | 'bank' | ...,
 *   data?: object,           // unified, normalized data
 *   raw?: object,            // raw provider payload (for audit)
 *   error?: {
 *     code: 'INVALID_INPUT' | 'NOT_FOUND' | 'SOURCE_DOWN' |
 *           'RATE_LIMITED' | 'UPSTREAM_ERROR' | 'NETWORK_ERROR',
 *     message: string,
 *     retryable: boolean,
 *     retryAfterMs?: number,
 *   }
 * }
 */
export const KYC_ERROR = {
  INVALID_INPUT: 'INVALID_INPUT',
  NOT_FOUND: 'NOT_FOUND',
  SOURCE_DOWN: 'SOURCE_DOWN',
  RATE_LIMITED: 'RATE_LIMITED',
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
}

export function ok(provider, kyc_type, data, raw) {
  return { success: true, provider, kyc_type, data, raw }
}

export function fail(provider, kyc_type, code, message, opts = {}) {
  return {
    success: false,
    provider,
    kyc_type,
    error: {
      code,
      message,
      retryable: opts.retryable ?? [KYC_ERROR.SOURCE_DOWN, KYC_ERROR.RATE_LIMITED, KYC_ERROR.NETWORK_ERROR, KYC_ERROR.UPSTREAM_ERROR].includes(code),
      retryAfterMs: opts.retryAfterMs,
    },
    raw: opts.raw,
  }
}

/** GSTIN structural checksum + shape validation (offline). */
export function isStructurallyValidGstin(gstin) {
  if (!gstin || typeof gstin !== 'string') return false
  const s = gstin.trim().toUpperCase()
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z][Z][0-9A-Z]$/.test(s)) return false
  // Government checksum (base-36 mod-36).
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const factor = [1, 2]
  let sum = 0
  for (let i = 0; i < 14; i++) {
    const code = chars.indexOf(s[i])
    if (code < 0) return false
    const p = code * factor[i % 2]
    sum += Math.floor(p / 36) + (p % 36)
  }
  const checksum = chars[(36 - (sum % 36)) % 36]
  return checksum === s[14]
}
