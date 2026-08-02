/**
 * GET /api/admin/storefront-analytics
 * -----------------------------------
 * Super-admin only. Returns aggregated storefront analytics for EVERY
 * manufacturer plus a platform-wide roll-up.
 *
 * Query:
 *   ?days=7|30|90 (default 30)
 *   ?q=<search>    (filter by slug or business name)
 *   ?sort=views|scans|recent (default views)
 *
 * Response:
 *   { ok, days, totals: { views, scans, sellers },
 *     sellers: [ { id, slug, businessName, verified, views, scans, total, lastAt, byDay:[7] } ] }
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getDb } from '@/lib/db/mongo'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)

  const url = new URL(request.url)
  const daysParam = url.searchParams.get('days')
  const daysNum = daysParam !== null ? Number(daysParam) : 30
  const days = Math.max(1, Math.min(365, Number.isFinite(daysNum) && daysNum !== 0 ? daysNum : (daysNum === 0 ? 1 : 30)))
  const q    = String(url.searchParams.get('q') || '').trim().toLowerCase()
  const sort = String(url.searchParams.get('sort') || 'views')

  const since = new Date(); since.setUTCDate(since.getUTCDate() - (days - 1))
  const sinceKey = since.toISOString().slice(0, 10)

  const db = await getDb()

  // Aggregate storefront_events for the window: per-seller totals + a small
  // day breakdown that we'll trim client-side.
  const [rows, dailyRows] = await Promise.all([
    db.collection('storefront_events').aggregate([
      { $match: { dayKey: { $gte: sinceKey } } },
      { $group: {
          _id: '$sellerId',
          slug:   { $first: '$slug' },
          views:  { $sum: { $cond: [{ $eq: ['$kind', 'view'] }, 1, 0] } },
          scans:  { $sum: { $cond: [{ $eq: ['$kind', 'scan'] }, 1, 0] } },
          total:  { $sum: 1 },
          lastAt: { $max: '$at' },
        } },
    ]).toArray(),
    // Per-day per-seller counts for the last 7 days sparkline (kept small even
    // when the window is 30/90d — sparkline always shows the last 7d).
    (async () => {
      const s7 = new Date(); s7.setUTCDate(s7.getUTCDate() - 6)
      const s7key = s7.toISOString().slice(0, 10)
      return db.collection('storefront_events').aggregate([
        { $match: { dayKey: { $gte: s7key } } },
        { $group: {
            _id: { sellerId: '$sellerId', day: '$dayKey', kind: '$kind' },
            c: { $sum: 1 },
          } },
      ]).toArray()
    })(),
  ])

  // Join with users to attach businessName / verified.
  const ids = rows.map((r) => r._id).filter(Boolean)
  const users = await db.collection('users')
    .find({ id: { $in: ids } })
    .project({ _id: 0, id: 1, slug: 1, businessName: 1, name: 1, verified: 1, kycStatus: 1 })
    .toArray()
  const byId = new Map(users.map((u) => [u.id, u]))

  // Build per-seller sparkline (7 buckets).
  const sparkMap = new Map() // sellerId -> Map(day -> {views, scans})
  for (const r of dailyRows) {
    const sid = r._id.sellerId
    if (!sparkMap.has(sid)) sparkMap.set(sid, new Map())
    const m = sparkMap.get(sid)
    if (!m.has(r._id.day)) m.set(r._id.day, { views: 0, scans: 0 })
    if (r._id.kind === 'view') m.get(r._id.day).views += r.c
    if (r._id.kind === 'scan') m.get(r._id.day).scans += r.c
  }
  function sparkFor(sid) {
    const m = sparkMap.get(sid) || new Map()
    const arr = []
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(); d.setUTCDate(d.getUTCDate() - (6 - i))
      const key = d.toISOString().slice(0, 10)
      arr.push({ day: key, ...(m.get(key) || { views: 0, scans: 0 }) })
    }
    return arr
  }

  let sellers = rows.map((r) => {
    const u = byId.get(r._id) || {}
    return {
      id:           r._id,
      slug:         r.slug || u.slug || null,
      businessName: u.businessName || u.name || 'Unknown seller',
      verified:     !!u.verified || u.kycStatus === 'approved',
      views:  r.views  || 0,
      scans:  r.scans  || 0,
      total:  r.total  || 0,
      lastAt: r.lastAt || null,
      byDay:  sparkFor(r._id),
    }
  })

  // Search filter.
  if (q) {
    sellers = sellers.filter((s) => (
      (s.slug || '').toLowerCase().includes(q) ||
      (s.businessName || '').toLowerCase().includes(q)
    ))
  }

  // Sort.
  const cmp = {
    views:  (a, b) => b.views - a.views,
    scans:  (a, b) => b.scans - a.scans,
    total:  (a, b) => b.total - a.total,
    recent: (a, b) => String(b.lastAt || '').localeCompare(a.lastAt || ''),
  }
  sellers.sort(cmp[sort] || cmp.views)

  // Platform-wide totals.
  const totals = sellers.reduce(
    (acc, s) => ({ views: acc.views + s.views, scans: acc.scans + s.scans, sellers: acc.sellers + 1 }),
    { views: 0, scans: 0, sellers: 0 },
  )

  return json({ ok: true, days, totals, sellers })
}
