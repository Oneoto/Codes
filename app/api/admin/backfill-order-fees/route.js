/**
 * POST /api/admin/backfill-order-fees
 * GET  /api/admin/backfill-order-fees   (preview / dry-run)
 * ---------------------------------------------------------
 * One-shot maintenance migration that backfills the Platform Fee (₹49) and
 * Handling Fee (₹9) on LEGACY orders that were created before those fees were
 * introduced.
 *
 * Scope:
 *   - `orders` collection (parent retailer orders) — safe to run repeatedly.
 *   - Optionally cascades a marker into `seller_orders` (they don't carry the
 *     platform/handling fee on their doc — those live only on the parent).
 *
 * Idempotency:
 *   - We stamp `feesBackfilledAt` on every doc we touch. Runs never re-apply
 *     to an already-stamped doc.
 *   - Orders that ALREADY carry a non-zero platformFee AND handlingFee are
 *     left untouched (and also stamped, so they're skipped forever).
 *
 * Recompute rule for legacy docs:
 *   newPlatformFee = settings.platformFeeInr  (default ₹49)
 *   newHandlingFee = settings.handlingFeeInr  (default ₹9)
 *   newTotal       = subtotal + gst + newPlatformFee + newHandlingFee
 *                  + (existing shipping || 0) - (existing discount || 0)
 *   Anything below 0 is clamped to 0.
 *
 * We intentionally DO NOT recompute GST from live settings — the GST snapshot
 * on the order is legally binding at the moment the order was placed.
 *
 * Auth: admin / super-admin only.
 * Body (POST): { confirm: "BACKFILL-FEES", dryRun?: boolean }
 */
import { json } from '@/lib/api/helpers'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getPlatformSettings } from '@/lib/platform/settings-service'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'
import { logAdmin } from '@/lib/audit/audit-service'

async function getDb() { return _sharedGetDb() }


function needsBackfill(order) {
  if (!order || !order.totals) return false
  const t = order.totals
  const hasItems = Array.isArray(order.items) && order.items.length > 0
  if (!hasItems) return false
  if (order.feesBackfilledAt) return false
  const p = Number(t.platformFee || 0)
  const h = Number(t.handlingFee || 0)
  return p === 0 || h === 0
}

async function scan(db) {
  const rows = await db.collection('orders')
    .find({ feesBackfilledAt: { $exists: false } })
    .project({ id: 1, orderNumber: 1, totals: 1, items: 1, createdAt: 1, retailerEmail: 1 })
    .toArray()
  const eligible = []
  const alreadyOk = []
  for (const r of rows) {
    if (needsBackfill(r)) eligible.push(r)
    else alreadyOk.push(r)
  }
  const totalDocs = await db.collection('orders').countDocuments({})
  const alreadyStamped = await db.collection('orders').countDocuments({ feesBackfilledAt: { $exists: true } })
  return { eligible, alreadyOk, totalDocs, alreadyStamped }
}

function recomputeTotals(oldTotals, platformFeeInr, handlingFeeInr) {
  const subtotal   = Math.max(0, Number(oldTotals.subtotal   || 0))
  const gst        = Math.max(0, Number(oldTotals.gst        || 0))
  const shipping   = Math.max(0, Number(oldTotals.shipping   || 0))
  const discount   = Math.max(0, Number(oldTotals.discount   || 0))
  const totalCount = Math.max(0, Number(oldTotals.totalCount || 0))
  const platformFee = platformFeeInr
  const handlingFee = handlingFeeInr
  const gross = subtotal + gst + platformFee + handlingFee + shipping
  const total = Math.max(0, gross - discount)
  return { subtotal, gst, platformFee, handlingFee, shipping, discount, total, totalCount }
}

/* ---------- GET: preview (dry-run summary) ---------- */
export async function GET() {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)

  const db = await getDb()
  const settings = await getPlatformSettings()
  const { eligible, alreadyOk, totalDocs, alreadyStamped } = await scan(db)

  // Sum up what the total delta will look like once applied
  let deltaSum = 0
  for (const r of eligible) {
    const t = r.totals || {}
    const nowP = Number(t.platformFee || 0)
    const nowH = Number(t.handlingFee || 0)
    const addP = settings.platformFeeInr - nowP
    const addH = settings.handlingFeeInr - nowH
    deltaSum += Math.max(0, addP) + Math.max(0, addH)
  }

  return json({
    ok: true,
    totalOrdersInDb: totalDocs,
    alreadyStamped,
    eligibleCount: eligible.length,
    alreadyOkCount: alreadyOk.length,
    settings: {
      platformFeeInr: settings.platformFeeInr,
      handlingFeeInr: settings.handlingFeeInr,
    },
    totalDeltaRupees: deltaSum,
    preview: eligible.slice(0, 10).map((r) => ({
      id: r.id,
      orderNumber: r.orderNumber,
      retailerEmail: r.retailerEmail,
      createdAt: r.createdAt,
      currentTotals: r.totals,
    })),
  })
}

/* ---------- POST: apply backfill ---------- */
export async function POST(request) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)

  let body = {}
  try { body = await request.json() } catch { body = {} }
  if (body.confirm !== 'BACKFILL-FEES') {
    return json({
      ok: false,
      error: 'Confirmation missing. Send { "confirm": "BACKFILL-FEES" } to proceed.',
    }, 400)
  }
  const dryRun = !!body.dryRun
  const db = await getDb()
  const settings = await getPlatformSettings()
  const platformFeeInr = Number(settings.platformFeeInr || 49)
  const handlingFeeInr = Number(settings.handlingFeeInr || 9)

  const { eligible, alreadyOk, totalDocs, alreadyStamped } = await scan(db)

  const stampAt = new Date().toISOString()
  const stampedBy = { id: s.userId, email: s.email }
  const results = []
  let updated = 0
  let skipped = 0
  let deltaSum = 0

  for (const r of eligible) {
    const newTotals = recomputeTotals(r.totals || {}, platformFeeInr, handlingFeeInr)
    const oldTotal = Number(r.totals?.total || 0)
    const delta = newTotals.total - oldTotal
    deltaSum += delta

    if (!dryRun) {
      const upd = await db.collection('orders').updateOne(
        { id: r.id, feesBackfilledAt: { $exists: false } },
        {
          $set: {
            totals: newTotals,
            feesBackfilledAt: stampAt,
            feesBackfilledBy: stampedBy,
            updatedAt: stampAt,
          },
          $push: {
            history: {
              at: stampAt,
              event: 'fees_backfilled',
              by: s.userId,
              from: { platformFee: r.totals?.platformFee || 0, handlingFee: r.totals?.handlingFee || 0, total: oldTotal },
              to:   { platformFee: newTotals.platformFee,      handlingFee: newTotals.handlingFee,      total: newTotals.total },
            },
          },
        },
      )
      if (upd.modifiedCount > 0) updated += 1
      else skipped += 1
    }

    results.push({
      id: r.id,
      orderNumber: r.orderNumber,
      oldTotal,
      newTotal: newTotals.total,
      delta,
    })
  }

  // Stamp orders that already looked OK so we skip them next run.
  let stampedOk = 0
  if (!dryRun) {
    const okIds = alreadyOk.map((r) => r.id)
    if (okIds.length) {
      const r2 = await db.collection('orders').updateMany(
        { id: { $in: okIds }, feesBackfilledAt: { $exists: false } },
        { $set: { feesBackfilledAt: stampAt, feesBackfilledSkipReason: 'already_had_fees' } },
      )
      stampedOk = r2.modifiedCount
    }
  }

  logAdmin({
    actor: s,
    action: dryRun ? 'admin.backfill_order_fees.dry_run' : 'admin.backfill_order_fees',
    entity: 'order',
    summary: dryRun
      ? `Dry-run: would backfill fees on ${eligible.length} legacy order(s), delta ₹${deltaSum.toFixed(2)}.`
      : `Backfilled fees on ${updated} legacy order(s), stamped ${stampedOk} others, revenue delta ₹${deltaSum.toFixed(2)}.`,
    meta: {
      dryRun,
      updated,
      stampedOk,
      eligibleCount: eligible.length,
      totalRevenueDelta: deltaSum,
      platformFeeInr,
      handlingFeeInr,
    },
    req: request,
  })

  return json({
    ok: true,
    dryRun,
    totalOrdersInDb: totalDocs,
    alreadyStampedBefore: alreadyStamped,
    eligibleCount: eligible.length,
    alreadyOkCount: alreadyOk.length,
    updated,
    skipped,
    stampedOk,
    settings: { platformFeeInr, handlingFeeInr },
    totalRevenueDelta: deltaSum,
    sample: results.slice(0, 20),
    triggeredBy: { id: s.userId, email: s.email, role: s.role },
    at: stampAt,
  })
}