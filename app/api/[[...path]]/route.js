import { NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { getDb as _sharedGetDb } from '@/lib/db/mongo'

async function getDb() { return _sharedGetDb() }

function json(data, status = 200, headers = undefined) {
  return NextResponse.json(data, headers ? { status, headers } : { status })
}

export async function GET(request, { params }) {
  const p = await params
  const path = (p?.path || []).join('/')
  try {
    // NOTE: auth/me, auth/reset-password/verify moved to segmented routes at
    // /app/app/api/auth/me/route.js and /app/app/api/auth/reset-password/verify/route.js.
    if (path === '' || path === undefined) {
      return json({ ok: true, service: 'procur-b2b', status: 'live' })
    }
    if (path.startsWith('onboarding/')) {
      // SECURITY: onboarding docs carry business PII (GST, PAN, address,
      // mobile). Reads are gated to:
      //   • the owner (session.userId === doc.userId)
      //   • admin session
      // Anonymous access is denied even if the caller has the UUID.
      const id = path.split('/')[1]
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Not authenticated.' }, 401)
      const db = await getDb()
      const doc = await db.collection('onboarding').findOne({ id })
      if (!doc) return json({ ok: false, error: 'Onboarding record not found.' }, 404)
      const isOwner = doc.userId && doc.userId === s.userId
      if (s.role !== 'admin' && !isOwner) {
        return json({ ok: false, error: 'Forbidden.' }, 403)
      }
      const { _id, ...safe } = doc
      return json({ ok: true, doc: safe })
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
      // SECURITY: catalog is gated. Anonymous callers CANNOT list products —
      // this is the API-side companion to the /store/{slug} price gate.
      // Manufacturers: see only their own catalogue.
      // Retailers/admin: see the full catalogue, but with `basePrice`,
      //   `payoutPrice`, `commission`, `markupPct`, and `commissionPct` all
      //   stripped so platform economics stay internal.
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) {
        return json({ ok: false, error: 'Not authenticated. Please sign in to browse the catalog.' }, 401)
      }
      if (s.role === 'manufacturer') {
        const { listProductsByManufacturer } = await import('@/lib/products/product-service')
        const own = await listProductsByManufacturer(s.userId)
        // Manufacturer sees full pricing on their OWN products (they set them).
        return json({ ok: true, products: own, scope: 'own' })
      }
      // Retailer / admin path.
      const { listAllProducts } = await import('@/lib/products/product-service')
      const products = await listAllProducts()
      const forRetailer = products.map((p) => {
        // eslint-disable-next-line no-unused-vars
        const { basePrice, payoutPrice, commission, markupPct, commissionPct, ...rest } = p
        return { ...rest, mrp: p.retailerPrice }
      })
      return json({ ok: true, products: forRetailer, scope: 'catalog' })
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
      const { checkAdminPathAccess } = await import('@/lib/auth/authz')
      const guard = checkAdminPathAccess(s, path, 'GET')
      if (!guard.ok) return json({ ok: false, error: guard.error }, s ? 403 : 401)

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
      // ---- Retailer-submitted requirements (leads) ----
      if (path === 'admin/requirements') {
        const url = new URL(request.url)
        const { listRequirements } = await import('@/lib/requirements/requirements-service')
        return json({
          ok: true,
          requirements: await listRequirements({
            q: url.searchParams.get('q') || '',
            status: url.searchParams.get('status') || 'all',
          }),
        })
      }
      // Export the whole product catalogue (or a filtered/selected subset) as
      // a downloadable spreadsheet. Anyone in the Super Admin panel can open
      // this URL — auth is enforced by `checkAdminPathAccess` above.
      //
      // Query params:
      //   • format    csv (default, Excel & Google Sheets friendly) or xlsx
      //   • q         optional search filter (same as the products list)
      //   • category  optional category filter
      //   • ids       optional comma-separated product IDs (overrides q + category)
      // ---- Scheduled product export (admin console reads) ----------------
      if (path === 'admin/products/scheduled-export') {
        const { getScheduledExportSettings } = await import('@/lib/admin/scheduled-export-service')
        const settings = await getScheduledExportSettings()
        // Also return the cron trigger URL + a HIDDEN secret hint so the
        // Super Admin can plug it into cron-job.org without ssh-ing into the
        // server. We never send back the raw secret — only whether it's set.
        const origin =
          request.headers.get('origin')
          || (request.headers.get('host') ? `https://${request.headers.get('host')}` : '')
          || (process.env.NEXT_PUBLIC_BASE_URL || '')
        return json({
          ok: true,
          settings,
          cron: {
            url:            origin ? `${origin}/api/cron/products-export` : '/api/cron/products-export',
            secretConfigured: !!process.env.CRON_SECRET,
            // Only reveal a short prefix so the admin can visually verify the
            // secret matches what they've pasted into cron-job.org, without
            // exposing the full token in the browser's DevTools/logs.
            secretPreview:  process.env.CRON_SECRET
              ? `${process.env.CRON_SECRET.slice(0, 6)}\u2026${process.env.CRON_SECRET.slice(-4)}`
              : null,
            recommendedSchedule: '0 20 * * * (daily 8:00 PM IST)',
          },
        })
      }
      if (path === 'admin/products/export') {
        const url = new URL(request.url)
        const format = String(url.searchParams.get('format') || 'csv').toLowerCase()
        const ids    = (url.searchParams.get('ids') || '').split(',').map((x) => x.trim()).filter(Boolean)
        const q      = url.searchParams.get('q') || ''
        const category = url.searchParams.get('category') || ''

        const origin =
          request.headers.get('origin')
          || (request.headers.get('host') ? `https://${request.headers.get('host')}` : '')
          || (process.env.NEXT_PUBLIC_BASE_URL || '')
        const { buildProductExportRows, rowsToCsv, rowsToXlsxBuffer } = await import('@/lib/admin/product-export')
        const rows = await buildProductExportRows({ q, category, ids, origin })
        const stamp = new Date().toISOString().slice(0, 10)
        const filename = `procur-products-${stamp}.${format === 'xlsx' ? 'xlsx' : 'csv'}`

        const { logAdmin } = await import('@/lib/audit/audit-service')
        logAdmin({ actor: s, action: 'admin.product.export', entity: 'product',
          summary: `Exported ${rows.length} product row(s) as ${format.toUpperCase()}.`,
          meta: { format, filters: { q, category, ids: ids.slice(0, 20) }, count: rows.length }, req: request })

        if (format === 'xlsx') {
          const buf = await rowsToXlsxBuffer(rows)
          return new Response(buf, {
            status: 200,
            headers: {
              'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'Content-Disposition': `attachment; filename="${filename}"`,
              'Cache-Control': 'no-store',
            },
          })
        }
        return new Response(rowsToCsv(rows), {
          status: 200,
          headers: {
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': `attachment; filename="${filename}"`,
            'Cache-Control': 'no-store',
          },
        })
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
      // NOTE: admin/creators GET routes moved to segmented handlers at
      // /app/app/api/admin/creators/route.js and /app/app/api/admin/creators/[id]/route.js.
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
      // Optional: kind=document lets creators upload PDF media kits.
      // kind=logistics lets admins upload shipping labels (PDF/JPG/PNG/WEBP).
      // Anything else -> image.
      const kindRaw = String(form.get('kind') || 'image').toLowerCase()
      const kind = kindRaw === 'document' ? 'document'
                 : kindRaw === 'logistics' ? 'logistics'
                 : 'image'
      // Only admins (including sub-admins) can upload logistics docs
      // (shipping labels are sensitive).
      if (kind === 'logistics' && s.role !== 'admin' && s.role !== 'sub_admin') {
        return json({ ok: false, error: 'Only admins can upload logistics documents.' }, 403)
      }
      const defaultPrefix =
        kind === 'document'  ? 'creators/docs' :
        kind === 'logistics' ? 'logistics/labels' :
                               'products'
      const prefix = String(form.get('prefix') || defaultPrefix)
      // PDFs / labels can legitimately be larger than product images.
      const maxSize = (kind === 'document' || kind === 'logistics') ? 16 * 1024 * 1024 : 8 * 1024 * 1024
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

    /* -------------------- Public: submit a retailer requirement -------------------- */
    // POST /api/submit-requirement
    // Accepts multipart/form-data with fields:
    //   retailerName, uploadedByName, phone, email (optional), gstin (optional),
    //   productWanted, targetMrp (number), images (0..5 files, ≤ 8MB each)
    // No auth required — this is a public lead-capture form.
    if (path === 'submit-requirement') {
      const form = await request.formData().catch(() => null)
      if (!form) return json({ ok: false, error: 'Invalid form submission.' }, 400)

      // Best-effort spam guard — a hidden honeypot field browsers won't fill.
      if (String(form.get('website') || '').trim() !== '') {
        return json({ ok: true, requirement: null, skipped: true })
      }

      const input = {
        retailerName:   form.get('retailerName'),
        uploadedByName: form.get('uploadedByName'),
        phone:          form.get('phone'),
        email:          form.get('email'),
        gstin:          form.get('gstin'),
        productWanted:  form.get('productWanted'),
        targetMrp:      form.get('targetMrp'),
      }

      // Optional images — reuse the same R2 upload path products use so
      // storage layout stays consistent.
      const files = form.getAll('images').filter((f) => f && typeof f === 'object' && 'arrayBuffer' in f)
      const imageUrls = []
      if (files.length > 0) {
        if (files.length > 5) return json({ ok: false, error: 'Max 5 images per submission.' }, 400)
        const { uploadBuffer } = await import('@/lib/storage/r2')
        const MAX = 8 * 1024 * 1024
        for (const f of files) {
          if (!f?.name) continue
          if (f.size > MAX) return json({ ok: false, error: `${f.name}: file too large (max 8 MB).` }, 400)
          try {
            const buf = Buffer.from(await f.arrayBuffer())
            const res = await uploadBuffer({ buffer: buf, contentType: f.type, filename: f.name, prefix: 'requirements', kind: 'image' })
            imageUrls.push(res.url)
          } catch (err) {
            if (err?.code === 'UNSAFE_CONTENT') {
              return json({ ok: false, error: `${f.name}: ${err.message}` }, 400)
            }
            return json({ ok: false, error: `Image upload failed: ${err?.message || 'unknown error'}` }, 500)
          }
        }
      }

      const origin =
        request.headers.get('origin')
        || (request.headers.get('host') ? `https://${request.headers.get('host')}` : '')
        || (process.env.NEXT_PUBLIC_BASE_URL || '')
      const ip =
        request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
        || request.headers.get('x-real-ip')
        || null
      const userAgent = request.headers.get('user-agent') || null

      const { createRequirement } = await import('@/lib/requirements/requirements-service')
      const r = await createRequirement(input, { imageUrls, origin, ip, userAgent })
      return json(r, r.ok ? 201 : 400)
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
    // NOTE: auth/login, auth/register, auth/logout, auth/forgot-password,
    // auth/reset-password, admin/auth/login moved to segmented route handlers
    // under /app/app/api/auth/*/route.js and /app/app/api/admin/auth/*/route.js.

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
      // Attach the session's userId (if any) to the doc so future reads can
      // enforce ownership. /get-started is a signup page so we allow anonymous
      // writes, but authenticated writes are tagged with the owner so
      // GET /api/onboarding/{id} can gate access.
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      const id = body.id || randomUUID()
      const now = new Date().toISOString()
      // Prevent a client from spoofing userId on an anonymous save — always
      // strip whatever body.userId came in and only trust the session.
      const { userId: _ignored, ...safeBody } = body
      const doc = {
        ...safeBody,
        id,
        userId: s?.userId || null,
        updatedAt: now,
        createdAt: body.createdAt || now,
      }
      await db.collection('onboarding').updateOne({ id }, { $set: doc }, { upsert: true })
      return json({ ok: true, id, saved: true })
    }

    if (path === 'onboarding/verify-gst') {
      // SEC-005: paid RapidAPI-IDfy endpoint. Because /get-started is a
      // public signup page (users are NOT logged in yet), we no longer
      // require a session — instead we split the rate limit:
      //   • signed-in users → 10 per hour, keyed by userId
      //   • anonymous users → 5  per hour, keyed by IP
      // Both buckets are enforced independently so a logged-in abuser
      // can't dodge the IP cap by re-authenticating.
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      const { verifyGstLimiter, verifyGstAnonLimiter } = await import('@/lib/utils/rate-limit')
      const rl = s
        ? verifyGstLimiter.check(request, { key: `u:${s.userId}` })
        : verifyGstAnonLimiter.check(request)
      if (!rl.ok) return json({ ok: false, error: rl.message, code: 'RATE_LIMITED' }, 429, rl.headers)
      const { verifyGstin } = await import('@/lib/kyc/gst-service.js')
      const result = await verifyGstin(body.gst, {
        source: s ? 'onboarding_step2' : 'signup_anonymous',
        requestedBy: s?.userId || null,
      })
      const status = result.status || (result.ok ? 200 : 400)
      if (result.ok) {
        // Duplicate-account guard: one GST -> one Procur account. Reject
        // immediately (409) so the user is told to sign in with the
        // original owner's credentials rather than making a second account.
        // We skip this check when a session already owns the GSTIN (edit-in-place).
        const { findUserByGstin } = await import('@/lib/auth/users')
        const dup = await findUserByGstin(result.data.gstin)
        if (dup && (!s || dup.id !== s.userId)) {
          return json({
            ok: false,
            code: 'GSTIN_EXISTS',
            error: 'Duplicate account found — a Procur account already exists for this GSTIN. Please sign in with the original owner\'s email or mobile.',
          }, 409)
        }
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
      if (!result.ok) {
        return json({ ok: false, code: result.code, error: result.message }, result.status || 400)
      }
      // Duplicate-account guard: one mobile -> one Procur account. If this
      // number already belongs to another user, reject 409 so the client
      // can send the user to /login instead of finishing signup.
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      const { findUserByMobile } = await import('@/lib/auth/users')
      const dup = await findUserByMobile(result.phone)
      if (dup && (!s || dup.id !== s.userId)) {
        return json({
          ok: false,
          code: 'MOBILE_EXISTS',
          verified: true, // OTP itself was valid; caller can decide UX.
          phone: result.phone,
          error: 'Duplicate account found — this mobile number is already linked to a Procur account. Please sign in with OTP instead.',
        }, 409)
      }
      return json({ ok: true, verified: true, phone: result.phone, verifiedAt: result.verifiedAt }, result.status || 200)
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
      const db = await getDb()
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
      const db = await getDb()
      await db.collection('users').updateOne(
        { id: s.userId },
        { $set: { password_hash: await hashPassword(next), updatedAt: new Date().toISOString() } }
      )
      return json({ ok: true })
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

    /* -------------------- Seller Products: toggle stock -------------------- */
    // POST /api/seller/products/{id}/stock   Body: { readyStock: bool }
    if (path.startsWith('seller/products/') && path.endsWith('/stock')) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can update stock.' }, 403)
      }
      const id = path.slice('seller/products/'.length, -('/stock'.length))
      const { updateProductStock } = await import('@/lib/products/product-service')
      const readyStock = Boolean(body?.readyStock)
      const result = await updateProductStock(id, s.userId, readyStock)
      if (!result.ok) return json(result, result.code === 'NOT_FOUND' ? 404 : 400)
      return json(result)
    }

    /* -------------------- Seller Products: edit fields -------------------- */
    // POST /api/seller/products/{id}   Body: { name?, description?, mrp?, moq?, stockQuantity? }
    if (path.startsWith('seller/products/') && path.split('/').length === 3) {
      const { getSessionFromCookies } = await import('@/lib/auth/session')
      const s = await getSessionFromCookies()
      if (!s) return json({ ok: false, error: 'Please log in.' }, 401)
      if (s.role !== 'manufacturer' && s.role !== 'admin') {
        return json({ ok: false, error: 'Only manufacturers can edit products.' }, 403)
      }
      const id = path.split('/')[2]
      const { updateProduct } = await import('@/lib/products/product-service')
      const result = await updateProduct(id, s.userId, body || {})
      if (!result.ok) return json(result, result.code === 'NOT_FOUND' ? 404 : 400)
      return json(result)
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
        role: s.role,
      })
      if (!result.ok) {
        const status = result.code === 'NOT_FOUND' ? 404
                     : result.code === 'FORBIDDEN_STATUS' ? 403
                     : 400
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
      if (r?.ok) {
        const { logAdmin } = await import('@/lib/audit/audit-service')
        logAdmin({ actor: s, action: 'admin.payout.run_cycle', entity: 'payout',
          summary: `Ran weekly payout cycle — ${r.created || 0} payout(s) created.`,
          meta: { params: body || {}, result: { created: r.created, total: r.total } }, req: request })
      }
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
      if (r?.ok) {
        const { logAdmin } = await import('@/lib/audit/audit-service')
        logAdmin({ actor: s, action: 'admin.payout.mark_paid', entity: 'payout', entityId: id,
          summary: `Marked payout ${id.slice(0, 8)} as paid${body?.transactionRef ? ` (txn ${body.transactionRef})` : ''}.`,
          meta: { transactionRef: body?.transactionRef || null }, req: request })
      }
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
      const { checkAdminPathAccess } = await import('@/lib/auth/authz')
      const guard = checkAdminPathAccess(s, path, 'POST')
      if (!guard.ok) return json({ ok: false, error: guard.error }, s ? 403 : 401)
      const { logAdmin } = await import('@/lib/audit/audit-service')

      if (path.startsWith('admin/users/') && path.endsWith('/status')) {
        const id = path.slice('admin/users/'.length, -('/status'.length))
        const { setUserStatus } = await import('@/lib/admin/admin-service')
        const r = await setUserStatus(id, String(body?.status || ''))
        if (r?.ok) logAdmin({ actor: s, action: 'admin.user.status_change', entity: 'user', entityId: id,
          summary: `Changed user ${id.slice(0, 8)} status → ${body?.status}.`,
          after: { status: body?.status }, req: request })
        return json(r, r.ok ? 200 : 400)
      }
      if (path.startsWith('admin/users/') && path.endsWith('/reset-password')) {
        const id = path.slice('admin/users/'.length, -('/reset-password'.length))
        const { adminResetPassword } = await import('@/lib/admin/admin-service')
        const r = await adminResetPassword(id, String(body?.password || ''))
        if (r?.ok) logAdmin({ actor: s, action: 'admin.user.reset_password', entity: 'user', entityId: id,
          summary: `Reset password for user ${id.slice(0, 8)}.`, req: request })
        return json(r, r.ok ? 200 : 400)
      }
      if (path === 'admin/users') {
        const { adminCreateUser } = await import('@/lib/admin/admin-service')
        const r = await adminCreateUser(body || {})
        if (r?.ok) logAdmin({ actor: s, action: 'admin.user.create', entity: 'user', entityId: r.user?.id,
          summary: `Created ${body?.role || 'user'} — ${body?.name || body?.email || r.user?.id}.`,
          after: { name: body?.name, email: body?.email, role: body?.role }, req: request })
        return json(r, r.ok ? 201 : 400)
      }
      if (path === 'admin/products/bulk') {
        const { adminBulkProductAction } = await import('@/lib/admin/admin-service')
        const r = await adminBulkProductAction({ ids: body?.ids, action: body?.action })
        if (r?.ok) logAdmin({ actor: s, action: 'admin.product.bulk', entity: 'product',
          summary: `Bulk ${body?.action} on ${(body?.ids || []).length} product(s).`,
          meta: { ids: (body?.ids || []).slice(0, 50), action: body?.action }, req: request })
        return json(r, r.ok ? 200 : 400)
      }
      // Update the status/notes of a requirement (new -> in_review -> quoted/closed/spam).
      if (path.startsWith('admin/requirements/') && path.endsWith('/status')) {
        const id = path.slice('admin/requirements/'.length, -('/status'.length))
        const { setRequirementStatus } = await import('@/lib/requirements/requirements-service')
        const r = await setRequirementStatus(id, String(body?.status || ''), String(body?.adminNote || ''))
        if (r?.ok) logAdmin({ actor: s, action: 'admin.requirement.status_change', entity: 'requirement', entityId: id,
          summary: `Requirement ${id.slice(0, 8)} → ${body?.status}.`,
          after: { status: body?.status, adminNote: body?.adminNote || null }, req: request })
        return json(r, r.ok ? 200 : 400)
      }
      // Update scheduled-export settings (recipients, format, on/off, label).
      if (path === 'admin/products/scheduled-export') {
        const { updateScheduledExportSettings } = await import('@/lib/admin/scheduled-export-service')
        const r = await updateScheduledExportSettings(body || {})
        if (r?.ok) logAdmin({ actor: s, action: 'admin.product.scheduled_export.update', entity: 'settings',
          summary: `Updated scheduled export config.`,
          after: {
            enabled: r.settings?.enabled, format: r.settings?.format,
            recipients: r.settings?.recipients, scheduleLabel: r.settings?.scheduleLabel,
          }, req: request })
        return json(r, r.ok ? 200 : 400)
      }
      // Manual "Send test now" trigger — runs the exact same flow the cron
      // endpoint uses but is admin-authenticated.
      if (path === 'admin/products/scheduled-export/send-now') {
        const { sendScheduledProductExport } = await import('@/lib/admin/scheduled-export-service')
        const origin =
          request.headers.get('origin')
          || (request.headers.get('host') ? `https://${request.headers.get('host')}` : '')
          || (process.env.NEXT_PUBLIC_BASE_URL || '')
        const overrideTo = Array.isArray(body?.recipients) && body.recipients.length > 0
          ? body.recipients : undefined
        const r = await sendScheduledProductExport({ origin, reason: 'manual', overrideTo })
        logAdmin({ actor: s, action: 'admin.product.scheduled_export.send_now', entity: 'export',
          summary: r.ok
            ? `Sent product catalogue email (${r.count} rows) to ${(overrideTo || r.recipients || []).join(', ')}.`
            : `Manual scheduled-export send failed: ${r.error || 'unknown'}.`,
          meta: { count: r.count, messageId: r.messageId, overrideTo: overrideTo || null }, req: request })
        return json(r, r.ok ? 200 : 500)
      }
      // One-shot backfill that normalises the visibility fields on existing
      // products so /categories/* and Super Admin panel agree. Safe to run
      // repeatedly — it only touches rows that are still on the legacy shape
      // (missing `published`, or `status` different from `published`).
      if (path === 'admin/products/backfill-visibility') {
        const { getDb } = await import('@/lib/db/mongo')
        const { slugForRawCategory, CATEGORIES } = await import('@/lib/data/categories')
        const db = await getDb()
        const now = new Date()
        // 1. Any row where `published` is missing but `status: 'published'`
        //    → set `published: true`.
        const r1 = await db.collection('products').updateMany(
          { published: { $exists: false }, status: 'published' },
          { $set: { published: true, updatedAt: now } }
        )
        // 2. Any row still missing `status` → derive from `published`.
        const r2a = await db.collection('products').updateMany(
          { status: { $exists: false }, published: { $ne: false } },
          { $set: { status: 'published', updatedAt: now } }
        )
        const r2b = await db.collection('products').updateMany(
          { status: { $exists: false }, published: false },
          { $set: { status: 'archived', updatedAt: now } }
        )
        // 3. Rows explicitly marked `published: false` but still status
        //    'published' → archive so the category filter hides them.
        const r3 = await db.collection('products').updateMany(
          { published: false, status: 'published' },
          { $set: { status: 'archived', updatedAt: now } }
        )
        // 4. Rows where outOfStock: true but readyStock unset → mark
        //    readyStock: false so retailer filters match.
        const r4 = await db.collection('products').updateMany(
          { outOfStock: true, readyStock: { $exists: false } },
          { $set: { readyStock: false, updatedAt: now } }
        )
        // 5. Normalise `categorySlug` on rows whose raw `category` maps to a
        //    canonical category (via alias or exact name) but whose stored
        //    categorySlug doesn't match. This fixes products uploaded with
        //    "Casual", "Sneakers", "Formal", etc. so they show up on
        //    /categories/casual-shoes, /categories/formal-shoes, ...
        const canonicalSlugs = new Set(CATEGORIES.map((c) => c.slug))
        const candidates = await db.collection('products').find(
          {
            $or: [
              { categorySlug: { $exists: false } },
              { categorySlug: { $nin: [...canonicalSlugs] } },
            ],
          },
          { projection: { _id: 0, id: 1, category: 1, categorySlug: 1 } }
        ).limit(20000).toArray()
        let categoryFixed = 0
        const perSlug = {}
        for (const p of candidates) {
          const canonical = slugForRawCategory(p.category)
          if (!canonical || canonical === p.categorySlug) continue
          await db.collection('products').updateOne(
            { id: p.id },
            { $set: { categorySlug: canonical, updatedAt: now } }
          )
          categoryFixed += 1
          perSlug[canonical] = (perSlug[canonical] || 0) + 1
        }
        logAdmin({ actor: s, action: 'admin.product.backfill_visibility', entity: 'product',
          summary: `Backfilled visibility & category fields on products.`,
          meta: { publishSet: r1.modifiedCount, statusFromPublished: r2a.modifiedCount + r2b.modifiedCount, archivedFromUnpublished: r3.modifiedCount, readyStockSynced: r4.modifiedCount, categorySlugFixed: categoryFixed, perSlug }, req: request })
        return json({
          ok: true,
          summary: {
            addedPublishedFlag:       r1.modifiedCount,
            derivedStatusPublished:   r2a.modifiedCount,
            derivedStatusArchived:    r2b.modifiedCount,
            archivedFromUnpublished:  r3.modifiedCount,
            readyStockSynced:         r4.modifiedCount,
            categorySlugFixed:        categoryFixed,
            perSlug,
          },
        })
      }
      if (path.startsWith('admin/products/') && path.endsWith('/publish')) {
        const id = path.slice('admin/products/'.length, -('/publish'.length))
        const { setProductStatus } = await import('@/lib/admin/admin-service')
        const r = await setProductStatus(id, !!body?.published)
        if (r?.ok) logAdmin({ actor: s, action: 'admin.product.publish', entity: 'product', entityId: id,
          summary: `${body?.published ? 'Published' : 'Unpublished'} product ${id.slice(0, 8)}.`,
          after: { published: !!body?.published }, req: request })
        return json(r, r.ok ? 200 : 400)
      }
      if (path.startsWith('admin/products/') && path.split('/').length === 3) {
        const id = path.slice('admin/products/'.length)
        const { adminUpdateProduct } = await import('@/lib/admin/admin-service')
        const r = await adminUpdateProduct(id, body || {})
        if (r?.ok) logAdmin({ actor: s, action: 'admin.product.update', entity: 'product', entityId: id,
          summary: `Edited product ${id.slice(0, 8)}.`,
          after: Object.fromEntries(Object.entries(body || {}).slice(0, 20)), req: request })
        return json(r, r.ok ? 200 : 400)
      }
      if (path === 'admin/marketing/promos') {
        const { createPromoCode } = await import('@/lib/marketing/promo-service')
        const r = await createPromoCode(body || {}, s.userId)
        if (r?.ok) logAdmin({ actor: s, action: 'admin.promo.create', entity: 'promo', entityId: r.promo?.id,
          summary: `Created promo code "${body?.code || r.promo?.code}".`,
          after: { code: body?.code, discount: body?.discount, type: body?.type }, req: request })
        return json(r, r.ok ? 201 : 400)
      }
      if (path === 'admin/marketing/notifications') {
        const { sendNotification } = await import('@/lib/marketing/notification-service')
        const r = await sendNotification({ ...(body || {}), sentBy: s.userId })
        if (r?.ok) logAdmin({ actor: s, action: 'admin.notification.send', entity: 'notification', entityId: r.notification?.id,
          summary: `Sent notification "${(body?.title || '').slice(0, 60)}" to ${body?.audience || 'audience'}.`,
          meta: { audience: body?.audience, title: body?.title }, req: request })
        return json(r, r.ok ? 201 : 400)
      }
      if (path.startsWith('admin/marketing/promos/') && path.endsWith('/toggle')) {
        const id = path.slice('admin/marketing/promos/'.length, -('/toggle'.length))
        const { togglePromoCode } = await import('@/lib/marketing/promo-service')
        const r = await togglePromoCode(id)
        if (r?.ok) logAdmin({ actor: s, action: 'admin.promo.toggle', entity: 'promo', entityId: id,
          summary: `Toggled promo ${id.slice(0, 8)} → ${r.promo?.active ? 'active' : 'paused'}.`,
          after: { active: r.promo?.active }, req: request })
        return json(r, r.ok ? 200 : 404)
      }
      if (path === 'admin/settings') {
        const { updatePlatformSettings } = await import('@/lib/platform/settings-service')
        const r = await updatePlatformSettings(body || {})
        if (r?.ok) logAdmin({ actor: s, action: 'admin.settings.update', entity: 'settings',
          summary: `Updated platform settings (${Object.keys(body || {}).length} field(s)).`,
          after: body || {}, req: request })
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
        if (r?.ok) logAdmin({ actor: s, action: 'admin.seller_order.assign_logistics', entity: 'seller_order', entityId: id,
          summary: `Assigned ${body?.courierName || 'courier'} to sub-order ${id.slice(0, 8)}.`,
          after: { courierName: body?.courierName, notes: body?.notes }, req: request })
        return json(r, r.ok ? 200 : (r.code === 'NOT_FOUND' ? 404 : 400))
      }
      if (path.startsWith('admin/creators/') && path.endsWith('/status')) {
        // NOTE: this handler has been extracted to the segmented route at
        // /app/app/api/admin/creators/[id]/status/route.js and is unreachable
        // (Next.js precedence prefers specific routes over the catch-all).
        // Kept here as a safety net; TODO — delete after 1 release cycle.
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
      const { checkAdminPathAccess } = await import('@/lib/auth/authz')
      const guard = checkAdminPathAccess(s, path, 'DELETE')
      if (!guard.ok) return json({ ok: false, error: guard.error }, s ? 403 : 401)
      const { logAdmin } = await import('@/lib/audit/audit-service')

      if (path.startsWith('admin/marketing/promos/')) {
        const id = path.slice('admin/marketing/promos/'.length)
        const { deletePromoCode } = await import('@/lib/marketing/promo-service')
        const r = await deletePromoCode(id)
        if (r?.ok) logAdmin({ actor: s, action: 'admin.promo.delete', entity: 'promo', entityId: id,
          summary: `Deleted promo ${id.slice(0, 8)}.`, req: request })
        return json(r)
      }
      if (path.startsWith('admin/marketing/notifications/')) {
        const id = path.slice('admin/marketing/notifications/'.length)
        const { deleteNotification } = await import('@/lib/marketing/notification-service')
        const r = await deleteNotification(id)
        if (r?.ok) logAdmin({ actor: s, action: 'admin.notification.delete', entity: 'notification', entityId: id,
          summary: `Deleted notification ${id.slice(0, 8)}.`, req: request })
        return json(r, r.ok ? 200 : 404)
      }
      if (path.startsWith('admin/users/')) {
        const id = path.slice('admin/users/'.length)
        const { adminDeleteUser } = await import('@/lib/admin/admin-service')
        const r = await adminDeleteUser(id, s.userId)
        if (r?.ok) logAdmin({ actor: s, action: 'admin.user.delete', entity: 'user', entityId: id,
          summary: `Deleted user ${id.slice(0, 8)}.`, req: request })
        return json(r, r.ok ? 200 : 400)
      }
      if (path.startsWith('admin/products/')) {
        const id = path.slice('admin/products/'.length)
        const { adminDeleteProduct } = await import('@/lib/admin/admin-service')
        const r = await adminDeleteProduct(id)
        if (r?.ok) logAdmin({ actor: s, action: 'admin.product.delete', entity: 'product', entityId: id,
          summary: `Deleted product ${id.slice(0, 8)}.`, req: request })
        return json(r, r.ok ? 200 : 400)
      }
    }
    return json({ ok: false, error: 'Not found.' }, 404)
  } catch (e) {
    return json({ ok: false, error: e.message }, 500)
  }
}
