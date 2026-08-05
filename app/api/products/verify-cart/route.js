/**
 * POST /api/products/verify-cart
 * -------------------------------
 * Given the retailer's current cart lines, verify against the live catalog
 * and flag any items whose price / carton size / availability has drifted
 * since they were added. The frontend uses this to nudge the retailer with
 * a "This item was updated" badge and a one-tap "Fix" action.
 *
 * Body:  { items: [{ sku, mrp?, quantity, pairsPerCarton? }, ...] }
 * Returns:
 *   { ok:true, items:[ {
 *       sku, found, name, current:{ mrp, pairsPerCarton, available },
 *       issues:['price_changed'|'moq_mismatch'|'unavailable'|'carton_changed'|'not_found']
 *     }, ... ] }
 *
 * Public — cart validation runs before login is strictly required (e.g.,
 * during the guest cart flow) so no session gate here. The endpoint only
 * READS product data.
 */
import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/mongo'
import { normaliseDistribution } from '@/lib/products/product-service'
import { retailerPriceOf } from '@/lib/pricing/commission'

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function POST(request) {
  let body
  try { body = await request.json() } catch { return json({ ok: false, error: 'Invalid JSON body.' }, 400) }

  const items = Array.isArray(body?.items) ? body.items : []
  if (items.length === 0) return json({ ok: true, items: [] })

  const skus = [...new Set(items.map((it) => String(it?.sku || '')).filter(Boolean))].slice(0, 200)
  if (skus.length === 0) return json({ ok: true, items: [] })

  const db = await getDb()
  const rows = await db.collection('products')
    .find(
      { $or: [{ id: { $in: skus } }, { sku: { $in: skus } }] },
      { projection: { _id: 0, id: 1, sku: 1, name: 1, mrp: 1, pairsPerCarton: 1, sizes: 1, sizeDistribution: 1, status: 1 } },
    )
    .toArray()

  // Index by BOTH id and sku so the cart's `sku` field (which we historically
  // fill with product.id) resolves correctly regardless of what the caller sent.
  const byId  = new Map(rows.map((r) => [r.id, r]))
  const bySku = new Map(rows.map((r) => [r.sku, r]))

  const out = items.map((it) => {
    const key = String(it?.sku || '')
    const row = byId.get(key) || bySku.get(key) || null
    if (!row) {
      return { sku: key, found: false, issues: ['not_found'] }
    }
    const ppc = Number(row.pairsPerCarton) > 0 ? Number(row.pairsPerCarton) : 16
    // Sanitize applies retailerPriceOf() markup on top of the stored base
    // MRP — the client always sees / stores the marked-up value, so compare
    // against that same number here.
    const currentMrp = retailerPriceOf(Number(row.mrp) || 0)
    const available = (row.status || 'published') === 'published'

    const issues = []
    if (!available) issues.push('unavailable')

    // Price drift — only flag when the client had a stored mrp and it's
    // different from the current one.
    const oldMrp = Number(it?.mrp) || 0
    if (oldMrp > 0 && currentMrp > 0 && oldMrp !== currentMrp) {
      issues.push('price_changed')
    }

    // Carton size drift — the manufacturer may have re-cartoned this SKU
    // via the bulk-ratio tool after the retailer added it to their cart.
    const oldPpc = Number(it?.pairsPerCarton) || 0
    if (oldPpc > 0 && oldPpc !== ppc) issues.push('carton_changed')

    // MOQ mismatch — the current quantity must be a whole-carton multiple.
    const q = Number(it?.quantity) || 0
    if (q > 0 && (q < ppc || q % ppc !== 0)) issues.push('moq_mismatch')

    // Suggest a snapped quantity + refreshed size distribution so the
    // client can apply a one-tap fix.
    const cartons = Math.max(1, Math.round(q / ppc) || 1)
    const suggestedQty = cartons * ppc
    const suggestedDistribution = normaliseDistribution(row.sizeDistribution, row.sizes || [], ppc)
    const suggestedBreakdown = {}
    for (const [s, per] of Object.entries(suggestedDistribution)) {
      const n = Number(per) * cartons
      if (n > 0) suggestedBreakdown[s] = n
    }

    return {
      sku: key,
      found: true,
      name: row.name,
      current: { mrp: currentMrp, pairsPerCarton: ppc, available },
      suggested: { quantity: suggestedQty, cartons, sizeBreakdown: suggestedBreakdown },
      issues,
    }
  })

  return json({ ok: true, items: out })
}
