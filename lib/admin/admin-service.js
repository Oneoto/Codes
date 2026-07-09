/**
 * Admin Service
 * -------------
 * Cross-collection queries powering the /admin dashboard, users, products,
 * orders, and reports pages. Read-mostly; writes route through explicit
 * mutation endpoints (suspend user, feature product, etc.).
 */
import { MongoClient } from 'mongodb'
import { retailerPriceOf, payoutPriceOf, commissionOf, COMMISSION } from '@/lib/pricing/commission'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const strip = (d) => { if (!d) return null; const { _id, password_hash, ...r } = d; return r }

/* ---------------- Dashboard KPIs ---------------- */

export async function getDashboardStats() {
  const db = await getDb()
  const [users, products, orders, sellerOrders, payouts] = await Promise.all([
    db.collection('users').aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]).toArray(),
    db.collection('products').countDocuments({}),
    db.collection('orders').find({}).project({ total: 1, status: 1, createdAt: 1, items: 1 }).toArray(),
    db.collection('seller_orders').find({}).project({ subtotal: 1, retailerSubtotal: 1, commissionTotal: 1, status: 1, createdAt: 1, updatedAt: 1 }).toArray(),
    db.collection('payouts').find({}).project({ netPayable: 1, status: 1 }).toArray(),
  ])

  const roleMap = Object.fromEntries(users.map((u) => [u._id || 'unknown', u.count]))
  const gmv = orders.reduce((s, o) => s + Number(o.total || 0), 0)
  const totalCommission = sellerOrders.reduce((s, o) => s + Number(o.commissionTotal || 0), 0)
  const platformRevenue = orders.reduce((s, o) => {
    const platformCut = Number(o.total || 0) - sellerOrders
      .filter((so) => so.retailerSubtotal)
      .reduce((_, __) => 0, 0)
    return s + platformCut
  }, 0)

  // Simple 30-day trend series (GMV per day)
  const now = new Date()
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now); d.setUTCDate(d.getUTCDate() - (29 - i))
    return d.toISOString().slice(0, 10)
  })
  const trendMap = new Map(days.map((d) => [d, 0]))
  for (const o of orders) {
    const k = String(o.createdAt || '').slice(0, 10)
    if (trendMap.has(k)) trendMap.set(k, trendMap.get(k) + Number(o.total || 0))
  }

  return {
    users: {
      total: (roleMap.retailer || 0) + (roleMap.manufacturer || 0) + (roleMap.admin || 0),
      retailers: roleMap.retailer || 0,
      manufacturers: roleMap.manufacturer || 0,
      admins: roleMap.admin || 0,
    },
    products: { total: products },
    orders: {
      total: orders.length,
      placed: orders.filter((o) => o.status === 'placed').length,
      delivered: sellerOrders.filter((o) => o.status === 'delivered').length,
    },
    sellerOrders: {
      total: sellerOrders.length,
      byStatus: sellerOrders.reduce((acc, so) => {
        acc[so.status] = (acc[so.status] || 0) + 1
        return acc
      }, {}),
    },
    finance: {
      gmv,
      totalCommission,
      pendingPayouts: payouts.filter((p) => p.status !== 'paid').reduce((s, p) => s + Number(p.netPayable || 0), 0),
      paidPayouts: payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.netPayable || 0), 0),
    },
    trend: days.map((d) => ({ date: d, gmv: trendMap.get(d) || 0 })),
  }
}

/* ---------------- Users ---------------- */

export async function listUsers({ role, q, limit = 200 } = {}) {
  const db = await getDb()
  const filter = {}
  if (role && role !== 'all') filter.role = role
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ email: rx }, { name: rx }, { businessName: rx }, { username: rx }, { mobile: rx }]
  }
  const rows = await db.collection('users').find(filter).sort({ createdAt: -1 }).limit(limit).toArray()
  return rows.map(strip)
}

export async function setUserStatus(id, status) {
  if (!['active', 'suspended'].includes(status)) return { ok: false, error: 'Invalid status.' }
  const db = await getDb()
  const r = await db.collection('users').updateOne({ id }, { $set: { status, updatedAt: new Date() } })
  if (!r.matchedCount) return { ok: false, error: 'User not found.' }
  return { ok: true }
}

/* ---------------- Products (all across platform) ---------------- */

export async function listAllProductsAdmin({ q, category, limit = 500 } = {}) {
  const db = await getDb()
  const filter = {}
  if (category && category !== 'all') filter.category = category
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ name: rx }, { sku: rx }, { 'manufacturer.name': rx }]
  }
  const rows = await db.collection('products').find(filter).sort({ createdAt: -1 }).limit(limit).toArray()
  return rows.map((doc) => {
    const clean = strip(doc)
    if (!clean) return null
    const base = Number(clean.mrp || 0)
    return {
      ...clean,
      basePrice:     base,
      retailerPrice: retailerPriceOf(base),
      payoutPrice:   payoutPriceOf(base),
      commission:    commissionOf(base),
      markupPct:     COMMISSION.RETAILER_MARKUP_PCT,
      commissionPct: COMMISSION.PLATFORM_COMMISSION_PCT,
    }
  })
}

export async function setProductStatus(id, published) {
  const db = await getDb()
  const r = await db.collection('products').updateOne({ id }, { $set: { published: !!published, updatedAt: new Date() } })
  if (!r.matchedCount) return { ok: false, error: 'Product not found.' }
  return { ok: true }
}

/* ---------------- Orders (all across platform) ---------------- */

export async function listAllOrdersAdmin({ q, status, limit = 200 } = {}) {
  const db = await getDb()
  const filter = {}
  if (status && status !== 'all') filter.status = status
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [{ orderNumber: rx }, { retailerEmail: rx }, { retailerName: rx }]
  }
  const rows = await db.collection('orders').find(filter).sort({ createdAt: -1 }).limit(limit).toArray()
  return rows.map(strip)
}

/* ---------------- Reports (aggregated finance) ---------------- */

export async function getReportsData({ days = 30 } = {}) {
  const db = await getDb()
  const since = new Date(); since.setUTCDate(since.getUTCDate() - days); since.setUTCHours(0, 0, 0, 0)
  const [orders, sellerOrders, topSellersRaw] = await Promise.all([
    db.collection('orders').find({ createdAt: { $gte: since.toISOString() } })
      .project({ total: 1, subtotal: 1, gst: 1, platformFee: 1, handlingFee: 1, status: 1, createdAt: 1 }).toArray(),
    db.collection('seller_orders').find({ createdAt: { $gte: since.toISOString() } })
      .project({ manufacturerId: 1, manufacturerName: 1, manufacturerCode: 1, subtotal: 1, retailerSubtotal: 1, commissionTotal: 1, itemCount: 1, status: 1 }).toArray(),
    db.collection('seller_orders').aggregate([
      { $group: {
        _id: '$manufacturerId',
        name: { $first: '$manufacturerName' },
        code: { $first: '$manufacturerCode' },
        orders: { $sum: 1 },
        items: { $sum: '$itemCount' },
        retailerRevenue: { $sum: '$retailerSubtotal' },
        payout: { $sum: '$subtotal' },
        commission: { $sum: '$commissionTotal' },
      } },
      { $sort: { retailerRevenue: -1 } },
      { $limit: 10 },
    ]).toArray(),
  ])

  const totals = {
    gmv:        orders.reduce((s, o) => s + Number(o.total || 0), 0),
    gst:        orders.reduce((s, o) => s + Number(o.gst || 0), 0),
    platformFee: orders.reduce((s, o) => s + Number(o.platformFee || 0), 0),
    handlingFee: orders.reduce((s, o) => s + Number(o.handlingFee || 0), 0),
    commission: sellerOrders.reduce((s, o) => s + Number(o.commissionTotal || 0), 0),
    payout:     sellerOrders.reduce((s, o) => s + Number(o.subtotal || 0), 0),
    orders:     orders.length,
    sellerOrders: sellerOrders.length,
  }

  // Per-day GMV trend
  const buckets = new Map()
  for (const o of orders) {
    const k = String(o.createdAt || '').slice(0, 10)
    buckets.set(k, (buckets.get(k) || 0) + Number(o.total || 0))
  }
  const trend = [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, gmv]) => ({ date, gmv }))

  return {
    windowDays: days,
    totals,
    trend,
    topSellers: topSellersRaw.map((s) => ({
      manufacturerId: s._id, name: s.name, code: s.code,
      orders: s.orders, items: s.items, retailerRevenue: s.retailerRevenue,
      payout: s.payout, commission: s.commission,
    })),
  }
}
