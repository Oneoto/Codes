/**
 * GET /api/admin/seller-orders?status=<csv>&q=<query>&limit=<n>
 * ------------------------------------------------------------
 * Admin-only. Returns every seller_orders doc across all manufacturers,
 * optionally filtered by status (comma-separated allowed) and a free-text
 * search across order numbers / retailer / manufacturer / tracking.
 *
 * Also returns aggregate counts per status so the UI can render pill tabs
 * ("Awaiting Dispatch (5)" / "In Transit (12)" etc.) without a second call.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { adminListSellerOrders, STATUS } from '@/lib/orders/seller-orders-service'
import { getDb } from '@/lib/db/mongo'

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
  if (!isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)

  const url    = new URL(request.url)
  const status = url.searchParams.get('status') || ''
  const q      = url.searchParams.get('q') || ''
  const limit  = url.searchParams.get('limit') || '200'

  const orders = await adminListSellerOrders({ status, q, limit })

  // Aggregate status counts (across the whole collection, not just the
  // current filter) so the tabs are stable when the admin switches filter.
  const db = await getDb()
  const pipeline = [{ $group: { _id: '$status', n: { $sum: 1 } } }]
  const rows = await db.collection('seller_orders').aggregate(pipeline).toArray()
  const counts = { total: 0 }
  for (const key of Object.keys(STATUS)) counts[key] = 0
  for (const r of rows) {
    counts[r._id || 'placed'] = r.n
    counts.total += r.n
  }

  return json({ ok: true, orders, counts })
}
