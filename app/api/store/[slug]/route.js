/**
 * GET /api/store/[slug]
 * -----------------------------------
 * Public storefront endpoint. No auth required.
 *
 * Response shape (anonymous):
 *   { ok:true, canSeePrice:false, seller:{...},
 *     products:[{ id, name, images, ... (no price/mrp) }] }
 *
 * Response shape (logged-in retailer/admin/manufacturer):
 *   { ok:true, canSeePrice:true,  seller:{...},
 *     products:[{ id, name, images, mrp, ... }] }
 *
 * Rationale: pricing is a competitive secret. Anonymous scrapers must not be
 * able to hit /api/store/xxx and read all the retailer prices.
 */
import { NextResponse } from 'next/server'
import { getSellerBySlug, getPublicProductsForSeller } from '@/lib/store/slug-service'
import { getSessionFromCookies } from '@/lib/auth/session'

function json(payload, status = 200, extraHeaders = {}) {
  return NextResponse.json(payload, {
    status,
    headers: {
      // Personalised by cookie → do not let public/edge caches serve one
      // user's response to another. Private caching is fine.
      'Cache-Control': 'private, no-store',
      ...extraHeaders,
    },
  })
}

function stripPrice(p) {
  // eslint-disable-next-line no-unused-vars
  const { mrp, retailerPrice, price, ...rest } = p || {}
  return rest
}

export async function GET(_request, { params }) {
  const { slug } = await params
  if (!slug) return json({ ok: false, error: 'Missing slug.' }, 400)

  const seller = await getSellerBySlug(slug)
  if (!seller) return json({ ok: false, error: 'Storefront not found.' }, 404)

  const session = await getSessionFromCookies()
  const canSeePrice = !!session && ['retailer', 'admin', 'manufacturer'].includes(session.role)

  const raw = await getPublicProductsForSeller(seller.id)
  const products = canSeePrice ? raw : raw.map(stripPrice)

  return json({ ok: true, canSeePrice, seller, products })
}
