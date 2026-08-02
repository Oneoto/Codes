/**
 * GET /api/store
 * --------------
 * Public storefront directory. Returns verified manufacturers with an active
 * slug — the same set that /store/[slug] would resolve. No prices leak here.
 *
 * Query:
 *   ?q=<free text>
 *   ?page=1&limit=24
 *
 * Response: { ok:true, items:[...], total, page, limit }
 */
import { NextResponse } from 'next/server'
import { listPublicStorefronts } from '@/lib/store/slug-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    // A short public cache is safe — directory changes rarely and this call is
    // hit by SEO crawlers + landing visitors alike.
    headers: { 'Cache-Control': 'public, max-age=60, s-maxage=120, stale-while-revalidate=300' },
  })
}

export async function GET(request) {
  const url = new URL(request.url)
  const q        = url.searchParams.get('q')        || ''
  const category = url.searchParams.get('category') || ''
  const page     = Number(url.searchParams.get('page'))  || 1
  const limit    = Number(url.searchParams.get('limit')) || 24
  const data = await listPublicStorefronts({ q, category, page, limit })
  return json({ ok: true, ...data })
}
