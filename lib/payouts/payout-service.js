/**
 * Payout Service
 * --------------
 * Weekly (every Friday) payout calculation for manufacturers. Aggregates
 * DELIVERED seller_orders that have not yet been assigned to a payout and
 * groups them into one payout document per Friday cycle per manufacturer.
 *
 * Payouts are MANUAL — the platform admin transfers via bank/UPI using the
 * manufacturer's saved bankDetails. Status: pending → processing → paid.
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'
import { currentPayoutCycle, COMMISSION } from '@/lib/pricing/commission'
import { manufacturerCodeFromId } from '@/lib/orders/seller-orders-service'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const STATUS = ['pending', 'processing', 'paid', 'on_hold']

/* ------------------------------------------------------------------ */
/*  Preview — computes what THIS FRIDAY's payout would look like       */
/* ------------------------------------------------------------------ */

/**
 * Returns the manufacturer's earning-preview for the current Friday cycle:
 *   {
 *     cycleStart, cycleEnd, payoutDate,
 *     eligibleOrders:  [ ...delivered orders in cycle window not yet paid ],
 *     totals: { itemCount, retailerRevenue, commission, netPayout }
 *   }
 * Delivered orders count when their `updatedAt` (delivery timestamp) falls
 * within [cycleStart, cycleEnd].  Rejected / dispatched-only / pending orders
 * are excluded until they hit `delivered`.
 */
export async function previewPayoutForManufacturer(manufacturerId) {
  const db = await getDb()
  const cycle = currentPayoutCycle(new Date())
  const eligible = await db.collection('seller_orders').find({
    manufacturerId,
    status: 'delivered',
    // Include legacy docs that predate the payoutStatus field (== null/undefined).
    $or: [{ payoutStatus: 'pending' }, { payoutStatus: { $exists: false } }],
    updatedAt: { $gte: cycle.cycleStart, $lte: cycle.cycleEnd },
  }).sort({ updatedAt: 1 }).toArray()

  const totals = eligible.reduce((acc, o) => {
    acc.itemCount       += Number(o.itemCount || 0)
    acc.retailerRevenue += Number(o.retailerSubtotal || 0)
    acc.commission      += Number(o.commissionTotal || 0)
    acc.netPayout       += Number(o.subtotal || 0)
    return acc
  }, { itemCount: 0, retailerRevenue: 0, commission: 0, netPayout: 0 })

  return {
    ...cycle,
    commissionPct: COMMISSION.PLATFORM_COMMISSION_PCT,
    markupPct:     COMMISSION.RETAILER_MARKUP_PCT,
    eligibleOrders: eligible.map(strip),
    totals,
  }
}

/* ------------------------------------------------------------------ */
/*  Lifetime aggregate — total earned + pending                        */
/* ------------------------------------------------------------------ */

export async function lifetimeStatsForManufacturer(manufacturerId) {
  const db = await getDb()
  const delivered = await db.collection('seller_orders').find({
    manufacturerId,
    status: 'delivered',
  }).project({ subtotal: 1, commissionTotal: 1, itemCount: 1, payoutStatus: 1 }).toArray()

  let lifetime = 0, pending = 0, paid = 0, deliveredOrders = 0, itemsSold = 0
  for (const o of delivered) {
    lifetime += Number(o.subtotal || 0)
    if (o.payoutStatus === 'paid') paid += Number(o.subtotal || 0)
    else pending += Number(o.subtotal || 0)
    deliveredOrders++
    itemsSold += Number(o.itemCount || 0)
  }
  return { lifetime, pending, paid, deliveredOrders, itemsSold }
}

/* ------------------------------------------------------------------ */
/*  History — past payouts                                             */
/* ------------------------------------------------------------------ */

export async function listPayoutsForManufacturer(manufacturerId, { limit = 50 } = {}) {
  const db = await getDb()
  const rows = await db.collection('payouts')
    .find({ manufacturerId })
    .sort({ payoutDate: -1 })
    .limit(limit).toArray()
  return rows.map(strip)
}

/* ------------------------------------------------------------------ */
/*  Admin: run the weekly cycle                                        */
/* ------------------------------------------------------------------ */

/**
 * Creates payout docs for every manufacturer with eligible delivered orders
 * in the given cycle window. Called by admin / cron on Friday.
 * Sets `payoutStatus: 'processing'` and `payoutId` on each included order.
 */
export async function runWeeklyPayoutCycle({ cycleStart, cycleEnd, payoutDate } = {}) {
  const db = await getDb()
  const cycle = (cycleStart && cycleEnd && payoutDate)
    ? { cycleStart, cycleEnd, payoutDate }
    : currentPayoutCycle(new Date())

  const rows = await db.collection('seller_orders').find({
    status: 'delivered',
    $or: [{ payoutStatus: 'pending' }, { payoutStatus: { $exists: false } }],
    updatedAt: { $gte: cycle.cycleStart, $lte: cycle.cycleEnd },
  }).toArray()

  // Group by manufacturer.
  const byMfr = new Map()
  for (const r of rows) {
    if (!byMfr.has(r.manufacturerId)) byMfr.set(r.manufacturerId, [])
    byMfr.get(r.manufacturerId).push(r)
  }

  const created = []
  for (const [manufacturerId, orders] of byMfr.entries()) {
    const user = await db.collection('users').findOne({ id: manufacturerId }, { projection: { _id: 0, businessName: 1, name: 1, bankDetails: 1 } })
    const gross = orders.reduce((s, o) => s + Number(o.retailerSubtotal || 0), 0)
    const commission = orders.reduce((s, o) => s + Number(o.commissionTotal || 0), 0)
    const net = orders.reduce((s, o) => s + Number(o.subtotal || 0), 0)
    const items = orders.reduce((s, o) => s + Number(o.itemCount || 0), 0)
    const doc = {
      id: randomUUID(),
      payoutNumber: `PAY-${cycle.payoutDate.replaceAll('-', '').slice(2)}-${created.length + 1}`.padEnd(15, '0'),
      manufacturerId,
      manufacturerCode: manufacturerCodeFromId(manufacturerId),
      manufacturerName: user?.businessName || user?.name || null,
      cycleStart: cycle.cycleStart,
      cycleEnd:   cycle.cycleEnd,
      payoutDate: cycle.payoutDate,
      orderIds: orders.map((o) => o.id),
      orderCount: orders.length,
      itemCount: items,
      retailerRevenue: gross,
      commission,
      netPayable: net,
      status: user?.bankDetails?.accountNumber || user?.bankDetails?.upi ? 'processing' : 'on_hold',
      bankDetailsSnapshot: user?.bankDetails ? { ...user.bankDetails } : null,
      onHoldReason: (user?.bankDetails?.accountNumber || user?.bankDetails?.upi) ? null : 'Bank details missing.',
      transactionRef: null,
      paidAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    await db.collection('payouts').insertOne(doc)
    await db.collection('seller_orders').updateMany(
      { id: { $in: doc.orderIds } },
      { $set: { payoutStatus: 'processing', payoutId: doc.id, updatedAt: new Date().toISOString() } }
    )
    created.push(strip(doc))
  }
  return { ok: true, created, cycle }
}

/* ------------------------------------------------------------------ */
/*  Admin: mark payout as paid                                         */
/* ------------------------------------------------------------------ */

export async function markPayoutPaid({ id, transactionRef, paidBy }) {
  const db = await getDb()
  const now = new Date().toISOString()
  const r = await db.collection('payouts').findOne({ id })
  if (!r) return { ok: false, error: 'Payout not found.' }
  if (r.status === 'paid') return { ok: false, error: 'Payout already marked paid.' }
  await db.collection('payouts').updateOne({ id }, {
    $set: { status: 'paid', transactionRef: transactionRef || null, paidAt: now, paidBy: paidBy || null, updatedAt: now },
  })
  await db.collection('seller_orders').updateMany(
    { payoutId: id },
    { $set: { payoutStatus: 'paid', updatedAt: now } }
  )
  return { ok: true }
}

/* ------------------------------------------------------------------ */
function strip(doc) { if (!doc) return null; const { _id, ...rest } = doc; return rest }
