/**
 * POST /api/razorpay/webhook
 *
 * Public endpoint hit by Razorpay when payments settle. Body must be read as
 * raw text and hashed as-is; JSON-parsing then stringifying invalidates the
 * signature. Every event is deduplicated by x-razorpay-event-id so retries
 * don't corrupt state.
 *
 * Subscribed events (configure in Razorpay dashboard):
 *   payment.captured, payment.failed, refund.created, refund.processed, refund.failed
 */
import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db/mongo'
import { verifyWebhookSignature } from '@/lib/payments/razorpay'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request) {
  const raw = await request.text()
  const signature = request.headers.get('x-razorpay-signature')
  const eventId   = request.headers.get('x-razorpay-event-id') || null

  if (!signature || !verifyWebhookSignature(raw, signature)) {
    return new Response('Invalid signature', { status: 400 })
  }

  let body
  try { body = JSON.parse(raw) } catch { return new Response('Bad JSON', { status: 400 }) }

  const db = await getDb()

  // Dedupe on eventId (Razorpay may retry). If insertion collides we've
  // already handled this event — acknowledge and exit.
  if (eventId) {
    try {
      await db.collection('payment_events').insertOne({
        _id: eventId, event: body.event, receivedAt: new Date(),
      })
    } catch (e) {
      if (e?.code === 11000) return NextResponse.json({ ok: true, duplicate: true })
      // fall through — log but still try to process
    }
  }

  const p = body?.payload?.payment?.entity
  const refund = body?.payload?.refund?.entity
  const rpOrderId = p?.order_id

  try {
    if (body.event === 'payment.captured' && p?.status === 'captured' && rpOrderId) {
      await db.collection('orders').updateOne(
        { razorpayOrderId: rpOrderId },
        { $set: {
            paymentStatus:     'paid',
            razorpayPaymentId: p.id,
            paidAt:            new Date(),
            paymentMethod:     'razorpay',
            updatedAt:         new Date(),
        } }
      )
    } else if (body.event === 'payment.failed' && p && rpOrderId) {
      await db.collection('orders').updateOne(
        { razorpayOrderId: rpOrderId, paymentStatus: { $nin: ['paid', 'refunded', 'partially_refunded'] } },
        { $set: {
            paymentStatus:  'failed',
            paymentFailure: { code: p.error_code, reason: p.error_reason, description: p.error_description },
            updatedAt:      new Date(),
        } }
      )
    } else if (['refund.created', 'refund.processed', 'refund.failed'].includes(body.event) && refund) {
      await db.collection('refunds').updateOne(
        { razorpayRefundId: refund.id },
        { $set: {
            razorpayRefundId: refund.id,
            paymentId:        refund.payment_id,
            amountPaise:      refund.amount,
            status:           refund.status,
            event:            body.event,
            updatedAt:        new Date(),
        } },
        { upsert: true }
      )
      if (body.event !== 'refund.failed') {
        const paid = await db.collection('orders').findOne({ razorpayPaymentId: refund.payment_id })
        if (paid) {
          const refundedPaise = (paid.refundedPaise || 0) + (body.event === 'refund.created' ? refund.amount : 0)
          const expectedPaise = Math.round(Number(paid?.totals?.total || 0) * 100)
          await db.collection('orders').updateOne(
            { id: paid.id },
            { $set: {
                refundedPaise,
                paymentStatus: refundedPaise >= expectedPaise ? 'refunded' : 'partially_refunded',
                updatedAt:     new Date(),
            } }
          )
        }
      }
    }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[razorpay.webhook] processing error:', err?.message || err)
  }

  if (eventId) {
    await db.collection('payment_events').updateOne(
      { _id: eventId },
      { $set: { processedAt: new Date(), event: body.event } },
      { upsert: true }
    )
  }
  return NextResponse.json({ ok: true })
}
