/**
 * RapidAPI — IDfy GST Verification provider.
 * Docs: https://rapidapi.com/idfy-idfy-default/api/gst-verification
 * Endpoint: POST /v3/tasks/sync/verify_with_source/ind_gst_certificate
 * Request body: { task_id, group_id, data: { gstin } }
 */
import { ok, fail, KYC_ERROR } from '../base'
import { randomUUID } from 'crypto'

const PROVIDER = 'rapidapi-idfy'
const KYC_TYPE = 'gst'
const DEFAULT_TIMEOUT_MS = 20000

function envHost() { return process.env.RAPIDAPI_GST_HOST || 'gst-verification.p.rapidapi.com' }
function envKey() { return process.env.RAPIDAPI_GST_KEY }

function stitchAddress(pob) {
  if (!pob || typeof pob !== 'object') return null
  const parts = [
    pob.address?.building_number,
    pob.address?.building_name,
    pob.address?.street,
    pob.address?.location,
    pob.address?.district,
    pob.address?.city,
    pob.address?.state,
    pob.address?.pincode,
  ].filter(Boolean)
  if (!parts.length && typeof pob === 'string') return pob
  return parts.length ? parts.join(', ') : null
}

function extractPincode(pob) {
  return pob?.address?.pincode || pob?.address?.pin || null
}
function extractState(pob) {
  return pob?.address?.state || null
}
function extractCity(pob) {
  return pob?.address?.city || pob?.address?.district || pob?.address?.location || null
}

/**
 * Verify a GSTIN via RapidAPI-hosted IDfy GST Verification.
 * @param {string} gstin - 15-char GSTIN.
 * @param {{timeoutMs?: number, signal?: AbortSignal}} opts
 */
export async function verifyGst(gstin, opts = {}) {
  const key = envKey()
  if (!key) {
    return fail(PROVIDER, KYC_TYPE, KYC_ERROR.UPSTREAM_ERROR, 'RAPIDAPI_GST_KEY is not configured on the server', { retryable: false })
  }

  const host = envHost()
  const url = `https://${host}/v3/tasks/sync/verify_with_source/ind_gst_certificate`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? DEFAULT_TIMEOUT_MS)
  const body = {
    task_id: opts.taskId || randomUUID(),
    group_id: opts.groupId || 'procur-kyc',
    data: { gstin: gstin.toUpperCase().trim() },
  }

  let res, json
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        'X-RapidAPI-Key': key,
        'X-RapidAPI-Host': host,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: opts.signal || controller.signal,
    })
    json = await res.json().catch(() => ({}))
  } catch (e) {
    clearTimeout(timer)
    if (e?.name === 'AbortError') {
      return fail(PROVIDER, KYC_TYPE, KYC_ERROR.NETWORK_ERROR, 'GST verification timed out', { retryable: true })
    }
    return fail(PROVIDER, KYC_TYPE, KYC_ERROR.NETWORK_ERROR, e?.message || 'Network error contacting GST provider', { retryable: true })
  } finally {
    clearTimeout(timer)
  }

  if (res.status === 429) return fail(PROVIDER, KYC_TYPE, KYC_ERROR.RATE_LIMITED, 'GST provider rate limit reached', { retryable: true, retryAfterMs: 5000, raw: json })
  if (res.status === 400) return fail(PROVIDER, KYC_TYPE, KYC_ERROR.INVALID_INPUT, json?.message || 'Malformed GSTIN request', { retryable: false, raw: json })
  if (res.status === 401 || res.status === 403) return fail(PROVIDER, KYC_TYPE, KYC_ERROR.UPSTREAM_ERROR, 'GST provider auth failed', { retryable: false, raw: json })
  if (res.status >= 500) return fail(PROVIDER, KYC_TYPE, KYC_ERROR.UPSTREAM_ERROR, `GST provider ${res.status}`, { retryable: true, raw: json })
  if (!res.ok) return fail(PROVIDER, KYC_TYPE, KYC_ERROR.UPSTREAM_ERROR, json?.message || `HTTP ${res.status}`, { retryable: false, raw: json })

  const so = json?.result?.source_output || {}
  const topStatus = json?.status
  const srcStatus = so?.status

  // Upstream GSP reports it is down.
  if (srcStatus === 'source_down' || srcStatus === 'source_error') {
    return fail(PROVIDER, KYC_TYPE, KYC_ERROR.SOURCE_DOWN, 'GST source is temporarily unavailable. Please retry in a moment.', { retryable: true, retryAfterMs: 4000, raw: json })
  }

  // GSTIN not found / invalid at source
  if (topStatus === 'failed' && !so?.legal_name) {
    return fail(PROVIDER, KYC_TYPE, KYC_ERROR.NOT_FOUND, 'GSTIN not found in the GST network.', { retryable: false, raw: json })
  }

  const pob = so?.principal_place_of_business_fields || {}
  const data = {
    gstin: so.gstin || body.data.gstin,
    legalName: so.legal_name || null,
    tradeName: so.trade_name || null,
    registrationStatus: so.gstin_status || so.status || 'Active',
    constitutionOfBusiness: so.constitution_of_business || null,
    taxpayerType: so.taxpayer_type || null,
    dateOfRegistration: so.date_of_registration || null,
    dateOfCancellation: so.date_of_cancellation || null,
    lastUpdatedAt: so.last_updated_date || null,
    natureOfBusiness: Array.isArray(so.nature_of_business_activity) ? so.nature_of_business_activity : (so.nature_of_business_activity ? [so.nature_of_business_activity] : []),
    stateJurisdictionCode: so.state_jurisdiction_code || null,
    centreJurisdiction: so.centre_jurisdiction || null,
    address: stitchAddress(pob),
    state: extractState(pob),
    city: extractCity(pob),
    pincode: extractPincode(pob),
    verifiedAt: new Date().toISOString(),
  }
  return ok(PROVIDER, KYC_TYPE, data, json)
}
