/**
 * GET /api/seller/storefront/analytics/export.csv
 * -----------------------------------------------
 * Downloads a CSV of the authenticated manufacturer's storefront traffic
 * (daily views + scans + totals). Auth: manufacturer only.
 *
 * Query: ?days=<7|30|90>  (default 30, clamped to 1..365)
 *
 * Format:
 *   Storefront Analytics · <slug> · Generated <ISO>
 *   Date,Views,Scans,Total
 *   2026-07-01,3,1,4
 *   ...
 *   TOTAL,145,48,193
 */
import { getSessionFromCookies } from '@/lib/auth/session'
import { ensureSellerSlug } from '@/lib/store/slug-service'
import { getStorefrontAnalytics } from '@/lib/store/analytics-service'

function csvEscape(v) {
  let s = String(v ?? '')
  // Formula-injection defense: Excel/Sheets execute cells starting with =, +, -,
  // @ or tab/CR. Prefix a single quote so they're rendered as literal text.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`
  return s
}

export async function GET(request) {
  const s = await getSessionFromCookies()
  if (!s || s.role !== 'manufacturer') {
    return new Response(JSON.stringify({ ok: false, error: 'Manufacturer only.' }), {
      status: 403, headers: { 'Content-Type': 'application/json' },
    })
  }

  const url = new URL(request.url)
  const days = Math.max(1, Math.min(365, Number(url.searchParams.get('days')) || 30))

  const slug = await ensureSellerSlug(s.userId)
  const { totals, byDay } = await getStorefrontAnalytics(s.userId, days)

  const generatedAt = new Date().toISOString()

  // Window totals — sum of the rows actually exported (may differ from all-time).
  const windowTotals = byDay.reduce(
    (acc, d) => ({ views: acc.views + d.views, scans: acc.scans + d.scans }),
    { views: 0, scans: 0 },
  )

  const lines = []
  // Metadata rows (single-column so Excel handles them gracefully)
  lines.push(`# Procur Storefront Analytics`)
  lines.push(`# Slug,${csvEscape(slug || 'unknown')}`)
  lines.push(`# Range,${days} days`)
  lines.push(`# Generated,${generatedAt}`)
  lines.push(`# All-time views,${totals.views}`)
  lines.push(`# All-time scans,${totals.scans}`)
  lines.push('')
  // Header + rows
  lines.push('Date,Views,QR Scans,Total')
  for (const d of byDay) {
    lines.push(`${d.day},${d.views},${d.scans},${d.views + d.scans}`)
  }
  lines.push('')
  lines.push(`TOTAL (${days}d),${windowTotals.views},${windowTotals.scans},${windowTotals.views + windowTotals.scans}`)

  const body = lines.join('\n') + '\n'
  const filename = `storefront-analytics-${slug || 'seller'}-${days}d-${generatedAt.slice(0, 10)}.csv`

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  })
}
