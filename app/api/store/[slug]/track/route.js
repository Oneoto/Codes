/**
 * POST /api/store/[slug]/track
 * -----------------------------------
 * Anonymous fire-and-forget analytics ping. Body: { kind: 'view' | 'scan' }.
 * The response is always 202 (never blocks or errors) so a failed analytics
 * hit never breaks the storefront page for the visitor.
 */
import { NextResponse } from 'next/server'
import { getSellerBySlug } from '@/lib/store/slug-service'
import { recordStorefrontEvent } from '@/lib/store/analytics-service'

function ok() {
  return NextResponse.json({ ok: true }, {
    status: 202,
    headers: { 'Cache-Control': 'no-store' },
  })
}

export async function POST(request, { params }) {
  try {
    const { slug } = await params
    if (!slug) return ok()

    let body = {}
    try { body = await request.json() } catch {}
    const kind = body.kind === 'scan' ? 'scan' : 'view'

    // Reject obvious bots so their traffic doesn't inflate seller metrics.
    const ua = request.headers.get('user-agent') || ''
    const looksLikeBot = /bot|crawler|spider|preview|facebook|whatsapp|twitterbot|linkedinbot|slackbot|discordbot/i.test(ua)
    if (looksLikeBot) return ok()

    const seller = await getSellerBySlug(slug)
    if (!seller) return ok()

    const ip =
      (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      'unknown'
    const referer = request.headers.get('referer') || ''

    // Fire-and-forget — we don't await, but if the platform kills the request
    // we can miss it. In Next.js Node runtime the top-level await is fine.
    await recordStorefrontEvent({
      sellerId: seller.id,
      slug: seller.slug,
      kind,
      ip,
      ua,
      referer,
    })
  } catch { /* analytics must never break */ }
  return ok()
}
