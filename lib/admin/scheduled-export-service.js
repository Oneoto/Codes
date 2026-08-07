/**
 * Scheduled product export — Mongo-backed settings + core "send now" logic.
 *
 * The scheduler config lives in a singleton doc in `settings` collection with
 * `_id: 'scheduled_product_export'`. We keep the recipient list, format,
 * enabled flag, and the last-run audit here so the admin UI can render a
 * dashboard AND external cron services can hit the send endpoint without
 * needing separate storage.
 */
import { getDb as _sharedGetDb } from '@/lib/db/mongo'
import { sendEmail } from '@/lib/email/resend'
import { buildProductExportRows, rowsToCsv, rowsToXlsxBuffer } from '@/lib/admin/product-export'

const SETTINGS_ID = 'scheduled_product_export'

async function db() { return _sharedGetDb() }

/**
 * Default config used when the settings doc doesn't exist yet.
 */
const DEFAULTS = {
  enabled:    true,
  recipients: ['d@procur.in'],
  format:     'csv',        // csv | xlsx
  subjectPrefix: 'Procur — Daily Product Catalogue',
  // Human-readable — the actual trigger time is controlled by the external
  // cron service. This is just for the UI to show "next run".
  scheduleLabel: 'Daily at 8:00 PM IST',
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function getScheduledExportSettings() {
  const doc = await (await db()).collection('settings').findOne({ _id: SETTINGS_ID })
  if (!doc) return { ...DEFAULTS, lastRun: null, lastError: null }
  const { _id, ...rest } = doc
  return {
    enabled:       rest.enabled ?? DEFAULTS.enabled,
    recipients:    Array.isArray(rest.recipients) && rest.recipients.length > 0 ? rest.recipients : DEFAULTS.recipients,
    format:        rest.format === 'xlsx' ? 'xlsx' : DEFAULTS.format,
    subjectPrefix: rest.subjectPrefix || DEFAULTS.subjectPrefix,
    scheduleLabel: rest.scheduleLabel || DEFAULTS.scheduleLabel,
    lastRun:       rest.lastRun || null,
    lastError:     rest.lastError || null,
    lastMessageId: rest.lastMessageId || null,
    lastRowCount:  rest.lastRowCount ?? null,
  }
}

/**
 * Patch settings. Only whitelisted fields are ever written.
 */
export async function updateScheduledExportSettings(patch = {}) {
  const $set = { updatedAt: new Date() }
  const errors = {}

  if (patch.enabled !== undefined) $set.enabled = !!patch.enabled
  if (patch.format !== undefined) {
    $set.format = String(patch.format).toLowerCase() === 'xlsx' ? 'xlsx' : 'csv'
  }
  if (patch.subjectPrefix !== undefined) {
    $set.subjectPrefix = String(patch.subjectPrefix || '').trim().slice(0, 120) || DEFAULTS.subjectPrefix
  }
  if (patch.scheduleLabel !== undefined) {
    $set.scheduleLabel = String(patch.scheduleLabel || '').trim().slice(0, 80) || DEFAULTS.scheduleLabel
  }
  if (patch.recipients !== undefined) {
    let list = patch.recipients
    if (typeof list === 'string') list = list.split(/[,\n;]+/).map((s) => s.trim())
    if (!Array.isArray(list)) list = []
    const cleaned = []
    for (const raw of list) {
      const v = String(raw || '').trim().toLowerCase()
      if (!v) continue
      if (!EMAIL_RE.test(v)) { errors.recipients = `Invalid email: ${v}`; break }
      if (!cleaned.includes(v)) cleaned.push(v)
    }
    if (errors.recipients) return { ok: false, error: errors.recipients }
    if (cleaned.length === 0) return { ok: false, error: 'At least one recipient email is required.' }
    if (cleaned.length > 10)  return { ok: false, error: 'Max 10 recipients allowed.' }
    $set.recipients = cleaned
  }

  const dbi = await db()
  await dbi.collection('settings').updateOne(
    { _id: SETTINGS_ID },
    { $set, $setOnInsert: { createdAt: new Date() } },
    { upsert: true }
  )
  return { ok: true, settings: await getScheduledExportSettings() }
}

/**
 * Record the outcome of a scheduled run so the admin UI can render "last run"
 * status without digging through logs.
 */
async function recordRunResult({ ok, count, messageId, error, filename }) {
  const dbi = await db()
  await dbi.collection('settings').updateOne(
    { _id: SETTINGS_ID },
    {
      $set: {
        lastRun: {
          at:        new Date().toISOString(),
          ok:        !!ok,
          rowCount:  count ?? 0,
          messageId: messageId || null,
          filename:  filename || null,
          error:     ok ? null : (error || 'Unknown error'),
        },
        lastError: ok ? null : (error || 'Unknown error'),
        lastMessageId: messageId || null,
        lastRowCount:  count ?? 0,
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true }
  )
}

/**
 * Core "send now" — used by BOTH the manual "Send test now" button AND the
 * external cron endpoint. Returns { ok, count, messageId, error }.
 *
 * @param {Object} [opts]
 * @param {string} [opts.origin]         Base URL for ShareURL column.
 * @param {string[]} [opts.overrideTo]   If provided, send to these emails
 *                                       instead of the saved recipient list.
 * @param {'csv'|'xlsx'} [opts.format]   Override format for this run only.
 * @param {string} [opts.reason]         Free-text label for the audit trail
 *                                       (e.g. "cron", "manual test").
 */
export async function sendScheduledProductExport(opts = {}) {
  const settings = await getScheduledExportSettings()
  if (settings.enabled === false && opts.reason !== 'manual') {
    return { ok: false, skipped: true, error: 'Scheduled export is disabled.' }
  }

  const recipients = Array.isArray(opts.overrideTo) && opts.overrideTo.length > 0
    ? opts.overrideTo
    : settings.recipients
  if (!recipients || recipients.length === 0) {
    const err = 'No recipient emails configured.'
    await recordRunResult({ ok: false, error: err })
    return { ok: false, error: err }
  }

  const format = (opts.format === 'xlsx' ? 'xlsx' : (settings.format === 'xlsx' ? 'xlsx' : 'csv'))
  const origin = opts.origin || process.env.NEXT_PUBLIC_BASE_URL || ''
  const rows = await buildProductExportRows({ origin })

  const stamp    = new Date().toISOString().slice(0, 10)
  const filename = `procur-products-${stamp}.${format}`
  const content  = format === 'xlsx' ? Buffer.from(await rowsToXlsxBuffer(rows)) : rowsToCsv(rows)
  const contentType = format === 'xlsx'
    ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    : 'text/csv'

  const dateHuman = new Date().toLocaleString('en-IN', {
    dateStyle: 'full', timeStyle: 'short', timeZone: 'Asia/Kolkata',
  })

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;">
      <div style="background:linear-gradient(135deg,#0f172a,#1e40af);color:#fff;border-radius:16px;padding:24px;">
        <div style="font-size:12px;text-transform:uppercase;letter-spacing:2px;opacity:.7;font-weight:600;">Procur \u00b7 Automated report</div>
        <h1 style="margin:8px 0 4px;font-size:22px;">Daily Product Catalogue \u2014 ${stamp}</h1>
        <div style="opacity:.8;font-size:13px;">${dateHuman}</div>
      </div>
      <div style="background:#fff;border-radius:16px;margin-top:12px;padding:20px;border:1px solid #e2e8f0;">
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#64748b;font-weight:700;">Products in this file</div>
            <div style="font-size:28px;font-weight:800;color:#0f172a;margin-top:2px;">${rows.length.toLocaleString('en-IN')}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#64748b;font-weight:700;">Attachment</div>
            <div style="font-size:14px;font-weight:600;color:#0f172a;margin-top:2px;">${filename}</div>
            <div style="font-size:11px;color:#64748b;">${format.toUpperCase()} \u00b7 opens in Excel &amp; Google Sheets</div>
          </div>
        </div>
        <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;">
        <p style="margin:0;color:#475569;font-size:14px;line-height:1.6;">
          Attached is today's full product catalogue export. Every row includes SKU, category,
          base &amp; retailer price, manufacturer, MOQ, size distribution, images, and a public
          <b>Share URL</b> that opens on procur.in.
        </p>
        <div style="margin-top:16px;font-size:12px;color:#64748b;">
          Sent automatically by <b>Procur Super Admin</b> \u2022 To change recipients or turn this off,
          open <a href="${origin ? origin + '/admin/products' : '/admin/products'}" style="color:#2563eb;">Product Management \u2192 Schedule</a>.
        </div>
      </div>
    </div>
  `

  const send = await sendEmail({
    to: recipients,
    subject: `${settings.subjectPrefix || DEFAULTS.subjectPrefix} \u2014 ${stamp} (${rows.length} products)`,
    html,
    text: `Procur Daily Product Catalogue — ${stamp}\n\n${rows.length} products attached as ${filename}.\n\nManage recipients: ${origin || ''}/admin/products`,
    attachments: [{ filename, content, contentType }],
  })

  if (!send.ok) {
    await recordRunResult({ ok: false, error: send.error, filename, count: rows.length })
    return { ok: false, error: send.error, count: rows.length }
  }

  await recordRunResult({ ok: true, count: rows.length, messageId: send.id, filename })
  return { ok: true, count: rows.length, messageId: send.id, recipients, filename }
}
