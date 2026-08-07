/**
 * POST /api/cron/products-export
 *
 * Public cron endpoint hit by an external scheduler (cron-job.org, EasyCron,
 * Vercel Cron, etc.) once a day at 8:00 PM IST. Emails the full product
 * catalogue to every recipient configured in
 * `settings.scheduled_product_export`.
 *
 * Authentication: caller MUST pass the CRON_SECRET either as
 *   1. Bearer token:  Authorization: Bearer <secret>
 *   2. Query param:   ?token=<secret>
 *   3. Header:        x-cron-secret: <secret>
 *
 * The endpoint responds fast and returns JSON so the cron service can log
 * success/failure. Also accepts GET so trigger URLs that don't support POST
 * still work (some free cron services only fire GET).
 */
import { NextResponse } from 'next/server'
import { sendScheduledProductExport } from '@/lib/admin/scheduled-export-service'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

function extractSecret(request) {
  const url = new URL(request.url)
  const q = url.searchParams.get('token') || url.searchParams.get('secret')
  if (q) return q
  const hdr = request.headers.get('x-cron-secret')
  if (hdr) return hdr
  const auth = request.headers.get('authorization') || ''
  const m = /^Bearer\s+(.+)$/i.exec(auth)
  return m ? m[1] : null
}

async function handle(request) {
  const expected = process.env.CRON_SECRET
  if (!expected) {
    return NextResponse.json({ ok: false, error: 'CRON_SECRET is not configured on the server.' }, { status: 500 })
  }
  const provided = extractSecret(request)
  if (!provided || provided !== expected) {
    return NextResponse.json({ ok: false, error: 'Invalid or missing CRON secret.' }, { status: 401 })
  }

  try {
    const origin =
      request.headers.get('origin')
      || (request.headers.get('host') ? `https://${request.headers.get('host')}` : '')
      || (process.env.NEXT_PUBLIC_BASE_URL || '')
    const r = await sendScheduledProductExport({ origin, reason: 'cron' })
    return NextResponse.json(r, { status: r.ok ? 200 : (r.skipped ? 200 : 500) })
  } catch (err) {
    return NextResponse.json({ ok: false, error: err?.message || 'Cron run failed.' }, { status: 500 })
  }
}

export async function POST(request) { return handle(request) }
export async function GET(request)  { return handle(request) }
