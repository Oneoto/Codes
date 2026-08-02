/**
 * Storefront analytics service.
 * -----------------------------
 * Tracks two lightweight signals:
 *   • kind='view' — organic hits on /store/{slug}
 *   • kind='scan' — arrivals via QR poster (URL carries ?src=qr)
 *
 * Storage: one row per event in `storefront_events`. Indexed on
 * (sellerId, at) for fast aggregation. Ip+kind+day dedup so a single
 * visitor doesn't inflate their own metric by refreshing 100 times.
 */
import { getDb } from '@/lib/db/mongo'
import { randomUUID } from 'crypto'

const VALID_KINDS = new Set(['view', 'scan'])

function dayKey(iso) {
  return iso.slice(0, 10) // YYYY-MM-DD
}

let _indexReady
async function ensureIndexes(db) {
  if (_indexReady) return
  _indexReady = (async () => {
    try {
      await db.collection('storefront_events').createIndex({ sellerId: 1, at: -1 })
      // Poster-tag aware dedup key: same IP scanning the same poster the same
      // day is one event, but the same IP scanning a DIFFERENT poster is two.
      await db.collection('storefront_events').createIndex(
        { sellerId: 1, kind: 1, dayKey: 1, ipHash: 1, posterTag: 1 },
        { unique: true, partialFilterExpression: { ipHash: { $type: 'string' } } },
      )
      await db.collection('storefront_events').createIndex({ sellerId: 1, posterTag: 1, at: -1 })
    } catch { /* index race in dev — safe to ignore */ }
  })()
  return _indexReady
}

/** Cheap FNV-1a hash so we can dedupe by IP without storing raw IPs. */
function hashIp(ip) {
  if (!ip) return null
  let h = 0x811c9dc5
  for (let i = 0; i < ip.length; i += 1) {
    h ^= ip.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16)
}

/**
 * Record a storefront event. Returns { ok, deduped }.
 * Silently ignores errors (analytics must never break the storefront).
 * @param {string} [args.posterTag] — poster ID from `?pt=` query param when the
 *   arrival came from a specific printed poster. Kept short (≤ 40 chars).
 */
export async function recordStorefrontEvent({ sellerId, slug, kind, ip, ua, referer, posterTag }) {
  if (!sellerId || !slug) return { ok: false }
  if (!VALID_KINDS.has(kind)) return { ok: false }
  try {
    const db = await getDb()
    await ensureIndexes(db)
    const at = new Date().toISOString()
    // Normalise the poster tag — keep only URL-safe chars, cap at 40, lowercase
    // so "Shop-Delhi" and "shop-delhi" don't spawn separate rows in analytics.
    let tag = null
    if (posterTag) {
      tag = String(posterTag).slice(0, 40).replace(/[^a-zA-Z0-9._-]/g, '').toLowerCase() || null
    }
    const doc = {
      id: randomUUID(),
      sellerId,
      slug,
      kind,
      at,
      dayKey: dayKey(at),
      ipHash: hashIp(ip),
      ua: (ua || '').slice(0, 200) || null,
      referer: (referer || '').slice(0, 300) || null,
      // Store `null` (never omit the field) so the compound unique index treats
      // "no poster tag" as one bucket, not many.
      posterTag: tag,
    }
    try {
      await db.collection('storefront_events').insertOne(doc)
      return { ok: true, deduped: false }
    } catch (err) {
      if (err?.code === 11000) return { ok: true, deduped: true }
      return { ok: false }
    }
  } catch {
    return { ok: false }
  }
}

/**
 * Aggregate stats for a seller. Returns totals + last-N days daily breakdown.
 * days defaults to 7.
 */
export async function getStorefrontAnalytics(sellerId, days = 7) {
  const db = await getDb()
  await ensureIndexes(db)
  const since = new Date(); since.setUTCDate(since.getUTCDate() - (days - 1))
  const sinceKey = since.toISOString().slice(0, 10)

  const [totalsAgg, byDayAgg] = await Promise.all([
    db.collection('storefront_events').aggregate([
      { $match: { sellerId } },
      { $group: { _id: '$kind', c: { $sum: 1 } } },
    ]).toArray(),
    db.collection('storefront_events').aggregate([
      { $match: { sellerId, dayKey: { $gte: sinceKey } } },
      { $group: { _id: { day: '$dayKey', kind: '$kind' }, c: { $sum: 1 } } },
    ]).toArray(),
  ])

  const totals = { views: 0, scans: 0 }
  for (const r of totalsAgg) {
    if (r._id === 'view') totals.views = r.c
    if (r._id === 'scan') totals.scans = r.c
  }

  // Fill every day in the window so the UI can just render a sparkline.
  const byDay = []
  const map = new Map()
  for (const r of byDayAgg) {
    const k = r._id.day
    if (!map.has(k)) map.set(k, { day: k, views: 0, scans: 0 })
    if (r._id.kind === 'view') map.get(k).views = r.c
    if (r._id.kind === 'scan') map.get(k).scans = r.c
  }
  for (let i = 0; i < days; i += 1) {
    const d = new Date(); d.setUTCDate(d.getUTCDate() - (days - 1 - i))
    const k = d.toISOString().slice(0, 10)
    byDay.push(map.get(k) || { day: k, views: 0, scans: 0 })
  }

  return { totals, byDay }
}

/**
 * Return per-poster analytics for a seller. Groups every scan/view event by
 * `posterTag` so the UI can show a leaderboard of which printed posters are
 * actually pulling in traffic.
 *
 * Rows without a poster tag are aggregated under the special bucket
 * `posterTag: null` and surfaced to the caller with an explicit label.
 */
export async function getPosterBreakdown(sellerId) {
  const db = await getDb()
  await ensureIndexes(db)
  const rows = await db.collection('storefront_events').aggregate([
    { $match: { sellerId } },
    { $group: {
        _id: { tag: '$posterTag', kind: '$kind' },
        c: { $sum: 1 },
        lastAt: { $max: '$at' },
        firstAt: { $min: '$at' },
      } },
  ]).toArray()

  // Flatten { tag: { views, scans, lastAt, firstAt } }
  const bucket = new Map()
  for (const r of rows) {
    const key = r._id.tag || '__none__'
    const b = bucket.get(key) || { tag: r._id.tag || null, views: 0, scans: 0, lastAt: null, firstAt: null }
    if (r._id.kind === 'view') b.views = r.c
    if (r._id.kind === 'scan') b.scans = r.c
    b.lastAt  = maxIso(b.lastAt, r.lastAt)
    b.firstAt = minIso(b.firstAt, r.firstAt)
    bucket.set(key, b)
  }
  const items = Array.from(bucket.values()).map((b) => ({
    ...b,
    total: (b.views || 0) + (b.scans || 0),
  }))
  // Sort: tagged posters first (by scan volume), then the untagged bucket at the end.
  items.sort((a, b) => {
    if (!a.tag && b.tag)  return  1
    if ( a.tag && !b.tag) return -1
    return (b.scans - a.scans) || (b.total - a.total) || 0
  })
  return items
}

function maxIso(a, b) { if (!a) return b; if (!b) return a; return a > b ? a : b }
function minIso(a, b) { if (!a) return b; if (!b) return a; return a < b ? a : b }
