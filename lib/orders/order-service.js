/**
 * Order service — persists retailer orders to MongoDB and sends a customer
 * confirmation email plus an internal ops notification via Resend.
 */
import { randomUUID } from 'crypto'
import { sendEmail } from '@/lib/email/resend'
import { computeTotals } from '@/lib/pricing/fees'
import {
  enrichItemsWithManufacturer,
  createSellerOrdersFromParent,
  listSellerOrdersForParent,
} from '@/lib/orders/seller-orders-service'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'

async function getDb() { return _sharedGetDb() }

async function nextOrderNumber(db) {
  const now = new Date()
  const y = String(now.getUTCFullYear()).slice(-2)
  const m = String(now.getUTCMonth() + 1).padStart(2, '0')
  const d = String(now.getUTCDate()).padStart(2, '0')
  const bucket = `${y}${m}${d}`
  const r = await db.collection('order_counter').findOneAndUpdate(
    { _id: bucket },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  )
  const seq = (r?.value?.seq ?? r?.seq ?? 1)
  return `ORD-${bucket}-${String(seq).padStart(4, '0')}`
}

/* ---------------- validation ---------------- */

function validateAddress(a) {
  if (!a) return 'Delivery details are required.'
  if (!a.fullName?.trim()) return 'Full name is required.'
  if (!a.email?.trim()) return 'Email is required.'
  if (!/^\S+@\S+\.\S+$/.test(a.email)) return 'Please enter a valid email.'
  const phone = String(a.mobile || '').replace(/\D/g, '')
  if (!phone || phone.length < 10) return 'Please enter a valid 10-digit mobile number.'
  if (!a.address?.trim()) return 'Delivery address is required.'
  if (!a.city?.trim()) return 'City is required.'
  if (!a.state?.trim()) return 'State is required.'
  if (!/^\d{6}$/.test(String(a.pincode || '').trim())) return 'Please enter a valid 6-digit pincode.'
  return null
}

function validateItems(items) {
  if (!Array.isArray(items) || items.length === 0) return 'Cart is empty.'
  for (const it of items) {
    if (!it?.sku || !it?.name) return 'Cart item is missing SKU or name.'
    if (!(Number(it.quantity) >= 5)) return `${it.name}: minimum order quantity is 5.`
    // NB: we intentionally NO LONGER require a positive client-supplied `mrp`.
    // SEC-101 \u2014 the authoritative price is resolved server-side from the
    // `products` collection during enrichment. See enrichItemsWithManufacturer.
  }
  return null
}

/* ---------------- money math ---------------- */

function calcTotals(items, opts = {}) {
  return computeTotals(items, opts)
}

/* ---------------- email content ---------------- */

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
// SEC-004: escape every user-supplied field before interpolating into email
// HTML. Buyers can put arbitrary text in name / address / notes / product
// custom fields; without this, staff inboxes rendered <script>, phishing
// links, and spoofed brands.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
))

function buildCustomerEmail(order) {
  const itemsHtml = order.items.map((it) => `
    <tr>
      <td style="padding:10px 8px;border-bottom:1px solid #eef2f7;">
        <div style="font-weight:600;color:#0f172a;">${esc(it.name)}</div>
        <div style="font-size:12px;color:#64748b;">${esc(it.sku)}${it.color ? ' · ' + esc(it.color) : ''}${it.size ? ' · ' + esc(it.size) : ''}</div>
      </td>
      <td style="padding:10px 8px;text-align:center;border-bottom:1px solid #eef2f7;">${Number(it.quantity)}</td>
      <td style="padding:10px 8px;text-align:right;border-bottom:1px solid #eef2f7;font-weight:600;">${currency(it.mrp * it.quantity)}</td>
    </tr>
  `).join('')

  const a = order.address
  const firstName = String(a.fullName || '').split(' ')[0] || 'there'
  const subject = `Order confirmed · ${order.orderNumber} · ${currency(order.totals.total)} · Cash on Delivery`

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#059669,#0891b2);padding:28px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.9;font-weight:700;">Procur · Order confirmed</div>
      <h1 style="margin:6px 0 0;font-size:22px;">Thanks, ${esc(firstName)}! Your order is placed.</h1>
      <div style="margin-top:6px;font-size:13px;opacity:0.95;">
        <span style="background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.3);border-radius:999px;padding:2px 10px;font-family:monospace;font-weight:700;">${esc(order.orderNumber)}</span>
        &nbsp;·&nbsp; ${new Date(order.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST
      </div>
    </div>
    <div style="padding:24px 28px;">
      <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:12px 14px;font-size:13px;color:#065f46;">
        <strong>💰 Cash on Delivery</strong> — Please keep ${currency(order.totals.total)} ready when the courier arrives.
      </div>
      <h3 style="margin:24px 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:1px;color:#64748b;">Items</h3>
      <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead>
          <tr>
            <th style="padding:8px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;border-bottom:2px solid #e2e8f0;">Product</th>
            <th style="padding:8px;text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;border-bottom:2px solid #e2e8f0;">Qty</th>
            <th style="padding:8px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:1px;color:#64748b;border-bottom:2px solid #e2e8f0;">Total</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>

      <table cellpadding="0" cellspacing="0" style="width:100%;margin-top:16px;font-size:14px;">
        <tr><td style="padding:4px 0;color:#64748b;">Subtotal (${order.totals.totalCount} pairs)</td><td style="padding:4px 0;text-align:right;">${currency(order.totals.subtotal)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">GST (18%)</td><td style="padding:4px 0;text-align:right;">${currency(order.totals.gst)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Platform Fee</td><td style="padding:4px 0;text-align:right;">${currency(order.totals.platformFee || 0)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Handling Fee</td><td style="padding:4px 0;text-align:right;">${currency(order.totals.handlingFee || 0)}</td></tr>
        <tr><td style="padding:4px 0;color:#64748b;">Shipping</td><td style="padding:4px 0;text-align:right;color:#059669;font-weight:600;">FREE</td></tr>
        ${Number(order.totals.discount || 0) > 0 ? `<tr><td style="padding:4px 0;color:#059669;font-weight:600;">Discount${order.promo?.code ? ' (' + esc(order.promo.code) + ')' : ''}</td><td style="padding:4px 0;text-align:right;color:#059669;font-weight:700;">- ${currency(order.totals.discount)}</td></tr>` : ''}
        <tr><td style="padding:10px 0;border-top:2px solid #e2e8f0;font-weight:700;font-size:16px;">Total (COD)</td><td style="padding:10px 0;border-top:2px solid #e2e8f0;text-align:right;font-weight:700;font-size:16px;">${currency(order.totals.total)}</td></tr>
      </table>

      <h3 style="margin:24px 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:1px;color:#64748b;">Delivering to</h3>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;font-size:14px;line-height:1.6;">
        <div style="font-weight:600;">${esc(a.fullName)}</div>
        <div>${esc(a.address)}${a.landmark ? ', near ' + esc(a.landmark) : ''}</div>
        <div>${esc(a.city)}, ${esc(a.state)} — ${esc(a.pincode)}</div>
        <div style="margin-top:6px;color:#64748b;font-size:12px;">📞 +91 ${esc(a.mobile)} &nbsp;·&nbsp; ✉ ${esc(a.email)}</div>
      </div>

      ${a.notes ? `<h3 style="margin:24px 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:1px;color:#64748b;">Order notes</h3>
      <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:12px 14px;font-size:14px;">${esc(a.notes).replace(/\n/g, '<br/>')}</div>` : ''}

      <div style="margin-top:24px;padding-top:20px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        Expected dispatch within 3-7 business days. You'll receive a shipping update by email &amp; SMS.
      </div>
    </div>
  </div>
</body></html>`

  const text = [
    `Procur — Order confirmed`,
    `Order: ${order.orderNumber}`,
    `Payment: Cash on Delivery — keep ${currency(order.totals.total)} ready.`,
    ``,
    `Items:`,
    ...order.items.map((it) => `  • ${it.name} (${it.sku}) — ${it.quantity} × ${currency(it.mrp)} = ${currency(it.mrp * it.quantity)}`),
    ``,
    `Subtotal: ${currency(order.totals.subtotal)}`,
    `GST (18%): ${currency(order.totals.gst)}`,
    `Platform Fee: ${currency(order.totals.platformFee || 0)}`,
    `Handling Fee: ${currency(order.totals.handlingFee || 0)}`,
    `Shipping: FREE`,
    `Total: ${currency(order.totals.total)}`,
    ``,
    `Delivering to:`,
    `${a.fullName}`,
    `${a.address}${a.landmark ? ', near ' + a.landmark : ''}`,
    `${a.city}, ${a.state} - ${a.pincode}`,
    `+91 ${a.mobile}  ·  ${a.email}`,
  ].join('\n')

  return { subject, html, text }
}

function buildOpsEmail(order) {
  const a = order.address
  const subject = `[Order] ${order.orderNumber} · ${a.fullName} · ${currency(order.totals.total)} · COD`
  const rows = order.items.map((it) => `<tr><td style="padding:6px;border-bottom:1px solid #eef;">${esc(it.name)} <span style="color:#64748b;font-size:12px;">(${esc(it.sku)}${it.color ? ' · '+esc(it.color) : ''}${it.size ? ' · '+esc(it.size) : ''})</span></td><td style="padding:6px;border-bottom:1px solid #eef;text-align:center;">${Number(it.quantity)}</td><td style="padding:6px;border-bottom:1px solid #eef;text-align:right;">${currency(it.mrp * it.quantity)}</td></tr>`).join('')
  const html = `<div style="font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:640px;margin:0 auto;padding:20px;">
    <h2 style="margin:0 0 12px;">New COD Order — ${esc(order.orderNumber)}</h2>
    <p><strong>${esc(a.fullName)}</strong> · ${esc(a.email)} · +91 ${esc(a.mobile)}</p>
    <p>${esc(a.address)}${a.landmark ? ', near ' + esc(a.landmark) : ''}<br/>${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:12px;">${rows}</table>
    <p style="text-align:right;font-weight:700;margin-top:12px;">Total: ${currency(order.totals.total)} (COD)</p>
    ${a.notes ? `<p><strong>Notes:</strong> ${esc(a.notes)}</p>` : ''}
  </div>`
  return { subject, html, text: `New COD order ${order.orderNumber} — ${a.fullName} — ${currency(order.totals.total)}` }
}

/* ---------------- Public API ---------------- */

export async function createOrder(input, session) {
  const items = Array.isArray(input.items) ? input.items : []
  const err1 = validateItems(items)
  if (err1) return { ok: false, code: 'VALIDATION', error: err1 }
  if (input.paymentMethod !== 'cod' && input.paymentMethod !== 'razorpay') {
    return { ok: false, code: 'VALIDATION', error: 'Unsupported payment method.' }
  }
  const addr = input.address || {}
  const err2 = validateAddress(addr)
  if (err2) return { ok: false, code: 'VALIDATION', error: err2 }

  const db = await getDb()
  const id = randomUUID()
  const orderNumber = await nextOrderNumber(db)
  const now = new Date().toISOString()

  // SEC-101: FIRST resolve every cart item through the DB so we work with
  // server-authoritative prices from here on. Reject the checkout if any SKU
  // is unknown (mock/counterfeit SKU) so a tampered client can't inject an
  // arbitrary product row.
  const { items: enrichedItems, unknownSkus } = await enrichItemsWithManufacturer(items.map((it) => ({
    sku: String(it.sku),
    name: String(it.name),
    slug: it.slug || null,
    image: it.image || null,
    color: it.color || null,
    size: it.size || null,
    quantity: Number(it.quantity),
    // Per-size pair breakdown so the seller sees exactly which sizes the
    // retailer wants when the order lands in their dashboard.
    sizeBreakdown: it.sizeBreakdown && typeof it.sizeBreakdown === 'object'
      ? Object.fromEntries(
          Object.entries(it.sizeBreakdown)
            .map(([k, v]) => [String(k), Math.max(0, Math.round(Number(v) || 0))])
            .filter(([, v]) => v > 0)
        )
      : null,
    pairsPerCarton: Number(it.pairsPerCarton) || null,
    // NB: intentionally NOT forwarding client-supplied `mrp` — enrichment fills it.
  })))
  if (unknownSkus.length > 0) {
    return {
      ok: false,
      code: 'UNKNOWN_SKU',
      unknownSkus,
      error: `We couldn\u2019t verify these items: ${unknownSkus.join(', ')}. Please refresh your cart and try again.`,
    }
  }

  // -------------------- Offers landing page pricing --------------------
  // When the checkout came from /offers (source: 'offers'), re-derive the
  // special price from the super-admin curated offers config. This is fully
  // server-authoritative: the client never sends a price, and if the offers
  // page has been disabled (campaign over) the map is empty so items simply
  // keep their normal retail price.
  const isOfferOrder = input.source === 'offers'
  if (isOfferOrder) {
    try {
      const { getActiveOfferPriceMap } = await import('@/lib/offers/offers-service')
      const offerMap = await getActiveOfferPriceMap()
      for (const it of enrichedItems) {
        const op = Number(offerMap.get(it.sku))
        if (Number.isFinite(op) && op > 0) {
          it.originalRetailerPrice = it.retailerPrice
          it.retailerPrice = op
          it.mrp = op
          // Platform absorbs the discount — seller payout stays untouched.
          it.commission = Math.round(op - Number(it.payoutPrice || 0))
          it.offerApplied = true
        }
      }
    } catch (e) {
      console.error('[offers] price override failed:', e?.message || e)
    }
  }

  // Now compute totals from the enriched (server-priced) items only.
  const totalsInput = enrichedItems.map((it) => ({ mrp: it.retailerPrice, quantity: it.quantity }))

  // Preview promo (if provided) so we can compute the discounted grand total
  // before hitting Mongo. We validate a second time atomically at redemption
  // (see redeemPromoCode) to guard against races on limited-use codes.
  let promoSnapshot = null
  let promoDiscount = 0
  const rawPromoCode = String(input.promoCode || '').trim()
  if (rawPromoCode) {
    const { previewPromoCode } = await import('@/lib/marketing/promo-service')
    const preSubtotal = totalsInput.reduce((s, it) => s + Number(it.mrp || 0) * Number(it.quantity || 0), 0)
    const preview = await previewPromoCode(rawPromoCode, preSubtotal)
    if (!preview.ok) {
      return { ok: false, code: preview.code || 'PROMO_INVALID', error: preview.error }
    }
    promoDiscount = Number(preview.discount || 0)
    promoSnapshot = { ...preview.promo, discount: promoDiscount }
  }

  const totals = calcTotals(totalsInput, { discount: promoDiscount })

  const doc = {
    id,
    orderNumber,
    status: 'placed',
    source: isOfferOrder ? 'offers' : 'marketplace',
    paymentMethod: input.paymentMethod === 'razorpay' ? 'razorpay' : 'cod',
    // Razorpay orders start "unpaid" and flip to "paid" only after signature
    // + webhook verification. COD stays "pending" (paid on delivery).
    paymentStatus: input.paymentMethod === 'razorpay' ? 'unpaid' : 'pending',
    retailerId: session.userId,
    retailerEmail: session.email,
    retailerName: session.name,
    items: enrichedItems,
    address: {
      fullName: String(addr.fullName).trim(),
      email: String(addr.email).trim().toLowerCase(),
      mobile: String(addr.mobile).replace(/\D/g, '').slice(-10),
      address: String(addr.address).trim(),
      landmark: String(addr.landmark || '').trim() || null,
      city: String(addr.city).trim(),
      state: String(addr.state).trim(),
      pincode: String(addr.pincode).trim(),
      country: String(addr.country || 'India').trim(),
      placeId: addr.placeId || null,
      location: addr.location || null,
      notes: String(addr.notes || '').trim() || null,
    },
    totals,
    promo: promoSnapshot,  // null unless a code was applied
    createdAt: now,
    updatedAt: now,
    history: [{ at: now, event: 'placed', by: session.userId }],
    emailStatus: { customer: 'pending', ops: 'pending' },
  }

  await db.collection('orders').insertOne(doc)

  // Atomically increment the promo's usedCount now that the order exists.
  // If redemption fails at this point (e.g. someone just hit the usage limit)
  // we roll the discount back to 0 on the persisted order rather than aborting
  // the whole checkout — the retailer already committed at the previewed price
  // and we honour it as a good-faith fallback (this is extremely rare).
  if (promoSnapshot) {
    try {
      const { redeemPromoCode } = await import('@/lib/marketing/promo-service')
      const rd = await redeemPromoCode(promoSnapshot.code, totals.subtotal, {
        redeemedBy: session.userId,
        orderId: id,
      })
      if (!rd.ok) {
        // Log + strip the promo from the order but do NOT block the customer.
        console.warn('[promo] redemption failed post-insert:', rd.error)
        await db.collection('orders').updateOne({ id }, {
          $set: {
            promo: null,
            promoError: rd.error || 'Redemption failed at insert-time.',
            totals: calcTotals(items, { discount: 0 }),
            updatedAt: new Date().toISOString(),
          },
        })
        doc.promo = null
        doc.totals = calcTotals(items, { discount: 0 })
      } else {
        // Overwrite the snapshot with the atomically-redeemed one (includes
        // redeemedAt).
        doc.promo = { ...promoSnapshot, ...rd.snapshot }
        await db.collection('orders').updateOne(
          { id },
          { $set: { promo: doc.promo, updatedAt: new Date().toISOString() } },
        )
      }
    } catch (e) {
      console.error('[promo] unexpected redemption error:', e?.message || e)
    }
  }

  // Split the parent order into per-manufacturer sub-orders (best-effort, non-fatal).
  try {
    await createSellerOrdersFromParent(doc)
  } catch (e) {
    console.error('[seller-orders] split failed:', e?.message || e)
  }

  // Send confirmation email to the customer (fire-and-forget, non-fatal)
  const customerEmail = buildCustomerEmail(doc)
  const opsEmail = buildOpsEmail(doc)
  const opsRecipients = (process.env.BARGAIN_NOTIFY_TO || 'devottam@oneoto.in,devottam@procur.in')
    .split(',').map((s) => s.trim()).filter(Boolean)

  const [custRes, opsRes] = await Promise.all([
    sendEmail({ to: doc.address.email, subject: customerEmail.subject, html: customerEmail.html, text: customerEmail.text }),
    opsRecipients.length ? sendEmail({ to: opsRecipients, subject: opsEmail.subject, html: opsEmail.html, text: opsEmail.text, replyTo: doc.address.email }) : Promise.resolve({ ok: false, error: 'no recipients' }),
  ])

  const emailStatus = {
    customer: custRes.ok ? 'sent' : 'failed',
    customerError: custRes.ok ? null : custRes.error,
    customerId: custRes.id || null,
    ops: opsRes.ok ? 'sent' : 'failed',
    opsError: opsRes.ok ? null : opsRes.error,
    opsId: opsRes.id || null,
  }
  await db.collection('orders').updateOne(
    { id },
    { $set: { emailStatus, updatedAt: new Date().toISOString() } }
  )

  return { ok: true, order: sanitize({ ...doc, emailStatus }) }
}

export async function listOrdersForRetailer(retailerId, { limit = 50 } = {}) {
  const db = await getDb()
  const rows = await db.collection('orders').find({ retailerId }).sort({ createdAt: -1 }).limit(limit).toArray()
  return rows.map(sanitize)
}

export async function getOrder(id, retailerId) {
  const db = await getDb()
  const row = await db.collection('orders').findOne({ id, retailerId })
  if (!row) return null
  const sellerOrders = await listSellerOrdersForParent(id)
  return { ...sanitize(row), sellerOrders }
}

function sanitize(doc) {
  if (!doc) return null
  const { _id, ...rest } = doc
  return rest
}
