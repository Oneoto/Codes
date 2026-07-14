import { NextResponse } from 'next/server'
import { MongoClient } from 'mongodb'
import { randomUUID } from 'crypto'

let client
async function getDb() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL)
    await client.connect()
  }
  const dbName = process.env.DB_NAME || 'procur'
  return client.db(dbName)
}

function json(data, status = 200, headers = undefined) {
  return NextResponse.json(data, headers ? { status, headers } : { status })
}

export async function GET(request, { params }) {
  const p = await params
  const path = (p?.path || []).join('/')
  try {
    if (path === 'auth/me') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return NextResponse.json({ ok: false, authenticated: false }, { status: 401 })
      return NextResponse.json({ ok: true, authenticated: true, user: { id: s.userId, email: s.email, role: s.role, name: s.name } })
    }
    if (path === 'auth/reset-password/verify') {
      // Non-destructive token validity check for the /reset-password page so
      // we can show "link expired" without letting the user type a new pwd.
      const url = new URL(request.url)
      const token = url.searchParams.get('token') || ''
      const { verifyPasswordResetToken } = await import('@/lib/auth/password-reset-service')
      const r = await verifyPasswordResetToken(token)
      return json(r, r.ok ? 200 : 400)
    }
    if (path === '' || path === undefined) {
      return json({ ok: true, service: 'procur-b2b', status: 'live' })
    }
    if (path.startsWith('onboarding/')) {
      const id = path.split('/')[1]
      const db = await getDb()
      const doc = await db.collection('onboarding').findOne({ id })
      return json({ ok: true, doc })
    }

    /* -------------------- RFQs -------------------- */
    if (path === 'rfqs') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      if (s.role !== 'retailer' && s.role !== 'admin') return json({ ok: false, error: 'Forbidden.' }, 403)
      const { listRfqsForRetailer, countRfqsForRetailer } = await import('@/lib/rfq/rfq-service')
      const rfqs = await listRfqsForRetailer(s.userId)
      const pending = await countRfqsForRetailer(s.userId, { status: 'submitted' })
      return json({ ok: true, rfqs, counts: { total: rfqs.length, pending } })
    }
    if (path === 'rfqs/count') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const { countRfqsForRetailer } = await import('@/lib/rfq/rfq-service')
      const total = await countRfqsForRetailer(s.userId)
      const pending = await countRfqsForRetailer(s.userId, { status: 'submitted' })
      return json({ ok: true, total, pending })
    }
    if (path.startsWith('rfqs/')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const id = path.split('/')[1]
      const { getRfq } = await import('@/lib/rfq/rfq-service')
      const rfq = await getRfq(id, s.userId)
      if (!rfq) return json({ ok: false, error: 'RFQ not found.' }, 404)
      return json({ ok: true, rfq })
    }

    /* -------------------- Bargains -------------------- */
    if (path === 'bargains') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const { listBargainsForRetailer } = await import('@/lib/bargain/bargain-service')
      const bargains = await listBargainsForRetailer(s.userId)
      return json({ ok: true, bargains })
    }

    /* -------------------- Places autocomplete -------------------- */
    // SEC-005: paid OlaMaps endpoints — require session + per-caller rate
    // limit so anonymous scripts can't drain our quota.
    if (path === 'places/autocomplete') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in to use address search.' }, 401)
      const { placesAutocompleteLimiter } = await import('@/lib/utils/rate-limit')
      const rl = placesAutocompleteLimiter.check(request, { key: `u:${s.userId}` })
      if (!rl.ok) return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)
      const url = new URL(request.url)
      const q = url.searchParams.get('q') || url.searchParams.get('input') || ''
      const location = url.searchParams.get('location') || undefined
      const { autocomplete } = await import('@/lib/places/olamaps')
      const result = await autocomplete(q, { location })
      return json({ ok: true, ...result }, 200, rl.headers)
    }
    if (path.startsWith('places/details/')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in to fetch place details.' }, 401)
      const { placesDetailsLimiter } = await import('@/lib/utils/rate-limit')
      const rl = placesDetailsLimiter.check(request, { key: `u:${s.userId}` })
      if (!rl.ok) return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)
      const placeId = path.slice('places/details/'.length)
      const { placeDetails } = await import('@/lib/places/olamaps')
      const result = await placeDetails(placeId)
      return json(result, result.ok ? 200 : 400, rl.headers)
    }

    /* -------------------- Orders -------------------- */
    if (path === 'orders') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const { listOrdersForRetailer } = await import('@/lib/orders/order-service')
      const orders = await listOrdersForRetailer(s.userId)
      return json({ ok: true, orders })
    }
    if (path.startsWith('orders/')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const parts = path.split('/')
      const id = parts[1]
      const { getOrder } = await import('@/lib/orders/order-service')
      const order = await getOrder(id, s.userId)
      if (!order) return json({ ok: false, error: 'Order not found.' }, 404)

      // Invoice PDF download: /api/orders/{id}/invoice
      if (parts[2] === 'invoice') {
        const { generateInvoicePdf } = await import('@/lib/orders/invoice-pdf')
        const buf = await generateInvoicePdf(order)
        return new NextResponse(buf, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `attachment; filename="Invoice-${order.orderNumber}.pdf"`,
            'Content-Length': String(buf.length),
            'Cache-Control': 'no-store',
          },
        })
      }
      return json({ ok: true, order })
    }

    /* -------------------- Seller Orders (manufacturer view) -------------------- */
    if (path === 'seller/orders') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can view seller orders.' }, 403)
      }
      const { listSellerOrdersForManufacturer } = await import('@/lib/orders/seller-orders-service')
      const orders = await listSellerOrdersForManufacturer(s.userId)
      return json({ ok: true, orders, counts: {
        total: orders.length,
        placed: orders.filter((o) => o.status === 'placed').length,
        accepted: orders.filter((o) => o.status === 'accepted').length,
        ready: orders.filter((o) => o.status === 'ready_for_dispatch').length,
        dispatched: orders.filter((o) => o.status === 'dispatched').length,
        delivered: orders.filter((o) => o.status === 'delivered').length,
        rejected: orders.filter((o) => o.status === 'rejected').length,
      } })
    }
    if (path.startsWith('seller/orders/')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can view seller orders.' }, 403)
      }
      const id = path.slice('seller/orders/'.length)
      const { getSellerOrderForManufacturer } = await import('@/lib/orders/seller-orders-service')
      const order = await getSellerOrderForManufacturer(id, s.userId)
      if (!order) return json({ ok: false, error: 'Order not found.' }, 404)
      return json({ ok: true, order })
    }
    if (path === 'products') {
      const { listAllProducts } = await import('@/lib/products/product-service')
      const products = await listAllProducts()
      // Retailer-facing view: `mrp` shown to buyers is the marked-up retail price.
      const forRetailer = products.map((p) => ({ ...p, mrp: p.retailerPrice }))
      return json({ ok: true, products: forRetailer })
    }
    if (path === 'products/mine') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const { listProductsByManufacturer } = await import('@/lib/products/product-service')
      const products = await listProductsByManufacturer(s.userId)
      return json({ ok: true, products })
    }
    if (path === 'products/bulk/template') {
      const { templateCsv } = await import('@/lib/products/bulk-parser')
      return new NextResponse(templateCsv(), {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="procur-products-template.csv"',
        },
      })
    }

    /* -------------------- Account: bank details -------------------- */
    if (path === 'account/bank-details') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      const { getBankDetails, maskBank } = await import('@/lib/account/bank-service')
      const b = await getBankDetails(s.userId)
      return json({ ok: true, bankDetails: b ? maskBank(b) : null })
    }

    /* -------------------- Seller Payouts -------------------- */
    if (path === 'seller/payouts') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can view payouts.' }, 403)
      }
      const { previewPayoutForManufacturer, lifetimeStatsForManufacturer, listPayoutsForManufacturer } =
        await import('@/lib/payouts/payout-service')
      const [preview, stats, history] = await Promise.all([
        previewPayoutForManufacturer(s.userId),
        lifetimeStatsForManufacturer(s.userId),
        listPayoutsForManufacturer(s.userId),
      ])
      const { getBankDetails, maskBank } = await import('@/lib/account/bank-service')
      const bank = await getBankDetails(s.userId)
      return json({ ok: true, preview, stats, history, bankDetails: bank ? maskBank(bank) : null })
    }

    /* -------------------- User Notifications (retailer + manufacturer feed) -------------------- */
    if (path === 'notifications') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      const { listUserNotifications } = await import('@/lib/marketing/notification-service')
      const { items, unread } = await listUserNotifications(s.userId, s.role)
      return json({ ok: true, items, unread })
    }

    /* -------------------- Admin routes -------------------- */
    if (path.startsWith('admin/')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)

      if (path === 'admin/dashboard') {
        const { getDashboardStats } = await import('@/lib/admin/admin-service')
        return json({ ok: true, stats: await getDashboardStats() })
      }
      if (path === 'admin/users') {
        const url = new URL(request.url)
        const { listUsers } = await import('@/lib/admin/admin-service')
        return json({ ok: true, users: await listUsers({ role: url.searchParams.get('role'), q: url.searchParams.get('q') }) })
      }
      if (path.startsWith('admin/users/') && path.endsWith('/detail')) {
        const id = path.slice('admin/users/'.length, -('/detail'.length))
        const { getUserDetail } = await import('@/lib/admin/admin-service')
        const r = await getUserDetail(id)
        return json(r, r.ok ? 200 : 404)
      }
      if (path === 'admin/products') {
        const url = new URL(request.url)
        const { listAllProductsAdmin } = await import('@/lib/admin/admin-service')
        return json({ ok: true, products: await listAllProductsAdmin({ q: url.searchParams.get('q'), category: url.searchParams.get('category') }) })
      }
      if (path === 'admin/orders') {
        const url = new URL(request.url)
        const { listAllOrdersAdmin } = await import('@/lib/admin/admin-service')
        return json({ ok: true, orders: await listAllOrdersAdmin({ q: url.searchParams.get('q'), status: url.searchParams.get('status') }) })
      }
      if (path === 'admin/seller-orders') {
        const url = new URL(request.url)
        const { listAllSellerOrdersAdmin, getSellerOrdersCountsAdmin } = await import('@/lib/logistics/logistics-service')
        const [orders, counts] = await Promise.all([
          listAllSellerOrdersAdmin({ q: url.searchParams.get('q'), status: url.searchParams.get('status') }),
          getSellerOrdersCountsAdmin(),
        ])
        return json({ ok: true, orders, counts })
      }
      if (path.startsWith('admin/seller-orders/') && path.split('/').length === 3) {
        const id = path.slice('admin/seller-orders/'.length)
        const { getSellerOrderAdmin } = await import('@/lib/logistics/logistics-service')
        const order = await getSellerOrderAdmin(id)
        if (!order) return json({ ok: false, error: 'Not found.' }, 404)
        return json({ ok: true, order })
      }
      if (path === 'admin/reports') {
        const url = new URL(request.url)
        const days = Math.max(1, Math.min(365, Number(url.searchParams.get('days') || 30)))
        const { getReportsData } = await import('@/lib/admin/admin-service')
        return json({ ok: true, report: await getReportsData({ days }) })
      }
      if (path === 'admin/reports/export') {
        const url = new URL(request.url)
        const days = Math.max(1, Math.min(365, Number(url.searchParams.get('days') || 30)))
        const format = String(url.searchParams.get('format') || 'csv').toLowerCase()
        const type = String(url.searchParams.get('type') || 'summary').toLowerCase()
        const { getReportsData } = await import('@/lib/admin/admin-service')
        const { exportCsv, exportXlsx, exportPdf } = await import('@/lib/admin/report-exporter')
        const report = await getReportsData({ days })
        let out
        if (format === 'xlsx' || format === 'excel') out = await exportXlsx(report, type)
        else if (format === 'pdf')                   out = await exportPdf(report, type)
        else                                          out = exportCsv(report, type)
        return new Response(out.body, {
          status: 200,
          headers: {
            'Content-Type': out.contentType,
            'Content-Disposition': `attachment; filename="${out.filename}"`,
            'Cache-Control': 'no-store',
          },
        })
      }
      if (path === 'admin/marketing/promos') {
        const { listPromoCodes } = await import('@/lib/marketing/promo-service')
        return json({ ok: true, promos: await listPromoCodes() })
      }
      if (path === 'admin/marketing/notifications') {
        const { listAllNotifications } = await import('@/lib/marketing/notification-service')
        return json({ ok: true, notifications: await listAllNotifications() })
      }
      if (path === 'admin/settings') {
        const { getPlatformSettings } = await import('@/lib/platform/settings-service')
        return json({ ok: true, settings: await getPlatformSettings() })
      }
      if (path === 'admin/creators') {
        const url = new URL(request.url)
        const { listCreatorsAdmin } = await import('@/lib/creators/creator-service')
        const r = await listCreatorsAdmin({
          status: url.searchParams.get('status') || 'all',
          q: url.searchParams.get('q') || '',
          limit: url.searchParams.get('limit') || 100,
        })
        return json({ ok: true, ...r })
      }
      if (path.startsWith('admin/creators/') && path.split('/').length === 3) {
        const id = path.slice('admin/creators/'.length)
        const { getCreatorAdmin } = await import('@/lib/creators/creator-service')
        const creator = await getCreatorAdmin(id)
        if (!creator) return json({ ok: false, error: 'Creator not found.' }, 404)
        return json({ ok: true, creator })
      }
      return json({ ok: false, error: 'Not found.' }, 404)
    }

    /* -------------------- R2 upload proxy: GET /api/uploads/{key...} -------------------- */
    if (path.startsWith('uploads/')) {
      const key = path.slice('uploads/'.length)
      if (!key) return json({ ok: false, error: 'Missing key.' }, 400)
      // SEC-003: reject path-traversal-ish keys.
      if (key.includes('..') || key.startsWith('/') || key.includes('\\')) {
        return json({ ok: false, error: 'Invalid key.' }, 400)
      }
      try {
        const { getObjectStream, SAFE_IMAGE_MIME, SAFE_DOC_MIME } = await import('@/lib/storage/r2')
        const { body, contentType, contentLength } = await getObjectStream(key)
        // SEC-003 defense-in-depth:
        //   * Normalise the served Content-Type to an allowlisted image/PDF
        //     mime, or force application/octet-stream so browsers cannot
        //     render HTML/SVG/JS uploaded before this fix.
        //   * Always send X-Content-Type-Options: nosniff so browsers don't
        //     "helpfully" re-sniff us into rendering active content.
        //   * If the content is neither a safe image nor a PDF, force download
        //     instead of inline render.
        const stored = String(contentType || '').toLowerCase()
        const isSafeImage = SAFE_IMAGE_MIME.has(stored)
        const isSafeDoc   = SAFE_DOC_MIME.has(stored)
        const safeType = isSafeImage || isSafeDoc ? stored : 'application/octet-stream'
        const disposition = isSafeImage || isSafeDoc ? 'inline' : `attachment; filename="download.bin"`
        return new NextResponse(body, {
          status: 200,
          headers: {
            'Content-Type': safeType,
            'X-Content-Type-Options': 'nosniff',
            'Content-Disposition': disposition,
            'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
            'Referrer-Policy': 'no-referrer',
            ...(contentLength ? { 'Content-Length': String(contentLength) } : {}),
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        })
      } catch (e) {
        return json({ ok: false, error: e.message || 'not_found' }, 404)
      }
    }

    return json({ ok: true, path })
  } catch (e) {
    return json({ ok: false, error: e.message }, 500)
  }
}

export async function POST(request, { params }) {
  const p = await params
  const path = (p?.path || []).join('/')
  try {
    /* -------------------- File uploads (multipart) -------------------- */
    if (path === 'uploads') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const form = await request.formData().catch(() => null)
      if (!form) return json({ ok: false, error: 'Invalid multipart body.' }, 400)
      const files = form.getAll('files').filter((f) => f && typeof f === 'object' && 'arrayBuffer' in f)
      if (files.length === 0) return json({ ok: false, error: 'No files provided.' }, 400)
      if (files.length > 10) return json({ ok: false, error: 'Max 10 files per request.' }, 400)
      // Optional: kind=document lets creators upload PDF media kits. Anything else -> image.
      const kind = String(form.get('kind') || 'image').toLowerCase() === 'document' ? 'document' : 'image'
      const prefix = String(form.get('prefix') || (kind === 'document' ? 'creators/docs' : 'products'))
      // PDFs can legitimately be larger than product images.
      const maxSize = kind === 'document' ? 16 * 1024 * 1024 : 8 * 1024 * 1024
      const { uploadBuffer } = await import('@/lib/storage/r2')
      const uploaded = []
      for (const f of files) {
        if (f.size > maxSize) return json({ ok: false, error: `${f.name}: file too large (max ${Math.round(maxSize / 1024 / 1024)} MB).` }, 400)
        const buffer = Buffer.from(await f.arrayBuffer())
        try {
          const res = await uploadBuffer({ buffer, contentType: f.type, filename: f.name, prefix, kind })
          uploaded.push({ key: res.key, url: res.url, name: f.name, size: f.size, contentType: res.contentType })
        } catch (err) {
          if (err?.code === 'UNSAFE_CONTENT') {
            return json({ ok: false, code: 'UNSAFE_CONTENT', error: `${f.name}: ${err.message}` }, 400)
          }
          throw err
        }
      }
      return json({ ok: true, files: uploaded }, 201)
    }

    /* -------------------- Bulk file parse (multipart CSV/XLSX) -------------------- */
    if (path === 'products/bulk/parse') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can add products.' }, 403)
      }
      const form = await request.formData().catch(() => null)
      const file = form?.get('file')
      if (!file || typeof file === 'string') return json({ ok: false, error: 'No file provided.' }, 400)
      if (file.size > 5 * 1024 * 1024) return json({ ok: false, error: 'File exceeds 5 MB.' }, 400)
      try {
        const { parseBulkFile } = await import('@/lib/products/bulk-parser')
        const { rows, errors } = await parseBulkFile(file)
        return json({ ok: true, rows, errors, total: rows.length })
      } catch (e) {
        return json({ ok: false, error: e.message || 'parse_failed' }, 400)
      }
    }

    const body = await request.json().catch(() => ({}))

    /* -------------------- AUTH -------------------- */
    if (path === 'auth/register') {
      const { createUser, normalizeSelfServiceRole } = await import('@/lib/auth/users')
      const { issueSession } = await import('@/lib/auth/session')
      const { email, password, name, role, mobile } = body
      if (!email || !password || !name) return json({ ok: false, error: 'Email, password and name are required.' }, 400)
      if (String(password).length < 8) return json({ ok: false, error: 'Password must be at least 8 characters.' }, 400)
      // SEC-001: coerce to safe self-service role. Client cannot escalate to admin.
      const safeRole = normalizeSelfServiceRole(role)
      const r = await createUser({ email, password, name, role: safeRole, mobile })
      if (!r.ok) return json({ ok: false, code: r.code, error: r.code === 'EMAIL_EXISTS' ? 'An account with this email already exists.' : 'Unable to create account.' }, 400)
      const res = json({ ok: true, user: r.user })
      return issueSession(res, r.user, { remember: true })
    }

    if (path === 'auth/login') {
      const { verifyCredentials, isLockedOut, recordLoginAttempt } = await import('@/lib/auth/users')
      const { issueSession } = await import('@/lib/auth/session')
      const { email, username, password, remember } = body
      const identifier = email || username
      if (!identifier || !password) return json({ ok: false, error: 'Email/username and password are required.' }, 400)
      const key = `id:${String(identifier).toLowerCase()}`
      if (await isLockedOut(key)) return json({ ok: false, code: 'LOCKED', error: 'Too many failed attempts. Try again in 15 minutes.' }, 429)
      const user = await verifyCredentials(identifier, password)
      if (!user) {
        const r = await recordLoginAttempt(key, false)
        return json({ ok: false, error: r.locked ? 'Too many failed attempts. Try again in 15 minutes.' : 'Invalid credentials.' }, r.locked ? 429 : 401)
      }
      await recordLoginAttempt(key, true)
      const res = json({ ok: true, user })
      return issueSession(res, user, { remember: !!remember })
    }

    /* -------------------- Admin auth (username-first) -------------------- */
    if (path === 'admin/auth/login') {
      const { ensureSuperAdmin } = await import('@/lib/auth/seed-admin')
      await ensureSuperAdmin()  // self-heal on first attempt
      const { verifyCredentials, isLockedOut, recordLoginAttempt } = await import('@/lib/auth/users')
      const { issueSession } = await import('@/lib/auth/session')
      const { username, password, remember } = body
      if (!username || !password) return json({ ok: false, error: 'Username and password are required.' }, 400)
      const key = `admin:${String(username).toLowerCase()}`
      if (await isLockedOut(key)) return json({ ok: false, code: 'LOCKED', error: 'Too many failed attempts. Try again in 15 minutes.' }, 429)
      const user = await verifyCredentials(username, password)
      if (!user || user.role !== 'admin') {
        const r = await recordLoginAttempt(key, false)
        return json({ ok: false, error: r.locked ? 'Too many failed attempts. Try again in 15 minutes.' : 'Invalid admin credentials.' }, r.locked ? 429 : 401)
      }
      await recordLoginAttempt(key, true)
      const res = json({ ok: true, user })
      return issueSession(res, user, { remember: !!remember })
    }

    if (path === 'auth/logout') {
      const { clearSession } = await import('@/lib/auth/session')
      return clearSession(json({ ok: true }))
    }

    if (path === 'auth/forgot-password') {
      // Enumeration-safe: ALWAYS respond with a generic 200 message so the
      // presence of an email cannot be discovered by observation. The heavy
      // lifting (create token + send email) still happens server-side when
      // the email maps to a real credentials-based user.
      const { forgotPasswordLimiter } = await import('@/lib/utils/rate-limit')
      const rl = forgotPasswordLimiter.check(request, {
        key: `fp:${String(body?.email || '').toLowerCase().trim() || 'anon'}`,
      })
      if (!rl.ok) return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)
      const { createPasswordResetToken } = await import('@/lib/auth/password-reset-service')
      const ip = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || null
      const userAgent = request.headers.get('user-agent') || ''
      await createPasswordResetToken(body?.email, { ip, userAgent })
      return json({
        ok: true,
        message: 'If an account exists for that email, we\u2019ve sent a reset link. Please check your inbox (and spam folder).',
      })
    }

    if (path === 'auth/reset-password') {
      const { resetPasswordLimiter } = await import('@/lib/utils/rate-limit')
      const rl = resetPasswordLimiter.check(request)
      if (!rl.ok) return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)
      const { consumePasswordResetToken } = await import('@/lib/auth/password-reset-service')
      const r = await consumePasswordResetToken(body?.token, body?.password)
      if (!r.ok) return json({ ok: false, code: r.code, error: r.error }, 400)
      return json({ ok: true, message: 'Password updated. You can now sign in with your new password.' })
    }

    if (path === 'auth/otp-login') {
      // step 1: send OTP for login
      const { requestOtp } = await import('@/lib/otp/otp-service')
      const r = await requestOtp(body.mobile, { requestedBy: 'login' })
      return json(r.ok ? { ok: true, phone: r.phone, message: r.message } : { ok: false, code: r.code, error: r.message }, r.status || (r.ok ? 200 : 400))
    }

    if (path === 'auth/otp-verify') {
      // step 2: verify OTP + issue session (auto-create user if new)
      const { checkOtp } = await import('@/lib/otp/otp-service')
      const { findUserByMobile, createUser, normalizeSelfServiceRole } = await import('@/lib/auth/users')
      const { issueSession } = await import('@/lib/auth/session')
      const r = await checkOtp(body.mobile, body.otp, { requestedBy: 'login' })
      if (!r.ok) return json({ ok: false, code: r.code, error: r.message }, r.status || 400)
      let user = await findUserByMobile(r.phone)
      if (!user) {
        // SEC-001: coerce role through allowlist so /auth/otp-verify cannot mint admins.
        const safeRole = normalizeSelfServiceRole(body.role)
        const c = await createUser({ mobile: r.phone, role: safeRole, provider: 'mobile', name: `User ${r.phone.slice(-4)}` })
        if (!c.ok) return json({ ok: false, error: 'Unable to create account.' }, 400)
        user = c.user
      } else {
        // sanitize
        const { password_hash, _id, ...rest } = user
        user = rest
      }
      const res = json({ ok: true, user })
      return issueSession(res, user, { remember: true })
    }

    /* -------------------- ONBOARDING (existing) -------------------- */
    if (path === 'onboarding') {
      const db = await getDb()
      const id = body.id || randomUUID()
      const now = new Date().toISOString()
      const doc = { ...body, id, updatedAt: now, createdAt: body.createdAt || now }
      await db.collection('onboarding').updateOne({ id }, { $set: doc }, { upsert: true })
      return json({ ok: true, id, saved: true })
    }

    if (path === 'onboarding/verify-gst') {
      // SEC-005: paid RapidAPI-IDfy endpoint. Require session + hard rate
      // limit so anonymous scripts can't drain our GST quota.
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in to verify a GSTIN.' }, 401)
      const { verifyGstLimiter } = await import('@/lib/utils/rate-limit')
      const rl = verifyGstLimiter.check(request, { key: `u:${s.userId}` })
      if (!rl.ok) return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)
      const { verifyGstin } = await import('@/lib/kyc/gst-service.js')
      const result = await verifyGstin(body.gst, { source: 'onboarding_step2', requestedBy: s.userId })
      const status = result.status || (result.ok ? 200 : 400)
      if (result.ok) {
        return json({
          ok: true,
          cached: !!result.cached,
          provider: result.provider,
          verifiedAt: result.verifiedAt,
          gstin: result.data.gstin,
          legalName: result.data.legalName,
          tradeName: result.data.tradeName,
          registrationStatus: result.data.registrationStatus,
          taxpayerType: result.data.taxpayerType,
          constitutionOfBusiness: result.data.constitutionOfBusiness,
          dateOfRegistration: result.data.dateOfRegistration,
          address: result.data.address,
          state: result.data.state,
          city: result.data.city,
          pincode: result.data.pincode,
          natureOfBusiness: result.data.natureOfBusiness,
          // Back-compat aliases so older UI code keeps working:
          businessName: result.data.legalName || result.data.tradeName,
        }, status)
      }
      return json({ ok: false, code: result.code, error: result.message, retryable: result.retryable, retryAfterMs: result.retryAfterMs }, status)
    }

    if (path === 'onboarding/send-otp') {
      const { requestOtp } = await import('@/lib/otp/otp-service')
      const result = await requestOtp(body.mobile, { requestedBy: body.userId || 'anonymous' })
      return json(
        result.ok
          ? { ok: true, sent: true, message: result.message, phone: result.phone }
          : { ok: false, code: result.code, error: result.message },
        result.status || (result.ok ? 200 : 400)
      )
    }

    if (path === 'onboarding/verify-otp') {
      const { checkOtp } = await import('@/lib/otp/otp-service')
      const result = await checkOtp(body.mobile, body.otp, { requestedBy: body.userId || 'anonymous' })
      return json(
        result.ok
          ? { ok: true, verified: true, phone: result.phone, verifiedAt: result.verifiedAt }
          : { ok: false, code: result.code, error: result.message },
        result.status || (result.ok ? 200 : 400)
      )
    }

    /* -------------------- RFQs -------------------- */
    if (path === 'rfqs') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in to submit an RFQ.' }, 401)
      if (s.role !== 'retailer' && s.role !== 'admin') return json({ ok: false, error: 'Only retailers can submit RFQs.' }, 403)
      const { createRfq } = await import('@/lib/rfq/rfq-service')
      const result = await createRfq(body, s)
      if (!result.ok) return json(result, 400)
      return json(result, 201)
    }

    /* -------------------- Bargains -------------------- */
    if (path === 'bargains') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in to submit a bargain.' }, 401)
      if (s.role !== 'retailer' && s.role !== 'admin') return json({ ok: false, error: 'Only retailers can submit bargains.' }, 403)
      const { createBargain } = await import('@/lib/bargain/bargain-service')
      const result = await createBargain(body, s)
      if (!result.ok) return json(result, 400)
      return json(result, 201)
    }

    /* -------------------- Orders -------------------- */
    if (path === 'orders') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in to place an order.' }, 401)
      if (s.role !== 'retailer' && s.role !== 'admin') return json({ ok: false, error: 'Only retailers can place orders.' }, 403)
      const { createOrder } = await import('@/lib/orders/order-service')
      const result = await createOrder(body, s)
      if (!result.ok) return json(result, 400)
      return json(result, 201)
    }

    /* -------------------- Creator Connect: register -------------------- */
    if (path === 'creator/register') {
      // Public endpoint by design — creators may not have an account yet.
      const { createCreatorRegistration } = await import('@/lib/creators/creator-service')
      const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || null
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const session = await getSessionFromCookies().catch(() => null)
      const r = await createCreatorRegistration(body || {}, { session, ip })
      return json(r, r.ok ? 201 : (r.code === 'DUPLICATE' ? 409 : 400))
    }

    /* -------------------- Promo code preview (checkout) -------------------- */
    if (path === 'promo/validate') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in to redeem a promo code.' }, 401)
      const code = String(body?.code || '').trim()
      if (!code) return json({ ok: false, error: 'Enter a promo code.' }, 400)
      // SEC-101: compute subtotal from the AUTHORITATIVE server-side price
      // (looked up by SKU) so a tampered client can't inflate its cart value
      // to satisfy `minOrder` or unlock a bigger `maxDiscount`.
      const items = Array.isArray(body?.items) ? body.items : []
      if (items.length === 0) return json({ ok: false, error: 'Add items to the cart before applying a promo code.' }, 400)
      const { enrichItemsWithManufacturer } = await import('@/lib/orders/seller-orders-service')
      const { items: enriched, unknownSkus } = await enrichItemsWithManufacturer(
        items.map((it) => ({ sku: it.sku, quantity: Math.max(0, Number(it.quantity || 0)) })),
      )
      if (unknownSkus.length > 0) {
        return json({ ok: false, code: 'UNKNOWN_SKU', error: 'One or more items in the cart are no longer available. Please refresh the page.' }, 400)
      }
      const subtotal = enriched.reduce((sum, it) => sum + Math.max(0, Number(it.retailerPrice || 0)) * Math.max(0, Number(it.quantity || 0)), 0)
      if (subtotal <= 0) return json({ ok: false, error: 'Add items to the cart before applying a promo code.' }, 400)
      const { previewPromoCode } = await import('@/lib/marketing/promo-service')
      const r = await previewPromoCode(code, subtotal)
      return json(r, r.ok ? 200 : (r.code === 'NOT_FOUND' ? 404 : 400))
    }

    /* -------------------- Profile & Password (Settings) -------------------- */
    if (path === 'auth/profile') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const { MongoClient } = await import('mongodb')
      const client = new MongoClient(process.env.MONGO_URL); await client.connect()
      try {
        const db = client.db(process.env.DB_NAME || 'procur')
        const update = {}
        if (typeof body.name === 'string' && body.name.trim()) update.name = body.name.trim().slice(0, 80)
        if (typeof body.businessName === 'string') update.businessName = body.businessName.trim().slice(0, 120)
        if (typeof body.mobile === 'string') update.mobile = body.mobile.replace(/\D/g, '').slice(-10)
        if (Object.keys(update).length === 0) return json({ ok: false, error: 'Nothing to update.' }, 400)
        update.updatedAt = new Date().toISOString()
        await db.collection('users').updateOne({ id: s.userId }, { $set: update })
        const doc = await db.collection('users').findOne({ id: s.userId })
        const { password_hash, _id, ...rest } = doc || {}
        return json({ ok: true, user: rest })
      } finally { await client.close() }
    }

    if (path === 'auth/change-password') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const current = String(body.currentPassword || '')
      const next    = String(body.newPassword || '')
      if (next.length < 8) return json({ ok: false, error: 'New password must be at least 8 characters.' }, 400)
      const { findUserById } = await import('@/lib/auth/users')
      const { hashPassword, verifyPassword } = await import('@/lib/auth/password')
      const user = await findUserById(s.userId)
      if (!user) return json({ ok: false, error: 'User not found.' }, 404)
      if (!(await verifyPassword(current, user.password_hash))) {
        return json({ ok: false, error: 'Current password is incorrect.' }, 400)
      }
      const { MongoClient } = await import('mongodb')
      const client = new MongoClient(process.env.MONGO_URL); await client.connect()
      try {
        const db = client.db(process.env.DB_NAME || 'procur')
        await db.collection('users').updateOne(
          { id: s.userId },
          { $set: { password_hash: await hashPassword(next), updatedAt: new Date().toISOString() } }
        )
        return json({ ok: true })
      } finally { await client.close() }
    }

    /* -------------------- Products (create) -------------------- */
    if (path === 'products') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can add products.' }, 403)
      }
      const { createProduct } = await import('@/lib/products/product-service')
      const result = await createProduct(body, s)
      if (!result.ok) return json(result, 400)
      return json(result, 201)
    }

    /* -------------------- Bulk product commit -------------------- */
    if (path === 'products/bulk') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can add products.' }, 403)
      }
      const rows = Array.isArray(body?.rows) ? body.rows : []
      if (rows.length === 0) return json({ ok: false, error: 'No rows to import.' }, 400)
      if (rows.length > 500) return json({ ok: false, error: 'Max 500 rows per upload.' }, 400)
      const { createProduct } = await import('@/lib/products/product-service')
      let created = 0; const failed = []
      for (let i = 0; i < rows.length; i++) {
        const r = await createProduct(rows[i], s)
        if (r.ok) created++
        else failed.push({ row: i + 1, name: rows[i]?.name || '(unknown)', error: r.error })
      }
      return json({ ok: true, created, failed, total: rows.length }, 201)
    }

    /* -------------------- Seller Orders: status update -------------------- */
    // POST /api/seller/orders/{id}/status   Body: { status, reason? }
    if (path.startsWith('seller/orders/') && path.endsWith('/status')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can update seller orders.' }, 403)
      }
      const id = path.slice('seller/orders/'.length, -('/status'.length))
      const { updateSellerOrderStatus } = await import('@/lib/orders/seller-orders-service')
      const result = await updateSellerOrderStatus({
        id, manufacturerId: s.userId,
        status: String(body?.status || '').trim(),
        reason: body?.reason,
      })
      if (!result.ok) {
        const status = result.code === 'NOT_FOUND' ? 404 : 400
        return json(result, status)
      }
      return json(result)
    }

    /* -------------------- Account: save bank details -------------------- */
    if (path === 'account/bank-details') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      const { saveBankDetails, maskBank } = await import('@/lib/account/bank-service')
      const r = await saveBankDetails(s.userId, body || {})
      if (!r.ok) return json(r, 400)
      return json({ ok: true, bankDetails: maskBank(r.bankDetails) })
    }

    /* -------------------- Admin: run weekly payout cycle -------------------- */
    if (path === 'admin/payouts/run-cycle') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)
      const { runWeeklyPayoutCycle } = await import('@/lib/payouts/payout-service')
      const r = await runWeeklyPayoutCycle(body || {})
      return json(r)
    }

    /* -------------------- Admin: mark payout as paid -------------------- */
    if (path.startsWith('admin/payouts/') && path.endsWith('/paid')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)
      const id = path.slice('admin/payouts/'.length, -('/paid'.length))
      const { markPayoutPaid } = await import('@/lib/payouts/payout-service')
      const r = await markPayoutPaid({ id, transactionRef: body?.transactionRef, paidBy: s.userId })
      return json(r, r.ok ? 200 : 400)
    }

    /* -------------------- User notifications: mark read -------------------- */
    if (path === 'notifications/read-all') {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      const { markAllNotificationsRead } = await import('@/lib/marketing/notification-service')
      return json(await markAllNotificationsRead(s.userId, s.role))
    }
    if (path.startsWith('notifications/') && path.endsWith('/read')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      const id = path.slice('notifications/'.length, -('/read'.length))
      const { markNotificationRead } = await import('@/lib/marketing/notification-service')
      const r = await markNotificationRead(id, s.userId)
      return json(r, r.ok ? 200 : 404)
    }

    /* -------------------- Admin mutations -------------------- */
    if (path.startsWith('admin/')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)

      if (path.startsWith('admin/users/') && path.endsWith('/status')) {
        const id = path.slice('admin/users/'.length, -('/status'.length))
        const { setUserStatus } = await import('@/lib/admin/admin-service')
        const r = await setUserStatus(id, String(body?.status || ''))
        return json(r, r.ok ? 200 : 400)
      }
      if (path.startsWith('admin/users/') && path.endsWith('/reset-password')) {
        const id = path.slice('admin/users/'.length, -('/reset-password'.length))
        const { adminResetPassword } = await import('@/lib/admin/admin-service')
        const r = await adminResetPassword(id, String(body?.password || ''))
        return json(r, r.ok ? 200 : 400)
      }
      if (path === 'admin/users') {
        const { adminCreateUser } = await import('@/lib/admin/admin-service')
        const r = await adminCreateUser(body || {})
        return json(r, r.ok ? 201 : 400)
      }
      if (path === 'admin/products/bulk') {
        const { adminBulkProductAction } = await import('@/lib/admin/admin-service')
        const r = await adminBulkProductAction({ ids: body?.ids, action: body?.action })
        return json(r, r.ok ? 200 : 400)
      }
      if (path.startsWith('admin/products/') && path.endsWith('/publish')) {
        const id = path.slice('admin/products/'.length, -('/publish'.length))
        const { setProductStatus } = await import('@/lib/admin/admin-service')
        const r = await setProductStatus(id, !!body?.published)
        return json(r, r.ok ? 200 : 400)
      }
      if (path.startsWith('admin/products/') && path.split('/').length === 3) {
        const id = path.slice('admin/products/'.length)
        const { adminUpdateProduct } = await import('@/lib/admin/admin-service')
        const r = await adminUpdateProduct(id, body || {})
        return json(r, r.ok ? 200 : 400)
      }
      if (path === 'admin/marketing/promos') {
        const { createPromoCode } = await import('@/lib/marketing/promo-service')
        const r = await createPromoCode(body || {}, s.userId)
        return json(r, r.ok ? 201 : 400)
      }
      if (path === 'admin/marketing/notifications') {
        const { sendNotification } = await import('@/lib/marketing/notification-service')
        const r = await sendNotification({ ...(body || {}), sentBy: s.userId })
        return json(r, r.ok ? 201 : 400)
      }
      if (path.startsWith('admin/marketing/promos/') && path.endsWith('/toggle')) {
        const id = path.slice('admin/marketing/promos/'.length, -('/toggle'.length))
        const { togglePromoCode } = await import('@/lib/marketing/promo-service')
        const r = await togglePromoCode(id)
        return json(r, r.ok ? 200 : 404)
      }
      if (path === 'admin/settings') {
        const { updatePlatformSettings } = await import('@/lib/platform/settings-service')
        const r = await updatePlatformSettings(body || {})
        return json(r, r.ok ? 200 : 400)
      }
      if (path.startsWith('admin/seller-orders/') && path.endsWith('/assign-logistics')) {
        const id = path.slice('admin/seller-orders/'.length, -('/assign-logistics'.length))
        const { assignLogistics } = await import('@/lib/logistics/logistics-service')
        const r = await assignLogistics({
          subOrderId: id,
          courierName: body?.courierName,
          adminId: s.userId,
          notes: body?.notes,
        })
        return json(r, r.ok ? 200 : (r.code === 'NOT_FOUND' ? 404 : 400))
      }
      if (path.startsWith('admin/creators/') && path.endsWith('/status')) {
        const id = path.slice('admin/creators/'.length, -('/status'.length))
        const { updateCreatorStatusAdmin } = await import('@/lib/creators/creator-service')
        const r = await updateCreatorStatusAdmin({
          id,
          status: body?.status,
          note: body?.note,
          adminId: s.userId,
        })
        return json(r, r.ok ? 200 : 400)
      }
      return json({ ok: false, error: 'Not found.' }, 404)
    }

    return json({ ok: true, received: body })
  } catch (e) {
    return json({ ok: false, error: e.message }, 500)
  }
}


// PUT is treated identically to POST — same body-based handlers accept PUT so
// that idempotent updates (e.g. bank details save) can use the more semantically
// correct verb from the client.
export const PUT = POST
export const PATCH = POST

/* -------------------- DELETE -------------------- */
export async function DELETE(request, { params }) {
  const p = await params
  const path = (p?.path || []).join('/')
  try {
    if (path.startsWith('admin/')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s || s.role !== 'admin') return json({ ok: false, error: 'Admin only.' }, 403)

      if (path.startsWith('admin/marketing/promos/')) {
        const id = path.slice('admin/marketing/promos/'.length)
        const { deletePromoCode } = await import('@/lib/marketing/promo-service')
        return json(await deletePromoCode(id))
      }
      if (path.startsWith('admin/marketing/notifications/')) {
        const id = path.slice('admin/marketing/notifications/'.length)
        const { deleteNotification } = await import('@/lib/marketing/notification-service')
        const r = await deleteNotification(id)
        return json(r, r.ok ? 200 : 404)
      }
      if (path.startsWith('admin/users/')) {
        const id = path.slice('admin/users/'.length)
        const { adminDeleteUser } = await import('@/lib/admin/admin-service')
        const r = await adminDeleteUser(id, s.userId)
        return json(r, r.ok ? 200 : 400)
      }
      if (path.startsWith('admin/products/')) {
        const id = path.slice('admin/products/'.length)
        const { adminDeleteProduct } = await import('@/lib/admin/admin-service')
        const r = await adminDeleteProduct(id)
        return json(r, r.ok ? 200 : 400)
      }
    }
    return json({ ok: false, error: 'Not found.' }, 404)
  } catch (e) {
    return json({ ok: false, error: e.message }, 500)
  }
}
