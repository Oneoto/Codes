/**
 * POST   /api/admin/storefronts/[id]/feature   body { featured, order }
 * DELETE /api/admin/storefronts/[id]/feature
 * --------------------------------------------------------------------
 * Admin-only. Toggle a manufacturer as "featured" (pinned) on the public
 * /store directory. Featured sellers appear in the hero row and float to the
 * top of the main grid.
 */
import { NextResponse } from 'next/server'
import { getSessionFromCookies } from '@/lib/auth/session'
import { isAdmin } from '@/lib/auth/authz'
import { setSellerFeatured } from '@/lib/store/slug-service'
import { logAdmin } from '@/lib/audit/audit-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function POST(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  let body = {}
  try { body = await request.json() } catch {}
  const featured = body?.featured !== false     // default true when POST
  const order    = body?.order
  const r = await setSellerFeatured({ sellerId: p.id, featured, order })
  if (!r.ok) return json(r, r.error === 'Manufacturer not found.' ? 404 : 400)

  logAdmin({
    actor: s,
    action: featured ? 'admin.storefront.feature' : 'admin.storefront.unfeature',
    entity: 'user',
    entityId: p.id,
    summary: featured
      ? `Pinned "${r.seller.businessName || r.seller.slug}" as featured (order ${r.seller.featuredOrder}).`
      : `Removed "${r.seller.businessName || r.seller.slug}" from featured.`,
    before: r.previous,
    after:  { featured: r.seller.featured, featuredOrder: r.seller.featuredOrder },
    req: request,
  })
  return json(r)
}

export async function DELETE(request, { params }) {
  const s = await getSessionFromCookies()
  if (!s || !isAdmin(s)) return json({ ok: false, error: 'Admin only.' }, 403)
  const p = await params
  const r = await setSellerFeatured({ sellerId: p.id, featured: false })
  if (!r.ok) return json(r, r.error === 'Manufacturer not found.' ? 404 : 400)
  logAdmin({
    actor: s,
    action: 'admin.storefront.unfeature',
    entity: 'user',
    entityId: p.id,
    summary: `Removed "${r.seller.businessName || r.seller.slug}" from featured.`,
    before: r.previous,
    after:  { featured: false, featuredOrder: 0 },
    req: request,
  })
  return json(r)
}
