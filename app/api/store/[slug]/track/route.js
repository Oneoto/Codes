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

/* ---------- Per-IP token bucket (in-memory, HMR-safe) ----------
   Hard limits: 30 events per IP per minute across all slugs. Bursty visitors
   are still counted, but a broken client in a refresh-loop cannot flood.
--------------------------------------------------------------- */
const RATE_KEY = '__procur_track_rate__'
function checkRate(ip) {
  if (!ip || ip === 'unknown') return true // don't punish anonymised traffic
  const bucket = (globalThis[RATE_KEY] ||= new Map())
  const now = Date.now()
  const WINDOW_MS = 60_000
  const LIMIT = 30
  const arr = bucket.get(ip) || []
  const fresh = arr.filter((t) => now - t < WINDOW_MS)
  if (fresh.length >= LIMIT) { bucket.set(ip, fresh); return false }
  fresh.push(now); bucket.set(ip, fresh)
  // Occasional cleanup so the map doesn't grow unbounded.
  if (bucket.size > 5000) {
    for (const [k, v] of bucket) {
      if (v.every((t) => now - t >= WINDOW_MS)) bucket.delete(k)
    }
  }
  return true
}

export async function POST(request, { params }) {
  try {
    const { slug } = await params
    if (!slug) return ok()

    let body = {}
    try { body = await request.json() } catch {}
    const kind = body.kind === 'scan' ? 'scan' : 'view'
    // Poster tag can arrive either via body (client explicitly forwards the
    // ?pt= URL param) or via the referer of the tracking request. Keeping both
    // paths makes the tracker resilient if the client forgets to pass it.
    const posterTag = body.posterTag || body.pt || null

    // Reject obvious bots so their traffic doesn't inflate seller metrics.
    const ua = request.headers.get('user-agent') || ''
    const looksLikeBot = /bot|crawler|spider|preview|facebook|whatsapp|twitterbot|linkedinbot|slackbot|discordbot/i.test(ua)
    if (looksLikeBot) return ok()

    const ip =
      (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      'unknown'

    // Per-IP rate limit — silent-drop over-limit hits.
    if (!checkRate(ip)) return ok()

    const seller = await getSellerBySlug(slug)
    if (!seller) return ok()

    const referer = request.headers.get('referer') || ''

    await recordStorefrontEvent({
      sellerId: seller.id,
      slug: seller.slug,
      kind,
      ip,
      ua,
      referer,
      posterTag,
    })
  } catch { /* analytics must never break */ }
  return ok()
}
