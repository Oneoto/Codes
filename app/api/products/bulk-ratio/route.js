/**
 * POST /api/products/bulk-ratio
 * -----------------------------
 * Manufacturer-only batch tool: apply the same carton size + size-wise pair
 * distribution across MANY products in a single call.
 *
 * Body:
 *   {
 *     productIds:       [uuid, uuid, ...],            (required, 1-500)
 *     pairsPerCarton:   number (>=1),                 (required)
 *     sizeDistribution: object | "6:2, 7:4, …" | null (optional)
 *   }
 *
 * For every product owned by the calling manufacturer, updates
 *   pairsPerCarton, moq (= pairsPerCarton if it was auto-derived), and
 *   sizeDistribution (normalised against that product's own `sizes[]`).
 *
 * Products the manufacturer doesn't own are silently skipped and reported
 * back in `skipped`. Invalid ratios (sum != pairsPerCarton) fall back to
 * an even split — same rule the retailer page already uses.
 *
 * Returns { ok, updated, skipped, results:[ { id, ok, sizeDistribution } ] }
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getDb } from '@/lib/db/mongo'
import { normaliseDistribution } from '@/lib/products/product-service'
import { logAdmin } from '@/lib/audit/audit-service'

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
  // Manufacturers only (admin / sub-admin can use /api/admin/products/... instead).
  if (s.role !== 'manufacturer') {
    return json({ ok: false, error: 'Only manufacturers can bulk-update their catalog.' }, 403)
  }

  let body
  try { body = await request.json() } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400) }

  const ids = Array.isArray(body?.productIds)
    ? body.productIds.map((x) => String(x)).filter(Boolean)
    : []
  if (ids.length === 0)  return json({ ok: false, error: 'Select at least one product.' }, 400)
  if (ids.length > 500)  return json({ ok: false, error: 'Please split this into batches of 500 or fewer.' }, 400)

  const ppcRaw = Number(body?.pairsPerCarton)
  if (!Number.isInteger(ppcRaw) || ppcRaw < 1) {
    return json({ ok: false, code: 'INVALID_PPC', error: 'Pairs per carton must be a whole number ≥ 1.' }, 400)
  }
  const pairsPerCarton = ppcRaw
  const rawRatio = body?.sizeDistribution

  const db = await getDb()
  // Load candidate products and only touch the ones this manufacturer owns.
  const owned = await db.collection('products')
    .find({ id: { $in: ids }, 'manufacturer.id': s.userId })
    .project({ _id: 0, id: 1, sizes: 1, name: 1 })
    .toArray()
  const ownedIds = new Set(owned.map((p) => p.id))
  const skipped  = ids.filter((id) => !ownedIds.has(id))

  const results = []
  const bulkOps = []
  const now     = new Date()

  for (const p of owned) {
    // Normalise ratio against THIS product's sizes so keys that don't
    // apply get dropped and missing keys get auto-split.
    const sd = normaliseDistribution(rawRatio, p.sizes || [], pairsPerCarton)
    bulkOps.push({
      updateOne: {
        filter: { id: p.id, 'manufacturer.id': s.userId },
        update: {
          $set: {
            pairsPerCarton,
            moq: pairsPerCarton,
            sizeDistribution: sd,
            updatedAt: now,
          },
        },
      },
    })
    results.push({ id: p.id, name: p.name, ok: true, sizeDistribution: sd })
  }

  if (bulkOps.length > 0) {
    await db.collection('products').bulkWrite(bulkOps, { ordered: false })
  }

  logAdmin({
    actor: { userId: s.userId, name: s.name, email: s.email, role: s.role },
    action: 'manufacturer.products.bulk_ratio',
    entity: 'product',
    summary: `Bulk-set carton ratio on ${results.length} product${results.length === 1 ? '' : 's'} (pairsPerCarton=${pairsPerCarton}).`,
    meta: { pairsPerCarton, updatedIds: results.map((r) => r.id).slice(0, 50), skippedCount: skipped.length },
    req: request,
  }).catch(() => {})

  return json({
    ok: true,
    updated: results.length,
    skipped: skipped.length,
    results,
  })
}
