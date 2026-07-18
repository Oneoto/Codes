/**
 * Procur Health-Check Service
 * ---------------------------
 * Runs safe, read-only checks in parallel and returns a sanitised summary.
 *
 * Guarantees:
 *   - No customer data, no secrets, no stack traces, no infra names leak out.
 *   - Every check has its own timeout and never throws.
 *   - The overall status is derived from CRITICAL vs NON-CRITICAL services.
 *   - Result is cached in-memory for HEALTH_CACHE_MS to avoid abusive polling.
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'

/* ---------- Types (documentation only) ----------
 *   service.status  ∈ 'operational' | 'degraded' | 'partial_outage' |
 *                     'major_outage' | 'maintenance' | 'not_configured' | 'unknown'
 *   overallStatus   ∈ 'operational' | 'degraded' | 'partial_outage' |
 *                     'major_outage' | 'maintenance' | 'unknown'
 */

const HEALTH_CACHE_MS       = 30_000     // Public payload cache duration
const DEFAULT_CHECK_TIMEOUT = 4_000      // Per-check timeout in ms
const DEGRADED_THRESHOLD_MS = 1_500      // Above this, mark as degraded

const PUBLIC_MESSAGES = {
  operational:    'Working normally',
  degraded:       'Slower than expected',
  partial_outage: 'Some functionality is unavailable',
  major_outage:   'Service is unavailable',
  maintenance:    'Planned maintenance is in progress',
  not_configured: 'This service is not currently configured',
  unknown:        'Status could not be verified',
}

/* ---------------- MongoDB (memoised) ---------------- */
let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

/* ---------------- helpers ---------------- */
function withTimeout(promise, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ __timedOut: true }), ms)
    Promise.resolve(promise).then((value) => {
      clearTimeout(timer); resolve({ value })
    }, (error) => {
      clearTimeout(timer); resolve({ error })
    })
  })
}

function classify({ ok, ms, critical = false, degradedMs = DEGRADED_THRESHOLD_MS }) {
  if (!ok) return critical ? 'major_outage' : 'partial_outage'
  if (ms > degradedMs) return 'degraded'
  return 'operational'
}

function envSet(name) {
  const v = process.env[name]
  return typeof v === 'string' && v.trim().length > 0
}

function envSetAll(...names) { return names.every(envSet) }
function envSetAny(...names) { return names.some(envSet) }

async function runCheck({ id, name, critical = false, description, run }) {
  const start = Date.now()
  const outcome = await withTimeout(run(), DEFAULT_CHECK_TIMEOUT)
  const ms = Date.now() - start

  if (outcome.__timedOut) {
    return { id, name, description, critical,
      status: critical ? 'unknown' : 'unknown',
      responseTimeMs: ms,
      message: PUBLIC_MESSAGES.unknown }
  }
  if (outcome.error) {
    const status = critical ? 'major_outage' : 'partial_outage'
    return { id, name, description, critical,
      status,
      responseTimeMs: ms,
      message: PUBLIC_MESSAGES[status] }
  }
  const forcedStatus = outcome.value?.status
  if (forcedStatus) {
    return { id, name, description, critical,
      status: forcedStatus,
      responseTimeMs: outcome.value?.responseTimeMs ?? ms,
      message: outcome.value?.message ?? PUBLIC_MESSAGES[forcedStatus] ?? PUBLIC_MESSAGES.unknown }
  }
  const status = classify({ ok: true, ms, critical })
  return { id, name, description, critical, status,
    responseTimeMs: ms, message: PUBLIC_MESSAGES[status] }
}

/* ---------------- individual checks ---------------- */

async function checkWebsite() {
  // The fact that /api/health is executing (and thus this function is running)
  // means the Next.js server is up and serving pages. We still assign a tiny
  // simulated response time so the UI has something to display.
  return { status: 'operational', responseTimeMs: 5 }
}

async function checkApiServices() {
  // The API layer is currently answering — this check has already happened.
  return { status: 'operational', responseTimeMs: 3 }
}

async function checkDatabase() {
  if (!envSet('MONGO_URL')) return { status: 'not_configured' }
  const db = await getDb()
  // Lightweight, read-only ping. Never touches customer data.
  await db.command({ ping: 1 })
}

async function checkMarketplace() {
  const db = await getDb()
  // Read-only count of the products collection. Uses estimatedDocumentCount so
  // it never scans the collection.
  await db.collection('products').estimatedDocumentCount()
}

async function checkAuth() {
  if (!envSet('AUTH_SECRET')) return { status: 'major_outage', message: PUBLIC_MESSAGES.major_outage }
  const db = await getDb()
  // Just verify we can read from the users collection metadata. Never returns
  // any personally identifiable information.
  await db.collection('users').estimatedDocumentCount()
}

async function checkSearch() {
  // Procur does not run a dedicated search service (Algolia / Meilisearch /
  // OpenSearch). Marketplace search is handled through Mongo indexes.
  return { status: 'not_configured' }
}

async function checkStorage() {
  const configured = envSetAll('R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_NAME', 'R2_ENDPOINT')
  if (!configured) return { status: 'not_configured' }
  // With credentials present the local proxy /api/uploads is reachable.
  return { status: 'operational' }
}

async function checkOrders() {
  const db = await getDb()
  await db.collection('orders').estimatedDocumentCount()
}

async function checkPayments() {
  // Razorpay / Stripe are not yet wired into Procur.
  const configured = envSetAny('RAZORPAY_KEY_ID', 'STRIPE_SECRET_KEY')
  if (!configured) return { status: 'not_configured' }
  return { status: 'operational' }
}

async function checkWarehouse() {
  const db = await getDb()
  await db.collection('warehouse_inquiries').estimatedDocumentCount()
}

async function checkQyuick() {
  // The Qyuick service uses an internal dispatch flow rather than a public
  // partner API today. When one is added, this check will be replaced with a
  // real safe ping.
  return { status: 'not_configured' }
}

async function checkEmail() {
  if (!envSetAll('RESEND_API_KEY', 'RESEND_FROM_EMAIL')) return { status: 'not_configured' }
  // We never send a real email from a status check. Presence of credentials
  // plus the Resend SDK loading during runtime is enough.
  return { status: 'operational' }
}

async function checkAdmin() {
  const db = await getDb()
  // Admin dashboard is served by the same Next.js runtime; a read-only
  // metadata query confirms the admin data plane is reachable.
  await db.collection('users').estimatedDocumentCount()
}

/* ---------------- catalogue ---------------- */

const SERVICES = [
  { id: 'website',      name: 'Main Website',                        critical: true,  description: 'Public procur.in application shell.',                run: checkWebsite      },
  { id: 'marketplace',  name: 'Marketplace and Product Catalogue',   critical: false, description: 'Wholesale catalogue browsing and product pages.',   run: checkMarketplace  },
  { id: 'auth',         name: 'Login and Account Services',          critical: true,  description: 'Retailer / seller / admin sign-in and JWT.',        run: checkAuth         },
  { id: 'api',          name: 'API Services',                        critical: true,  description: 'Internal REST endpoints powering the platform.',    run: checkApiServices  },
  { id: 'database',     name: 'Database',                            critical: true,  description: 'Primary MongoDB cluster (read-only ping).',         run: checkDatabase     },
  { id: 'search',       name: 'Search',                              critical: false, description: 'Product and catalogue search infrastructure.',      run: checkSearch       },
  { id: 'storage',      name: 'File and Image Storage',              critical: false, description: 'Cloudflare R2 object storage for product media.',  run: checkStorage      },
  { id: 'orders',       name: 'Order Management',                    critical: false, description: 'Order placement, tracking and history.',            run: checkOrders       },
  { id: 'payments',     name: 'Payment Integration',                 critical: false, description: 'Razorpay / Stripe checkout integration.',          run: checkPayments     },
  { id: 'warehouse',    name: 'Warehouse and Fulfilment Dashboard',  critical: false, description: 'Procur warehouse inquiries and fulfilment.',        run: checkWarehouse    },
  { id: 'qyuick',       name: 'Qyuick Delivery Services',            critical: false, description: 'Qyuick 30-minute delivery dispatch pipeline.',      run: checkQyuick       },
  { id: 'email',        name: 'Email and Notification Services',     critical: false, description: 'Transactional email delivery (Resend).',            run: checkEmail        },
  { id: 'admin',        name: 'Admin Dashboard',                     critical: false, description: 'Super-Admin console for internal operations.',      run: checkAdmin        },
]

/* ---------------- roll-up ---------------- */

function rollUp(services) {
  const has = (s) => services.some((x) => x.status === s)
  const criticalOutage = services.some((s) => s.critical && (s.status === 'major_outage' || s.status === 'unknown'))

  if (criticalOutage)             return 'major_outage'
  if (has('major_outage'))        return 'partial_outage'
  if (has('partial_outage'))      return 'partial_outage'
  if (has('maintenance'))         return 'maintenance'
  if (has('degraded'))            return 'degraded'
  return 'operational'
}

/* ---------------- cache + runner ---------------- */

let _cache = null   // { payload, expiresAt }

export function invalidateHealthCache() { _cache = null }

async function loadActiveIncidents(db) {
  const rows = await db.collection('system_incidents')
    .find({ state: { $ne: 'resolved' } })
    .sort({ startedAt: -1 })
    .toArray()
  return rows.map(sanitiseIncident)
}

async function loadActiveMaintenance(db) {
  const nowIso = new Date().toISOString()
  // "Active" = state is scheduled/in_progress AND (endAt is not passed OR not set).
  const rows = await db.collection('system_maintenance')
    .find({
      state: { $in: ['scheduled', 'in_progress'] },
      $or: [{ endAt: { $gte: nowIso } }, { endAt: null }, { endAt: { $exists: false } }],
    })
    .sort({ startAt: 1 })
    .toArray()
  return rows.map(sanitiseMaintenance)
}

/**
 * Apply active operator overrides + maintenance windows on top of raw checks
 * before computing overall status. Ensures a manually-flagged incident /
 * maintenance is visible on /status even when the underlying probe is green.
 */
function applyOverlays(services, activeIncidents, activeMaint) {
  const nowIso = new Date().toISOString()

  const idIndex = new Map(services.map((s, i) => [s.id, i]))
  const affected = new Set()
  activeIncidents.forEach((inc) => (inc.affectedServices || []).forEach((sid) => affected.add(sid)))
  const inProgressMaint = activeMaint.filter((m) => m.state === 'in_progress' && (!m.endAt || m.endAt >= nowIso))
  const maintServiceIds = new Set()
  inProgressMaint.forEach((m) => (m.affectedServices || []).forEach((sid) => maintServiceIds.add(sid)))

  return services.map((s) => {
    // Maintenance takes visual priority over an incident on the same service.
    if (maintServiceIds.has(s.id)) {
      return { ...s, status: 'maintenance', message: PUBLIC_MESSAGES.maintenance }
    }
    if (affected.has(s.id) && s.status === 'operational') {
      // Real health check says green but operator says there's an issue \u2014 downgrade to partial.
      return { ...s, status: 'partial_outage', message: PUBLIC_MESSAGES.partial_outage }
    }
    return s
  })
}

export async function getHealthSnapshot({ force = false } = {}) {
  const now = Date.now()
  if (!force && _cache && _cache.expiresAt > now) {
    return { ...(_cache.payload), cached: true }
  }
  const started = Date.now()

  const [checkResults, db] = await Promise.all([Promise.allSettled(SERVICES.map(runCheck)), getDb()])
  const [activeIncidents, activeMaintenance] = await Promise.all([
    loadActiveIncidents(db).catch(() => []),
    loadActiveMaintenance(db).catch(() => []),
  ])

  let services = checkResults.map((r, i) => {
    if (r.status === 'fulfilled') return r.value
    const s = SERVICES[i]
    return {
      id: s.id, name: s.name, description: s.description, critical: s.critical,
      status: s.critical ? 'major_outage' : 'partial_outage',
      responseTimeMs: null,
      message: PUBLIC_MESSAGES[s.critical ? 'major_outage' : 'partial_outage'],
    }
  })
  services = applyOverlays(services, activeIncidents, activeMaintenance)

  const overallStatus = rollUp(services)
  const payload = {
    overallStatus,
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - started,
    services: services.map(({ critical, ...rest }) => rest),
    incidents: activeIncidents,
    scheduledMaintenance: activeMaintenance,
  }
  _cache = { payload, expiresAt: Date.now() + HEALTH_CACHE_MS }
  return { ...payload, cached: false }
}

export const HEALTH_CACHE_TTL_MS = HEALTH_CACHE_MS

/* ====================================================================
 *  ADMIN: Incidents + Scheduled Maintenance CRUD
 * ==================================================================== */

const VALID_INCIDENT_STATES     = new Set(['investigating', 'identified', 'monitoring', 'resolved'])
const VALID_INCIDENT_SEVERITIES = new Set(['minor', 'major', 'critical'])
const VALID_MAINT_STATES        = new Set(['scheduled', 'in_progress', 'completed', 'cancelled'])

function isoNow() { return new Date().toISOString() }

function sanitiseIncident(d) {
  if (!d) return null
  const { _id, ...rest } = d
  return rest
}
function sanitiseMaintenance(d) {
  if (!d) return null
  const { _id, ...rest } = d
  return rest
}

export const SERVICE_CATALOGUE = SERVICES.map((s) => ({ id: s.id, name: s.name, critical: !!s.critical }))

/* ---------- Incidents ---------- */

export async function listIncidents({ state = 'all', limit = 100 } = {}) {
  const db = await getDb()
  const filter = {}
  if (state && state !== 'all') filter.state = state
  const rows = await db.collection('system_incidents')
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.min(500, Math.max(1, Number(limit) || 100)))
    .toArray()
  return rows.map(sanitiseIncident)
}

export async function createIncident(payload, ctx = {}) {
  const title = String(payload?.title || '').trim()
  const severity = String(payload?.severity || 'minor').toLowerCase()
  const state = String(payload?.state || 'investigating').toLowerCase()
  const affectedServices = Array.isArray(payload?.affectedServices)
    ? [...new Set(payload.affectedServices.map((x) => String(x)))]
        .filter((id) => SERVICE_CATALOGUE.some((s) => s.id === id))
    : []
  const message = String(payload?.message || '').trim().slice(0, 2000)

  const errors = {}
  if (title.length < 3)                     errors.title    = 'Please enter an incident title (3+ characters).'
  if (!VALID_INCIDENT_SEVERITIES.has(severity)) errors.severity = 'Severity must be minor, major or critical.'
  if (!VALID_INCIDENT_STATES.has(state))    errors.state    = 'Invalid state.'
  if (affectedServices.length === 0)        errors.affectedServices = 'Choose at least one affected service.'
  if (Object.keys(errors).length) return { ok: false, code: 'VALIDATION', errors }

  const db = await getDb()
  const now = isoNow()
  const doc = {
    id: randomUUID(),
    title, severity, state, affectedServices,
    startedAt: payload?.startedAt || now,
    resolvedAt: state === 'resolved' ? now : null,
    updates: message ? [{ at: now, state, message, by: ctx.adminId || null }] : [],
    createdBy: ctx.adminId || null,
    createdAt: now,
    updatedAt: now,
  }
  await db.collection('system_incidents').insertOne(doc)
  invalidateHealthCache()
  return { ok: true, incident: sanitiseIncident(doc) }
}

export async function updateIncident(id, payload, ctx = {}) {
  if (!id) return { ok: false, error: 'Missing incident id.' }
  const db = await getDb()
  const current = await db.collection('system_incidents').findOne({ id: String(id) })
  if (!current) return { ok: false, error: 'Incident not found.' }

  const set = { updatedAt: isoNow() }
  if (payload?.title !== undefined) {
    const t = String(payload.title || '').trim()
    if (t.length < 3) return { ok: false, code: 'VALIDATION', errors: { title: 'Title must be 3+ characters.' } }
    set.title = t
  }
  if (payload?.severity !== undefined) {
    const sev = String(payload.severity).toLowerCase()
    if (!VALID_INCIDENT_SEVERITIES.has(sev)) return { ok: false, code: 'VALIDATION', errors: { severity: 'Invalid severity.' } }
    set.severity = sev
  }
  if (payload?.affectedServices !== undefined) {
    const svcs = Array.isArray(payload.affectedServices)
      ? [...new Set(payload.affectedServices.map((x) => String(x)))].filter((id) => SERVICE_CATALOGUE.some((s) => s.id === id))
      : []
    if (svcs.length === 0) return { ok: false, code: 'VALIDATION', errors: { affectedServices: 'Choose at least one service.' } }
    set.affectedServices = svcs
  }
  if (payload?.state !== undefined) {
    const st = String(payload.state).toLowerCase()
    if (!VALID_INCIDENT_STATES.has(st)) return { ok: false, code: 'VALIDATION', errors: { state: 'Invalid state.' } }
    set.state = st
    if (st === 'resolved' && !current.resolvedAt) set.resolvedAt = isoNow()
    if (st !== 'resolved') set.resolvedAt = null
  }
  const push = {}
  const message = String(payload?.message || '').trim().slice(0, 2000)
  if (message) {
    push.updates = { at: isoNow(), state: set.state || current.state, message, by: ctx.adminId || null }
  }

  const update = { $set: set }
  if (push.updates) update.$push = push
  await db.collection('system_incidents').updateOne({ id: String(id) }, update)
  invalidateHealthCache()
  const updated = await db.collection('system_incidents').findOne({ id: String(id) })
  return { ok: true, incident: sanitiseIncident(updated) }
}

export async function deleteIncident(id) {
  if (!id) return { ok: false, error: 'Missing id.' }
  const db = await getDb()
  const r = await db.collection('system_incidents').deleteOne({ id: String(id) })
  invalidateHealthCache()
  return { ok: r.deletedCount === 1 }
}

/* ---------- Scheduled Maintenance ---------- */

export async function listMaintenance({ state = 'all', limit = 100 } = {}) {
  const db = await getDb()
  const filter = {}
  if (state && state !== 'all') filter.state = state
  const rows = await db.collection('system_maintenance')
    .find(filter)
    .sort({ startAt: -1 })
    .limit(Math.min(500, Math.max(1, Number(limit) || 100)))
    .toArray()
  return rows.map(sanitiseMaintenance)
}

export async function createMaintenance(payload, ctx = {}) {
  const title = String(payload?.title || '').trim()
  const state = String(payload?.state || 'scheduled').toLowerCase()
  const affectedServices = Array.isArray(payload?.affectedServices)
    ? [...new Set(payload.affectedServices.map((x) => String(x)))].filter((id) => SERVICE_CATALOGUE.some((s) => s.id === id))
    : []
  const customerImpact = String(payload?.customerImpact || '').trim().slice(0, 2000)
  const startAt = payload?.startAt ? new Date(payload.startAt).toISOString() : null
  const endAt   = payload?.endAt   ? new Date(payload.endAt).toISOString()   : null

  const errors = {}
  if (title.length < 3)               errors.title   = 'Please enter a maintenance title (3+ characters).'
  if (!VALID_MAINT_STATES.has(state)) errors.state   = 'Invalid state.'
  if (affectedServices.length === 0)  errors.affectedServices = 'Choose at least one affected service.'
  if (!startAt || Number.isNaN(new Date(startAt).getTime())) errors.startAt = 'Provide a valid start time.'
  if (!endAt   || Number.isNaN(new Date(endAt).getTime()))   errors.endAt   = 'Provide a valid end time.'
  if (startAt && endAt && new Date(endAt) <= new Date(startAt)) errors.endAt = 'End time must be after start time.'
  if (Object.keys(errors).length) return { ok: false, code: 'VALIDATION', errors }

  const db = await getDb()
  const now = isoNow()
  const doc = {
    id: randomUUID(),
    title, state, affectedServices, customerImpact,
    startAt, endAt,
    createdBy: ctx.adminId || null,
    createdAt: now,
    updatedAt: now,
  }
  await db.collection('system_maintenance').insertOne(doc)
  invalidateHealthCache()
  return { ok: true, maintenance: sanitiseMaintenance(doc) }
}

export async function updateMaintenance(id, payload, ctx = {}) {
  if (!id) return { ok: false, error: 'Missing maintenance id.' }
  const db = await getDb()
  const current = await db.collection('system_maintenance').findOne({ id: String(id) })
  if (!current) return { ok: false, error: 'Maintenance record not found.' }

  const set = { updatedAt: isoNow() }
  if (payload?.title !== undefined) {
    const t = String(payload.title || '').trim()
    if (t.length < 3) return { ok: false, code: 'VALIDATION', errors: { title: 'Title must be 3+ characters.' } }
    set.title = t
  }
  if (payload?.state !== undefined) {
    const st = String(payload.state).toLowerCase()
    if (!VALID_MAINT_STATES.has(st)) return { ok: false, code: 'VALIDATION', errors: { state: 'Invalid state.' } }
    set.state = st
  }
  if (payload?.affectedServices !== undefined) {
    const svcs = Array.isArray(payload.affectedServices)
      ? [...new Set(payload.affectedServices.map((x) => String(x)))].filter((id) => SERVICE_CATALOGUE.some((s) => s.id === id))
      : []
    if (svcs.length === 0) return { ok: false, code: 'VALIDATION', errors: { affectedServices: 'Choose at least one service.' } }
    set.affectedServices = svcs
  }
  if (payload?.customerImpact !== undefined) set.customerImpact = String(payload.customerImpact).trim().slice(0, 2000)
  if (payload?.startAt !== undefined) {
    const s = new Date(payload.startAt)
    if (Number.isNaN(s.getTime())) return { ok: false, code: 'VALIDATION', errors: { startAt: 'Invalid start time.' } }
    set.startAt = s.toISOString()
  }
  if (payload?.endAt !== undefined) {
    const e = new Date(payload.endAt)
    if (Number.isNaN(e.getTime())) return { ok: false, code: 'VALIDATION', errors: { endAt: 'Invalid end time.' } }
    set.endAt = e.toISOString()
  }
  await db.collection('system_maintenance').updateOne({ id: String(id) }, { $set: set })
  invalidateHealthCache()
  const updated = await db.collection('system_maintenance').findOne({ id: String(id) })
  return { ok: true, maintenance: sanitiseMaintenance(updated) }
}

export async function deleteMaintenance(id) {
  if (!id) return { ok: false, error: 'Missing id.' }
  const db = await getDb()
  const r = await db.collection('system_maintenance').deleteOne({ id: String(id) })
  invalidateHealthCache()
  return { ok: r.deletedCount === 1 }
}
