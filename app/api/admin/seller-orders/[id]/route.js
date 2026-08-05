/**
 * GET /api/admin/seller-orders/[id]
 * ---------------------------------
 * Admin-only. Fetch a single seller order regardless of manufacturer.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { adminGetSellerOrder } from '@/lib/orders/seller-orders-service'

function json(data, status = 200) {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
  if (!isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)

  const { id } = await params
  const order = await adminGetSellerOrder(id)
  if (!order) return json({ ok: false, code: 'NOT_FOUND', error: 'Order not found.' }, 404)
  return json({ ok: true, order })
}
