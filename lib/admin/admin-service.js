/**
 * Admin Service
 * -------------
 * Cross-collection queries powering the /admin dashboard, users, products,
 * orders, and reports pages. Read-mostly; writes route through explicit
 * mutation endpoints (suspend user, feature product, etc.).
 */
import { randomUUID } from 'crypto'
import { retailerPriceOf, payoutPriceOf, commissionOf, COMMISSION } from '@/lib/pricing/commission'
import { hashPassword } from '@/lib/auth/password'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'

async function getDb() { return _sharedGetDb() }


const strip = (d) => { if (!d) return null; const { _id, password_hash, ...r } = d; return r }

/* ---------------- Dashboard KPIs ---------------- */

export async function getDashboardStats() {
  const db = await getDb()
  const now = new Date()

  // Anchors for time-window queries.
  const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString()
  const sevenDaysAgo = new Date(now.getTime() - 6 * 86400_000)
  sevenDaysAgo.setUTCHours(0, 0, 0, 0)
  const thirtyDaysAgo = new Date(now.getTime() - 29 * 86400_000)
  thirtyDaysAgo.setUTCHours(0, 0, 0, 0)

  // NOTE: hard-cap at 10 000 rows per collection so the dashboard stays fast
  // once the platform crosses that scale. Beyond 10k we switch to aggregation
  // pipelines (tracked in the backlog). Under this cap the projections are
  // small enough that memory is not a concern.
  const CAP = 10000
  const [
    userAgg, products, orders, sellerOrders, payouts, newUsers30d,
  ] = await Promise.all([
    db.collection('users').aggregate([
      { $group: { _id: { role: '$role', status: '$status' }, count: { $sum: 1 } } },
    ]).toArray(),
    db.collection('products').find({}).project({ published: 1, mrp: 1 }).limit(CAP).toArray(),
    db.collection('orders').find({}).project({ total: 1, status: 1, createdAt: 1 }).limit(CAP).toArray(),
    db.collection('seller_orders').find({}).project({ subtotal: 1, retailerSubtotal: 1, commissionTotal: 1, status: 1, createdAt: 1, updatedAt: 1 }).limit(CAP).toArray(),
    db.collection('payouts').find({}).project({ netPayable: 1, status: 1 }).limit(CAP).toArray(),
    db.collection('users').find({
      role: { $in: ['manufacturer', 'retailer'] },
      createdAt: { $gte: thirtyDaysAgo },
    }).project({ role: 1, createdAt: 1 }).limit(CAP).toArray(),
  ])

  // --- Users by role + status --------------------------------------------
  const roleTotals = { retailer: 0, manufacturer: 0, admin: 0 }
  const roleActive = { retailer: 0, manufacturer: 0, admin: 0 }
  for (const g of userAgg) {
    const role = g._id?.role
    const st = g._id?.status
    if (!(role in roleTotals)) continue
    roleTotals[role] += g.count
    if (st !== 'suspended') roleActive[role] += g.count
  }

  // --- Products active ---------------------------------------------------
  const activeProducts = products.filter((p) => p.published !== false).length

  // --- Orders windows ----------------------------------------------------
  const todaysOrders = orders.filter((o) => (o.createdAt || '') >= startOfToday).length
  const weekOrders   = orders.filter((o) => (o.createdAt || '') >= sevenDaysAgo.toISOString()).length
  const totalRevenue = orders.reduce((s, o) => s + Number(o.total || 0), 0)

  // --- Trend buckets (last 30 days) --------------------------------------
  const days = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now.getTime() - (29 - i) * 86400_000)
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())).toISOString().slice(0, 10)
  })
  const gmvMap        = new Map(days.map((d) => [d, 0]))
  const orderMap      = new Map(days.map((d) => [d, 0]))
  const revenueMap    = new Map(days.map((d) => [d, 0]))
  const commissionMap = new Map(days.map((d) => [d, 0]))
  const newMfrMap     = new Map(days.map((d) => [d, 0]))

  for (const o of orders) {
    const k = String(o.createdAt || '').slice(0, 10)
    if (gmvMap.has(k))   gmvMap.set(k, gmvMap.get(k) + Number(o.total || 0))
    if (orderMap.has(k)) orderMap.set(k, orderMap.get(k) + 1)
  }
  for (const so of sellerOrders) {
    const k = String(so.createdAt || '').slice(0, 10)
    if (revenueMap.has(k))    revenueMap.set(k,    revenueMap.get(k)    + Number(so.retailerSubtotal || 0))
    if (commissionMap.has(k)) commissionMap.set(k, commissionMap.get(k) + Number(so.commissionTotal || 0))
  }
  for (const u of newUsers30d) {
    if (u.role !== 'manufacturer') continue
    const iso = u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt || '')
    const k = iso.slice(0, 10)
    if (newMfrMap.has(k)) newMfrMap.set(k, newMfrMap.get(k) + 1)
  }

  return {
    // Card KPIs (top row)
    cards: {
      totalRevenue,
      activeManufacturers: roleActive.manufacturer,
      activeRetailers:     roleActive.retailer,
      activeProducts,
      todaysOrders,
      weekOrders,
      lifetimeOrders: orders.length,
    },
    // Legacy shape (kept so the previous UI keeps working if referenced)
    users: {
      total: roleTotals.retailer + roleTotals.manufacturer + roleTotals.admin,
      retailers: roleTotals.retailer,
      manufacturers: roleTotals.manufacturer,
      admins: roleTotals.admin,
    },
    products: { total: products.length, active: activeProducts },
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
      gmv: totalRevenue,
      totalCommission: sellerOrders.reduce((s, o) => s + Number(o.commissionTotal || 0), 0),
      pendingPayouts: payouts.filter((p) => p.status !== 'paid').reduce((s, p) => s + Number(p.netPayable || 0), 0),
      paidPayouts:    payouts.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.netPayable || 0), 0),
    },
    // 30-day trend series for the 4 charts
    charts: {
      gmv:                days.map((d) => ({ date: d, value: gmvMap.get(d) })),
      orders:             days.map((d) => ({ date: d, value: orderMap.get(d) })),
      newManufacturers:   days.map((d) => ({ date: d, value: newMfrMap.get(d) })),
      revenueVsCommission: days.map((d) => ({
        date: d,
        revenue:    revenueMap.get(d),
        commission: commissionMap.get(d),
      })),
    },
    trend: days.map((d) => ({ date: d, gmv: gmvMap.get(d) })),  // legacy
  }
}

/* ---------------- Users ---------------- */

export async function listUsers({ role, q, limit = 200 } = {}) {
  const db = await getDb()
  const filter = { tombstone: { $ne: true } }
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function adminCreateUser({ email, password, role, name }) {
  const cleanEmail = String(email || '').toLowerCase().trim()
  const cleanName  = String(name || '').trim()
  const cleanRole  = String(role || '').trim()
  if (!EMAIL_RE.test(cleanEmail)) return { ok: false, error: 'Please enter a valid email.' }
  if (!['manufacturer', 'retailer'].includes(cleanRole)) return { ok: false, error: 'Role must be manufacturer or retailer.' }
  if (!password || password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' }

  const db = await getDb()
  const dupe = await db.collection('users').findOne({ email: cleanEmail })
  if (dupe) return { ok: false, error: 'A user with this email already exists.' }

  const now = new Date()
  const doc = {
    id: randomUUID(),
    email: cleanEmail,
    name: cleanName || cleanEmail.split('@')[0],
    role: cleanRole,
    provider: 'credentials',
    password_hash: await hashPassword(password),
    status: 'active',
    emailVerified: false,
    mobileVerified: false,
    onboardingCompleted: false,     // user must complete their own profile
    createdBy: 'admin',
    createdAt: now,
    updatedAt: now,
  }
  await db.collection('users').insertOne(doc)
  const { password_hash, _id, ...safe } = doc
  return { ok: true, user: safe }
}

export async function adminResetPassword(id, newPassword) {
  if (!newPassword || newPassword.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' }
  const db = await getDb()
  const cur = await db.collection('users').findOne({ id }, { projection: { role: 1 } })
  if (!cur) return { ok: false, error: 'User not found.' }
  if (cur.role === 'admin') return { ok: false, error: 'Admin passwords cannot be reset from this panel.' }
  await db.collection('users').updateOne({ id }, {
    $set: {
      password_hash: await hashPassword(newPassword),
      passwordResetBy: 'admin',
      passwordResetAt: new Date(),
      updatedAt: new Date(),
    },
  })
  return { ok: true }
}

/**
 * Hard-delete a user. Admins are protected. For manufacturers, their published
 * products are unpublished (kept in DB so existing order references stay intact).
 * Retailers' historical orders are untouched (retained for invoice/audit trail).
 */
export async function adminDeleteUser(id, actingAdminId) {
  const db = await getDb()
  const cur = await db.collection('users').findOne({ id })
  if (!cur) return { ok: false, error: 'User not found.' }
  if (cur.role === 'admin') return { ok: false, error: 'Admin users cannot be deleted from this panel.' }
  if (id === actingAdminId) return { ok: false, error: 'You cannot delete your own account.' }

  const summary = { role: cur.role, productsUnpublished: 0, ordersKept: 0 }

  if (cur.role === 'manufacturer') {
    const r = await db.collection('products').updateMany(
      { 'manufacturer.id': id },
      { $set: { published: false, deletedManufacturer: true, updatedAt: new Date() } }
    )
    summary.productsUnpublished = r.modifiedCount || 0
    summary.ordersKept = await db.collection('seller_orders').countDocuments({ manufacturerId: id })
  } else if (cur.role === 'retailer') {
    summary.ordersKept = await db.collection('orders').countDocuments({ retailerId: id })
  }

  await db.collection('users').deleteOne({ id })
  await db.collection('users').insertOne({
    id: `deleted-${id}`,
    tombstone: true,
    originalEmail: cur.email,
    originalRole: cur.role,
    deletedAt: new Date(),
    deletedBy: actingAdminId,
  })
  return { ok: true, summary }
}

/**
 * Returns everything the admin drawer needs to render for a single user:
 *   user profile + counts + products (if manufacturer) + orders (retailer or
 *   sub-orders if manufacturer).
 */
export async function getUserDetail(id) {
  const db = await getDb()
  const user = await db.collection('users').findOne({ id })
  if (!user) return { ok: false, error: 'User not found.' }
  const safe = strip(user)

  let products = [], orders = [], sellerOrders = []
  const stats = { productsTotal: 0, ordersTotal: 0, spend: 0, revenue: 0, delivered: 0 }

  if (user.role === 'manufacturer') {
    products = await db.collection('products').find({ 'manufacturer.id': id })
      .project({ _id: 0, id: 1, sku: 1, name: 1, category: 1, mrp: 1, images: 1, published: 1, stock: 1, createdAt: 1 })
      .sort({ createdAt: -1 }).limit(50).toArray()
    stats.productsTotal = products.length
    sellerOrders = await db.collection('seller_orders').find({ manufacturerId: id })
      .project({ _id: 0, id: 1, sellerOrderNumber: 1, retailerCode: 1, retailerName: 1, itemCount: 1, subtotal: 1, retailerSubtotal: 1, status: 1, createdAt: 1 })
      .sort({ createdAt: -1 }).limit(50).toArray()
    stats.ordersTotal = sellerOrders.length
    stats.revenue     = sellerOrders.reduce((s, o) => s + Number(o.subtotal || 0), 0)
    stats.delivered   = sellerOrders.filter((o) => o.status === 'delivered').length
    // Attach computed pricing for products view.
    products = products.map((p) => ({
      ...p,
      basePrice: Number(p.mrp || 0),
      retailerPrice: retailerPriceOf(Number(p.mrp || 0)),
      payoutPrice: payoutPriceOf(Number(p.mrp || 0)),
    }))
  } else if (user.role === 'retailer') {
    orders = await db.collection('orders').find({ retailerId: id })
      .project({ _id: 0, id: 1, orderNumber: 1, total: 1, subtotal: 1, status: 1, createdAt: 1, items: 1 })
      .sort({ createdAt: -1 }).limit(50).toArray()
    // Trim items array to avoid huge payloads.
    orders = orders.map((o) => ({
      ...o,
      itemCount: (o.items || []).reduce((s, it) => s + Number(it.quantity || 0), 0),
      items: undefined,
    }))
    stats.ordersTotal = orders.length
    stats.spend       = orders.reduce((s, o) => s + Number(o.total || 0), 0)
    stats.delivered   = orders.filter((o) => o.status === 'delivered').length
  }

  return { ok: true, user: safe, stats, products, orders, sellerOrders }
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
  // Keep BOTH fields in sync so the public category page (filters on `status`)
  // and the admin dashboard (filters on `published`) agree. Un-publishing sets
  // status to 'archived' — matching what the /store storefront treats as
  // hidden. See lib/products/product-service.js listProductsByCategorySlug.
  const $set = {
    published: !!published,
    status:    published ? 'published' : 'archived',
    updatedAt: new Date(),
  }
  const r = await db.collection('products').updateOne({ id }, { $set })
  if (!r.matchedCount) return { ok: false, error: 'Product not found.' }
  return { ok: true }
}

const EDITABLE_PRODUCT_FIELDS = new Set([
  'name', 'category', 'gender', 'material', 'mrp', 'stock', 'description',
  'colors', 'sizes', 'dispatch', 'published',
])

export async function adminUpdateProduct(id, patch = {}) {
  const db = await getDb()
  const cur = await db.collection('products').findOne({ id })
  if (!cur) return { ok: false, error: 'Product not found.' }
  const $set = { updatedAt: new Date() }
  for (const [k, v] of Object.entries(patch)) {
    if (!EDITABLE_PRODUCT_FIELDS.has(k)) continue
    if (k === 'mrp' || k === 'stock') {
      const n = Number(v)
      if (!Number.isFinite(n) || n < 0) return { ok: false, error: `Invalid value for ${k}.` }
      $set[k] = n
    } else if (k === 'published') {
      $set[k] = !!v
    } else if (k === 'colors' || k === 'sizes') {
      if (Array.isArray(v)) $set[k] = v.map(String).map((s) => s.trim()).filter(Boolean)
      else if (typeof v === 'string') $set[k] = v.split(',').map((s) => s.trim()).filter(Boolean)
    } else if (typeof v === 'string') {
      $set[k] = v.trim()
    }
  }
  if (Object.keys($set).length === 1) return { ok: false, error: 'Nothing to update.' }
  // Keep `status` mirroring `published` so the public category listing stays
  // in sync with what the admin thinks is "Live".
  if ('published' in $set) $set.status = $set.published ? 'published' : 'archived'
  // If stock hit zero, mark out of stock convenience flag AND flip
  // readyStock so the retailer-facing filters agree.
  if ('stock' in $set) {
    $set.outOfStock = Number($set.stock) === 0
    $set.readyStock = Number($set.stock) > 0
  }
  await db.collection('products').updateOne({ id }, { $set })
  const updated = await db.collection('products').findOne({ id })
  return { ok: true, product: strip(updated) }
}

export async function adminDeleteProduct(id) {
  const db = await getDb()
  const r = await db.collection('products').deleteOne({ id })
  if (!r.deletedCount) return { ok: false, error: 'Product not found.' }
  return { ok: true }
}

export async function adminBulkProductAction({ ids, action }) {
  if (!Array.isArray(ids) || ids.length === 0) return { ok: false, error: 'No products selected.' }
  if (ids.length > 500) return { ok: false, error: 'Max 500 products per bulk action.' }
  const db = await getDb()
  const now = new Date()

  if (action === 'delete') {
    const r = await db.collection('products').deleteMany({ id: { $in: ids } })
    return { ok: true, action, affected: r.deletedCount }
  }
  if (action === 'publish' || action === 'approve') {
    const r = await db.collection('products').updateMany({ id: { $in: ids } }, { $set: { published: true, status: 'published', updatedAt: now } })
    return { ok: true, action: 'publish', affected: r.modifiedCount }
  }
  if (action === 'unpublish') {
    const r = await db.collection('products').updateMany({ id: { $in: ids } }, { $set: { published: false, status: 'archived', updatedAt: now } })
    return { ok: true, action, affected: r.modifiedCount }
  }
  if (action === 'out_of_stock') {
    const r = await db.collection('products').updateMany({ id: { $in: ids } }, { $set: { stock: 0, outOfStock: true, readyStock: false, updatedAt: now } })
    return { ok: true, action, affected: r.modifiedCount }
  }
  if (action === 'in_stock') {
    const r = await db.collection('products').updateMany({ id: { $in: ids } }, { $set: { outOfStock: false, readyStock: true, updatedAt: now } })
    return { ok: true, action, affected: r.modifiedCount }
  }
  return { ok: false, error: 'Unknown action.' }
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
  const [orders, sellerOrders, topSellersRaw, topRetailersRaw] = await Promise.all([
    db.collection('orders').find({ createdAt: { $gte: since.toISOString() } })
      .project({ total: 1, subtotal: 1, gst: 1, platformFee: 1, handlingFee: 1, status: 1, createdAt: 1, retailerId: 1, retailerName: 1, retailerEmail: 1, address: 1, items: 1 }).toArray(),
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
      { $limit: 25 },
    ]).toArray(),
    db.collection('orders').aggregate([
      { $group: {
        _id: '$retailerId',
        name:  { $first: '$retailerName' },
        email: { $first: '$retailerEmail' },
        city:  { $first: '$address.city' },
        orders: { $sum: 1 },
        spend:  { $sum: '$total' },
        items:  { $sum: { $sum: { $ifNull: ['$items.quantity', [0]] } } },
      } },
      { $sort: { spend: -1 } },
      { $limit: 25 },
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
    items:      orders.reduce((s, o) => s + (o.items || []).reduce((a, it) => a + Number(it.quantity || 0), 0), 0),
  }

  // Per-day GMV trend
  const buckets = new Map()
  for (const o of orders) {
    const k = String(o.createdAt || '').slice(0, 10)
    buckets.set(k, (buckets.get(k) || 0) + Number(o.total || 0))
  }
  const trend = [...buckets.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, gmv]) => ({ date, gmv }))

  // City breakdown
  const cityMap = new Map()
  for (const o of orders) {
    const city = String(o.address?.city || 'Unknown').trim() || 'Unknown'
    const state = String(o.address?.state || '').trim()
    const key = `${city}|${state}`
    if (!cityMap.has(key)) cityMap.set(key, { city, state, orders: 0, gmv: 0, retailers: new Set() })
    const b = cityMap.get(key)
    b.orders += 1
    b.gmv    += Number(o.total || 0)
    if (o.retailerId) b.retailers.add(o.retailerId)
  }
  const cities = [...cityMap.values()]
    .map((c) => ({ city: c.city, state: c.state, orders: c.orders, gmv: c.gmv, retailers: c.retailers.size }))
    .sort((a, b) => b.gmv - a.gmv)

  return {
    windowDays: days,
    totals,
    trend,
    topSellers: topSellersRaw.map((s) => ({
      manufacturerId: s._id, name: s.name, code: s.code,
      orders: s.orders, items: s.items, retailerRevenue: s.retailerRevenue,
      payout: s.payout, commission: s.commission,
    })),
    topRetailers: topRetailersRaw.map((r) => ({
      retailerId: r._id, name: r.name, email: r.email, city: r.city,
      orders: r.orders, items: r.items, spend: r.spend,
    })),
    cities,
  }
}
