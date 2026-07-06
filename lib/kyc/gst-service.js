/**
 * GST verification orchestrator:
 *  1. structural + checksum validation
 *  2. cache lookup (MongoDB, TTL-indexed)
 *  3. call provider with exponential backoff retry
 *  4. persist to cache on success
 *  5. append audit log on every attempt
 */
import { isStructurallyValidGstin, KYC_ERROR } from './base'
import { verifyGst as verifyRapidApiIdfy } from './providers/rapidapi-idfy'
import { readGstCache, writeGstCache, writeAudit } from './store'

const PROVIDER_REGISTRY = {
  'rapidapi-idfy': verifyRapidApiIdfy,
}

function pickProvider() {
  const name = process.env.GST_PROVIDER || 'rapidapi-idfy'
  return { name, fn: PROVIDER_REGISTRY[name] }
}

async function sleep(ms) { return new Promise((r) => setTimeout(r, ms)) }

export async function verifyGstin(rawGstin, ctx = {}) {
  const gstin = String(rawGstin || '').toUpperCase().trim()
  const startedAt = Date.now()

  // 1. Structural validation — blocks obvious garbage before we spend a request.
  if (!isStructurallyValidGstin(gstin)) {
    await writeAudit({ kyc_type: 'gst', gstin, provider: null, source: ctx.source || 'onboarding', requestedBy: ctx.requestedBy || 'anonymous', fromCache: false, status: 'invalid_format', latencyMs: Date.now() - startedAt })
    return { ok: false, code: 'INVALID_FORMAT', message: 'Invalid GSTIN format or checksum.', status: 400 }
  }

  // 2. Cache lookup.
  const cached = await readGstCache(gstin)
  if (cached && cached.expiresAt && cached.expiresAt > new Date()) {
    await writeAudit({ kyc_type: 'gst', gstin, provider: cached.provider, source: ctx.source || 'onboarding', requestedBy: ctx.requestedBy || 'anonymous', fromCache: true, status: 'verified', latencyMs: Date.now() - startedAt })
    return { ok: true, cached: true, provider: cached.provider, data: cached.data, verifiedAt: cached.verifiedAt, status: 200 }
  }

  // 3. Provider call with retry.
  const { name: providerName, fn } = pickProvider()
  if (!fn) return { ok: false, code: 'PROVIDER_MISCONFIGURED', message: `Unknown GST provider ${providerName}`, status: 500 }

  const backoff = [0, 1200, 3000]
  let last
  for (let attempt = 0; attempt < backoff.length; attempt++) {
    if (backoff[attempt]) await sleep(backoff[attempt])
    last = await fn(gstin)
    if (last.success) break
    if (!last.error?.retryable) break
  }

  const latencyMs = Date.now() - startedAt

  if (last?.success) {
    const cacheInfo = await writeGstCache(gstin, providerName, last.data)
    await writeAudit({ kyc_type: 'gst', gstin, provider: providerName, source: ctx.source || 'onboarding', requestedBy: ctx.requestedBy || 'anonymous', fromCache: false, status: 'verified', latencyMs })
    return { ok: true, cached: false, provider: providerName, data: last.data, verifiedAt: cacheInfo.verifiedAt, status: 200 }
  }

  // 4. Failure paths — map to appropriate HTTP semantics.
  const err = last?.error || { code: KYC_ERROR.UPSTREAM_ERROR, message: 'Unknown error', retryable: true }
  const status =
    err.code === KYC_ERROR.INVALID_INPUT ? 400 :
    err.code === KYC_ERROR.NOT_FOUND ? 404 :
    err.code === KYC_ERROR.SOURCE_DOWN ? 503 :
    err.code === KYC_ERROR.RATE_LIMITED ? 429 :
    502

  await writeAudit({ kyc_type: 'gst', gstin, provider: providerName, source: ctx.source || 'onboarding', requestedBy: ctx.requestedBy || 'anonymous', fromCache: false, status: 'failed', errorCode: err.code, errorMessage: err.message, latencyMs })

  return { ok: false, code: err.code, message: err.message, retryable: err.retryable, retryAfterMs: err.retryAfterMs, status }
}
