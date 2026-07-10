/**
 * Bargain service.
 *
 * Persists retailer bargain offers into MongoDB and triggers a transactional
 * email notification to the internal ops team via Resend. The email failure
 * is NEVER allowed to block the bargain being saved — we simply annotate the
 * emailStatus + emailError fields on the document.
 */
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'
import { sendEmail } from '@/lib/email/resend'

let _client
async function getDb() {
  if (!_client) {
    _client = new MongoClient(process.env.MONGO_URL)
    await _client.connect()
  }
  return _client.db(process.env.DB_NAME || 'procur')
}

async function nextBargainNumber(db) {
  const now = new Date()
  const y = String(now.getUTCFullYear()).slice(-2)
  const m = String(now.getUTCMonth() + 1).padStart(2, '0')
  const d = String(now.getUTCDate()).padStart(2, '0')
  const bucket = `${y}${m}${d}`
  const r = await db.collection('bargain_counter').findOneAndUpdate(
    { _id: bucket },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after' }
  )
  const seq = (r?.value?.seq ?? r?.seq ?? 1)
  return `BRG-${bucket}-${String(seq).padStart(4, '0')}`
}

/* -------------------- Validation -------------------- */

function normalize(input, session) {
  const num = (v) => (v === undefined || v === null || v === '' ? undefined : Number(v))
  return {
    retailerId: session.userId,
    retailerEmail: session.email,
    retailerName: session.name,
    sku: String(input.sku || '').trim().toUpperCase(),
    productName: String(input.productName || '').trim() || null,
    listedPrice: num(input.listedPrice),
    offerPrice: num(input.offerPrice),
    quantity: num(input.quantity),
    notes: String(input.notes || '').slice(0, 1000),
  }
}

function validate(b) {
  if (!b.sku) return 'SKU number is required.'
  if (!Number.isFinite(b.listedPrice) || b.listedPrice <= 0) return 'Platform listed price must be greater than 0.'
  if (!Number.isFinite(b.offerPrice) || b.offerPrice <= 0) return 'Your offer price must be greater than 0.'
  if (!Number.isFinite(b.quantity) || b.quantity < 1) return 'Quantity must be at least 1.'
  return null
}

/* -------------------- Email content -------------------- */

function currency(n) {
  return '₹' + Number(n || 0).toLocaleString('en-IN')
}
// SEC-004: escape every retailer-supplied field before HTML interpolation.
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
))

function buildEmail(bargain) {
  const discount = bargain.listedPrice > 0
    ? Math.round(((bargain.listedPrice - bargain.offerPrice) / bargain.listedPrice) * 100)
    : 0
  const totalOffer = bargain.offerPrice * bargain.quantity
  const orderValue = bargain.listedPrice * bargain.quantity

  const subject = `[Bargain] ${bargain.bargainNumber} · ${bargain.retailerName || bargain.retailerEmail} → SKU ${bargain.sku} · ${currency(bargain.offerPrice)}/pair · ${bargain.quantity} pairs`

  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 12px rgba(15,23,42,0.08);">
    <div style="background:linear-gradient(135deg,#1e40af,#4338ca);padding:24px 28px;color:#fff;">
      <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;opacity:0.9;font-weight:700;">PROCUR · New Bargain Request</div>
      <h1 style="margin:6px 0 0;font-size:22px;letter-spacing:-0.5px;">${esc(bargain.retailerName || 'Retailer')} wants a better price</h1>
      <div style="margin-top:6px;font-size:13px;opacity:0.9;">
        <span style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.25);border-radius:999px;padding:2px 10px;font-family:monospace;font-weight:700;">${esc(bargain.bargainNumber)}</span>
        &nbsp; · &nbsp; ${new Date(bargain.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST
      </div>
    </div>

    <div style="padding:28px;">
      <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:10px 0;color:#64748b;width:180px;">Retailer</td>
          <td style="padding:10px 0;font-weight:600;">${esc(bargain.retailerName || '—')}<br/>
            <span style="font-weight:400;color:#64748b;font-size:12px;">${esc(bargain.retailerEmail)}</span>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#64748b;border-top:1px solid #e2e8f0;">SKU Number</td>
          <td style="padding:10px 0;font-weight:700;font-family:monospace;font-size:15px;border-top:1px solid #e2e8f0;">${esc(bargain.sku)}</td>
        </tr>
        ${bargain.productName ? `<tr>
          <td style="padding:10px 0;color:#64748b;border-top:1px solid #e2e8f0;">Product</td>
          <td style="padding:10px 0;font-weight:600;border-top:1px solid #e2e8f0;">${esc(bargain.productName)}</td>
        </tr>` : ''}
        <tr>
          <td style="padding:10px 0;color:#64748b;border-top:1px solid #e2e8f0;">Platform Listed Price</td>
          <td style="padding:10px 0;font-weight:600;border-top:1px solid #e2e8f0;">${currency(bargain.listedPrice)} / pair</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#64748b;border-top:1px solid #e2e8f0;">Retailer's Offer</td>
          <td style="padding:10px 0;font-weight:700;color:#059669;border-top:1px solid #e2e8f0;">${currency(bargain.offerPrice)} / pair</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#64748b;border-top:1px solid #e2e8f0;">Requested Quantity</td>
          <td style="padding:10px 0;font-weight:600;border-top:1px solid #e2e8f0;">${Number(bargain.quantity).toLocaleString('en-IN')} pairs</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#64748b;border-top:1px solid #e2e8f0;">Discount ask</td>
          <td style="padding:10px 0;font-weight:600;border-top:1px solid #e2e8f0;">
            <span style="background:${discount >= 20 ? '#fef3c7' : '#dbeafe'};color:${discount >= 20 ? '#b45309' : '#1e40af'};padding:2px 8px;border-radius:6px;font-size:12px;font-weight:700;">
              ${discount}% off
            </span>
          </td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#64748b;border-top:1px solid #e2e8f0;">Order Value (at offer)</td>
          <td style="padding:10px 0;font-weight:700;font-size:16px;border-top:1px solid #e2e8f0;">${currency(totalOffer)}<br/>
            <span style="font-weight:400;color:#64748b;font-size:12px;">vs listed ${currency(orderValue)}</span>
          </td>
        </tr>
      </table>

      ${bargain.notes ? `
      <div style="margin-top:20px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 16px;">
        <div style="font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:1px;font-weight:700;margin-bottom:6px;">Notes from retailer</div>
        <div style="font-size:14px;line-height:1.6;">${esc(bargain.notes).replace(/\n/g, '<br/>')}</div>
      </div>` : ''}

      <div style="margin-top:24px;padding-top:20px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
        Reply to this email or contact the retailer at <a href="mailto:${esc(bargain.retailerEmail)}" style="color:#2563eb;">${esc(bargain.retailerEmail)}</a>.
      </div>
    </div>
  </div>
</body></html>`

  const text = [
    `PROCUR — New Bargain Request`,
    `Ref: ${bargain.bargainNumber}`,
    `Time: ${new Date(bargain.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`,
    ``,
    `Retailer: ${bargain.retailerName || '—'} (${bargain.retailerEmail})`,
    `SKU: ${bargain.sku}`,
    bargain.productName ? `Product: ${bargain.productName}` : null,
    `Platform Listed Price: ${currency(bargain.listedPrice)} / pair`,
    `Retailer's Offer: ${currency(bargain.offerPrice)} / pair`,
    `Requested Quantity: ${bargain.quantity} pairs`,
    `Discount ask: ${discount}%`,
    `Order Value (at offer): ${currency(totalOffer)} (vs listed ${currency(orderValue)})`,
    bargain.notes ? `\nNotes:\n${bargain.notes}` : null,
  ].filter(Boolean).join('\n')

  return { subject, html, text }
}

/* -------------------- Public API -------------------- */

export async function createBargain(input, session) {
  const db = await getDb()
  const base = normalize(input, session)
  const err = validate(base)
  if (err) return { ok: false, code: 'VALIDATION', error: err }

  const id = randomUUID()
  const bargainNumber = await nextBargainNumber(db)
  const now = new Date().toISOString()

  const doc = {
    id,
    bargainNumber,
    status: 'submitted',
    ...base,
    createdAt: now,
    updatedAt: now,
    emailStatus: 'pending',
    emailId: null,
    emailError: null,
    emailRecipients: (process.env.BARGAIN_NOTIFY_TO || '').split(',').map((s) => s.trim()).filter(Boolean),
  }

  // Save FIRST — email failures must never lose the record.
  await db.collection('bargains').insertOne(doc)

  // Best-effort email notification
  const to = doc.emailRecipients
  let emailStatus = 'skipped'
  let emailId = null
  let emailError = null
  if (to.length > 0) {
    const { subject, html, text } = buildEmail(doc)
    const result = await sendEmail({
      to,
      subject,
      html,
      text,
      replyTo: session.email,
    })
    if (result.ok) {
      emailStatus = 'sent'
      emailId = result.id || null
    } else {
      emailStatus = 'failed'
      emailError = result.error || 'Unknown'
    }
    await db.collection('bargains').updateOne(
      { id },
      { $set: { emailStatus, emailId, emailError, updatedAt: new Date().toISOString() } }
    )
  }

  return {
    ok: true,
    bargain: sanitize({ ...doc, emailStatus, emailId, emailError }),
  }
}

export async function listBargainsForRetailer(retailerId, { limit = 50 } = {}) {
  const db = await getDb()
  const rows = await db.collection('bargains')
    .find({ retailerId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray()
  return rows.map(sanitize)
}

function sanitize(doc) {
  if (!doc) return null
  const { _id, ...rest } = doc
  return rest
}
