/**
 * POST /api/razorpay/create-order
 * Body: { orderId: string }   — the internal marketplace order UUID
 *
 * Called by the retailer's browser after they've created an order via
 * POST /api/orders. We look the order up, verify ownership, calculate the
 * amount from the DB (never trust the client), create a Razorpay Order, and
 * persist the mapping. The response is what the browser passes to Razorpay
 * Checkout.
 */
import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/mongo'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getRazorpay, rupeesToPaise } from '@/lib/payments/razorpay'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  const session = await getSessionFromCookies()
  if (!session?.userId) return NextResponse.json({ ok: false, error: 'Please sign in.' }, { status: 401 })

  let body
  try { body = await request.json() } catch { body = {} }
  const orderId = String(body?.orderId || '').trim()
  if (!orderId) return NextResponse.json({ ok: false, error: 'orderId required.' }, { status: 400 })

  const db = await getDb()
  const order = await db.collection('orders').findOne({ id: orderId, retailerId: session.userId })
  if (!order) return NextResponse.json({ ok: false, error: 'Order not found.' }, { status: 404 })
  if (order.paymentStatus === 'paid') {
    return NextResponse.json({ ok: false, error: 'This order is already paid.' }, { status: 409 })
  }

  const totalRupees = Number(order?.totals?.total)
  const amountPaise = rupeesToPaise(totalRupees)
  if (amountPaise <= 0) return NextResponse.json({ ok: false, error: 'Invalid order amount.' }, { status: 422 })

  let rpOrder
  try {
    const rp = getRazorpay()
    rpOrder = await rp.orders.create({
      amount:   amountPaise,
      currency: 'INR',
      receipt:  String(order.orderNumber || order.id).slice(0, 40),
      notes: {
        marketplace_order_id: String(order.id),
        order_number:         String(order.orderNumber || ''),
        retailer_id:          String(session.userId),
        retailer_email:       String(session.email || ''),
      },
    })
  } catch (err) {
    return NextResponse.json({ ok: false, error: err?.error?.description || err?.message || 'Razorpay order creation failed.' }, { status: 500 })
  }

  await db.collection('orders').updateOne(
    { id: order.id },
    { $set: {
        razorpayOrderId: rpOrder.id,
        paymentMethod:   'razorpay',
        paymentStatus:   'created',
        paymentAttempts: (order.paymentAttempts || 0) + 1,
        updatedAt:       new Date(),
    } }
  )

  return NextResponse.json({
    ok: true,
    keyId:    process.env.RAZORPAY_KEY_ID,
    orderId:  rpOrder.id,
    amount:   rpOrder.amount,
    currency: rpOrder.currency,
    receipt:  rpOrder.receipt,
    name:     'Procur',
    description: `Wholesale order ${order.orderNumber || order.id}`,
    prefill:  {
      name:    session.name || '',
      email:   session.email || '',
      contact: order?.address?.phone || '',
    },
    notes: rpOrder.notes,
  })
}
