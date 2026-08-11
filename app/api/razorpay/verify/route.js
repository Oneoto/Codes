/**
 * POST /api/razorpay/verify
 * Body: { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature }
 *
 * Verifies the Checkout handler's HMAC signature, then double-checks with
 * Razorpay's Payment API (amount + order match). Marks the marketplace order
 * as paid. Webhooks confirm this too so this handler is idempotent.
 */
import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/mongo'
import { getSessionFromCookies } from '@/lib/auth/session'
import { getRazorpay, verifyCheckoutSignature } from '@/lib/payments/razorpay'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  const session = await getSessionFromCookies()
  if (!session?.userId) return NextResponse.json({ ok: false, error: 'Please sign in.' }, { status: 401 })

  let body
  try { body = await request.json() } catch { body = {} }
  const orderId    = String(body?.orderId || '').trim()
  const paymentId  = String(body?.razorpay_payment_id || '').trim()
  const rpOrderId  = String(body?.razorpay_order_id   || '').trim()
  const signature  = String(body?.razorpay_signature  || '').trim()
  if (!orderId || !paymentId || !rpOrderId || !signature) {
    return NextResponse.json({ ok: false, error: 'Missing payment fields.' }, { status: 400 })
  }

  const db = await getDb()
  const order = await db.collection('orders').findOne({ id: orderId, retailerId: session.userId })
  if (!order?.razorpayOrderId) return NextResponse.json({ ok: false, error: 'Order or payment mismatch.' }, { status: 404 })
  if (order.razorpayOrderId !== rpOrderId) return NextResponse.json({ ok: false, error: 'Order mismatch.' }, { status: 400 })

  // Idempotency — same payment reported twice? Return OK.
  if (order.paymentStatus === 'paid' && order.razorpayPaymentId === paymentId) {
    return NextResponse.json({ ok: true, alreadyProcessed: true })
  }

  if (!verifyCheckoutSignature(rpOrderId, paymentId, signature)) {
    return NextResponse.json({ ok: false, error: 'Invalid signature.' }, { status: 400 })
  }

  // Belt-and-suspenders: fetch the payment from Razorpay to confirm amount.
  let payment
  try { payment = await getRazorpay().payments.fetch(paymentId) }
  catch (err) { return NextResponse.json({ ok: false, error: err?.message || 'Payment lookup failed.' }, { status: 502 }) }

  const expectedPaise = Math.round(Number(order?.totals?.total || 0) * 100)
  if (payment.order_id !== rpOrderId || Number(payment.amount) !== expectedPaise) {
    return NextResponse.json({ ok: false, error: 'Payment amount mismatch.' }, { status: 400 })
  }

  const isCaptured = payment.status === 'captured'
  await db.collection('orders').updateOne(
    { id: order.id, razorpayOrderId: rpOrderId },
    { $set: {
        razorpayPaymentId: paymentId,
        razorpaySignature: signature,
        paymentStatus:     isCaptured ? 'paid' : 'authorized',
        ...(isCaptured ? { paidAt: new Date() } : {}),
        updatedAt:         new Date(),
    } }
  )

  return NextResponse.json({ ok: true, status: payment.status, paid: isCaptured })
}
