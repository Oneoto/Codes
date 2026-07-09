/**
 * Logistics Service
 * -----------------
 * Powers the Super Admin "Assign Logistics" workflow. Given a manufacturer
 * sub-order that has been ACCEPTED by the seller, an admin can assign a
 * courier / logistics partner. That action:
 *
 *   1. Persists a `logistics` snapshot on the seller_orders doc
 *      { courierName, assignedAt, assignedBy, pickupDueBy, shipEta }
 *   2. Transitions the sub-order status from `accepted` → `ready_for_dispatch`
 *      (matching the existing state machine).
 *   3. Sends TWO transactional emails via Resend:
 *        a) Manufacturer: "Pack the order, pickup in 48 hours".
 *        b) Retailer:     "Your product will ship in 48 hours".
 *
 * Email sending is best-effort — failures are logged into the returned
 * result but do NOT roll back the DB state change (admins can re-notify).
 */
import { MongoClient } from 'mongodb'
import { sendEmail } from '@/lib/email/resend'

let _client
async function getDb() {
  if (!_client) { _client = new MongoClient(process.env.MONGO_URL); await _client.connect() }
  return _client.db(process.env.DB_NAME || 'procur')
}

const strip = (d) => { if (!d) return null; const { _id, ...r } = d; return r }
const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const escapeHtml = (s) => String(s || '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
))

/* --------------------------------------------------------------------- */
/*  Read helpers                                                          */
/* --------------------------------------------------------------------- */

/**
 * List sub-orders across ALL manufacturers for the admin console.
 * @param {{ status?: string, q?: string, limit?: number }} opts
 */
export async function listAllSellerOrdersAdmin({ status, q, limit = 300 } = {}) {
  const db = await getDb()
  const filter = {}
  if (status && status !== 'all') filter.status = status
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    filter.$or = [
      { sellerOrderNumber: rx },
      { parentOrderNumber: rx },
      { manufacturerName: rx },
      { manufacturerCode: rx },
      { retailerName: rx },
      { retailerEmail: rx },
      { retailerCode: rx },
    ]
  }
  const rows = await db.collection('seller_orders')
    .find(filter).sort({ createdAt: -1 }).limit(limit).toArray()
  return rows.map(strip)
}

export async function getSellerOrderAdmin(id) {
  const db = await getDb()
  const row = await db.collection('seller_orders').findOne({ id })
  return row ? strip(row) : null
}

/**
 * Rolled-up counters shown in the admin Orders header.
 */
export async function getSellerOrdersCountsAdmin() {
  const db = await getDb()
  const agg = await db.collection('seller_orders').aggregate([
    { $group: { _id: '$status', c: { $sum: 1 } } },
  ]).toArray()
  const counts = { total: 0, placed: 0, accepted: 0, ready_for_dispatch: 0, dispatched: 0, delivered: 0, rejected: 0 }
  for (const g of agg) { counts.total += g.c; if (g._id in counts) counts[g._id] = g.c }
  return counts
}

/* --------------------------------------------------------------------- */
/*  Manufacturer contact lookup                                           */
/* --------------------------------------------------------------------- */

async function getManufacturerContact(db, manufacturerId) {
  if (!manufacturerId) return null
  const u = await db.collection('users').findOne({ id: manufacturerId })
  if (!u) return null
  const name = u.businessName || u.name || u.fullName || u.email || 'Manufacturer'
  return { email: u.email || null, name }
}

/* --------------------------------------------------------------------- */
/*  Assign logistics                                                      */
/* --------------------------------------------------------------------- */

/**
 * Admin assigns a courier to an accepted sub-order.
 *
 * @param {{ subOrderId: string, courierName: string, adminId: string, notes?: string }} input
 */
export async function assignLogistics({ subOrderId, courierName, adminId, notes }) {
  const id = String(subOrderId || '').trim()
  const courier = String(courierName || '').trim()
  if (!id) return { ok: false, error: 'Missing sub-order id.', code: 'VALIDATION' }
  if (!courier) return { ok: false, error: 'Courier / logistics partner name is required.', code: 'VALIDATION' }

  const db = await getDb()
  const current = await db.collection('seller_orders').findOne({ id })
  if (!current) return { ok: false, error: 'Sub-order not found.', code: 'NOT_FOUND' }

  // Only "accepted" sub-orders can have logistics assigned. If the manufacturer
  // hasn't yet accepted, we surface a clear error so admins know to wait.
  if (current.status !== 'accepted') {
    return {
      ok: false,
      code: 'INVALID_STATUS',
      error: `Logistics can only be assigned to ACCEPTED orders. This one is currently "${current.status}".`,
    }
  }

  const now = new Date()
  const pickupDueBy = new Date(now.getTime() + 48 * 3600_000)
  const shipEta     = new Date(now.getTime() + 48 * 3600_000)
  const logistics = {
    courierName: courier,
    assignedAt:  now.toISOString(),
    assignedBy:  adminId || null,
    pickupDueBy: pickupDueBy.toISOString(),
    shipEta:     shipEta.toISOString(),
    ...(notes ? { notes: String(notes).trim() } : {}),
  }

  await db.collection('seller_orders').updateOne(
    { id },
    {
      $set: {
        status: 'ready_for_dispatch',
        logistics,
        updatedAt: now.toISOString(),
      },
      $push: {
        history: {
          at: now.toISOString(),
          event: 'logistics_assigned',
          by: adminId || null,
          courierName: courier,
        },
      },
    },
  )

  const updated = strip(await db.collection('seller_orders').findOne({ id }))

  // -------------------- Email side-effects (best effort) -----------------
  const mfr = await getManufacturerContact(db, current.manufacturerId)
  const retailerEmail = current.retailerEmail || current.address?.email || null
  const retailerName = current.retailerName || current.address?.fullName || 'Retailer'
  const pickupDeadline = pickupDueBy.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata',
  })
  const shipDeadline = shipEta.toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata',
  })

  const emails = { manufacturer: null, retailer: null }

  if (mfr?.email) {
    emails.manufacturer = await sendEmail({
      to: mfr.email,
      subject: `Pickup scheduled — please pack ${updated.sellerOrderNumber} within 48 hours`,
      html: manufacturerEmailHtml({ order: updated, manufacturer: mfr, courier, pickupDeadline }),
    })
  }
  if (retailerEmail) {
    emails.retailer = await sendEmail({
      to: retailerEmail,
      subject: `Your Procur order ${updated.parentOrderNumber} ships in 48 hours`,
      html: retailerEmailHtml({ order: updated, retailerName, courier, shipDeadline }),
    })
  }

  return { ok: true, order: updated, emails }
}

/* --------------------------------------------------------------------- */
/*  Email templates                                                       */
/* --------------------------------------------------------------------- */

function itemsTable(order) {
  const rows = (order.items || []).map((it) => `
    <tr>
      <td style="padding:8px 12px;border-top:1px solid #e5e7eb;font-size:13px;color:#111827;">${escapeHtml(it.name)}</td>
      <td style="padding:8px 12px;border-top:1px solid #e5e7eb;font-size:13px;color:#4b5563;">${escapeHtml(it.sku || '')}</td>
      <td style="padding:8px 12px;border-top:1px solid #e5e7eb;font-size:13px;color:#4b5563;text-align:center;">${Number(it.quantity || 0)}</td>
    </tr>`).join('')
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;margin-top:16px;background:#fff;">
      <thead>
        <tr style="background:#f9fafb;">
          <th style="padding:10px 12px;text-align:left;font-size:11px;letter-spacing:.08em;color:#6b7280;text-transform:uppercase;">Product</th>
          <th style="padding:10px 12px;text-align:left;font-size:11px;letter-spacing:.08em;color:#6b7280;text-transform:uppercase;">SKU</th>
          <th style="padding:10px 12px;text-align:center;font-size:11px;letter-spacing:.08em;color:#6b7280;text-transform:uppercase;">Qty</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`
}

function manufacturerEmailHtml({ order, manufacturer, courier, pickupDeadline }) {
  const address = order.address || {}
  return `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#f5f5f4;padding:24px;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
      <div style="background:linear-gradient(135deg,#f59e0b,#b45309);padding:24px 28px;color:#fff;">
        <div style="font-size:12px;letter-spacing:.24em;text-transform:uppercase;opacity:.85;">Procur · Logistics</div>
        <div style="font-size:22px;font-weight:800;margin-top:6px;">Pack the order — pickup in 48 hours</div>
      </div>
      <div style="padding:24px 28px;">
        <p style="margin:0;font-size:14px;color:#111827;">Hi ${escapeHtml(manufacturer.name)},</p>
        <p style="margin:12px 0 0;font-size:14px;color:#374151;line-height:1.55;">
          Great news — a courier has been assigned to your accepted order
          <strong>${escapeHtml(order.sellerOrderNumber)}</strong>. Please pack the items
          listed below and have them ready for pickup within
          <strong>48 hours (by ${escapeHtml(pickupDeadline)} IST)</strong>.
        </p>
        <div style="margin-top:20px;padding:14px 16px;border-radius:12px;background:#fff7ed;border:1px solid #fed7aa;">
          <div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#c2410c;font-weight:700;">Courier partner</div>
          <div style="margin-top:4px;font-size:16px;font-weight:700;color:#111827;">${escapeHtml(courier)}</div>
        </div>
        <div style="margin-top:20px;font-size:13px;color:#4b5563;">
          <div><strong style="color:#111827;">Parent order:</strong> ${escapeHtml(order.parentOrderNumber)}</div>
          <div><strong style="color:#111827;">Retailer:</strong> ${escapeHtml(order.retailerName || address.fullName || '—')} (${escapeHtml(order.retailerCode)})</div>
          <div><strong style="color:#111827;">Ship to:</strong> ${escapeHtml(address.city || '')}${address.state ? ', ' + escapeHtml(address.state) : ''} — ${escapeHtml(address.pincode || '')}</div>
          <div style="margin-top:6px;"><strong style="color:#111827;">Your net payout:</strong> ${currency(order.subtotal)}</div>
        </div>
        ${itemsTable(order)}
        <p style="margin:24px 0 0;font-size:13px;color:#4b5563;line-height:1.55;">
          Once the courier picks up the package, the order will automatically flip to
          <em>Dispatched</em> in your Procur dashboard. Please keep the invoice printed
          and attached to the parcel.
        </p>
        <div style="margin-top:24px;text-align:center;">
          <a href="https://procur.in/seller/orders/${escapeHtml(order.id)}" style="display:inline-block;padding:12px 22px;background:#111827;color:#fff;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px;">View sub-order</a>
        </div>
      </div>
      <div style="padding:16px 28px;background:#fafafa;color:#9ca3af;font-size:11px;text-align:center;">Sent by Procur · procur.in</div>
    </div>
  </div>`
}

function retailerEmailHtml({ order, retailerName, courier, shipDeadline }) {
  return `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#f5f5f4;padding:24px;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
      <div style="background:linear-gradient(135deg,#0f172a,#334155);padding:24px 28px;color:#fff;">
        <div style="font-size:12px;letter-spacing:.24em;text-transform:uppercase;opacity:.85;">Procur · Shipping update</div>
        <div style="font-size:22px;font-weight:800;margin-top:6px;">Your order ships in 48 hours</div>
      </div>
      <div style="padding:24px 28px;">
        <p style="margin:0;font-size:14px;color:#111827;">Hi ${escapeHtml(retailerName)},</p>
        <p style="margin:12px 0 0;font-size:14px;color:#374151;line-height:1.55;">
          The manufacturer has accepted your order <strong>${escapeHtml(order.parentOrderNumber)}</strong>
          and a courier has been assigned. Your parcel will be picked up and moving on the network
          within <strong>48 hours (by ${escapeHtml(shipDeadline)} IST)</strong>.
        </p>
        <div style="margin-top:20px;padding:14px 16px;border-radius:12px;background:#f1f5f9;border:1px solid #e2e8f0;">
          <div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#475569;font-weight:700;">Logistics partner</div>
          <div style="margin-top:4px;font-size:16px;font-weight:700;color:#0f172a;">${escapeHtml(courier)}</div>
          <div style="margin-top:8px;font-size:12px;color:#64748b;">A tracking link will be shared here as soon as the parcel is scanned by ${escapeHtml(courier)}.</div>
        </div>
        <div style="margin-top:20px;font-size:13px;color:#4b5563;">
          <div><strong style="color:#111827;">Sub-order:</strong> ${escapeHtml(order.sellerOrderNumber)}</div>
          <div><strong style="color:#111827;">Manufacturer:</strong> ${escapeHtml(order.manufacturerName || '—')} (${escapeHtml(order.manufacturerCode)})</div>
          <div style="margin-top:6px;"><strong style="color:#111827;">Order total:</strong> ${currency(order.retailerSubtotal || 0)}</div>
        </div>
        ${itemsTable(order)}
        <div style="margin-top:24px;text-align:center;">
          <a href="https://procur.in/retailer/orders/${escapeHtml(order.parentOrderId)}" style="display:inline-block;padding:12px 22px;background:#f59e0b;color:#111827;border-radius:10px;text-decoration:none;font-weight:800;font-size:14px;">Track order</a>
        </div>
      </div>
      <div style="padding:16px 28px;background:#fafafa;color:#9ca3af;font-size:11px;text-align:center;">Sent by Procur · procur.in</div>
    </div>
  </div>`
}
