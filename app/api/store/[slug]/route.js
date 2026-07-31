/**
 * GET /api/store/[slug]
 * -----------------------------------
 * Public storefront endpoint. No auth required. Returns the seller's public
 * profile plus their LIVE products only. Retail (marked-up) prices are shown.
 *
 * Response shape:
 *   { ok:true, seller:{ id, slug, name, location, verified, ... },
 *     products:[{ id, name, mrp, images, ... }] }
 */
import { NextResponse } from 'next/server'
import { getSellerBySlug, getPublicProductsForSeller } from '@/lib/store/slug-service'

function json(payload, status = 200) {
  return NextResponse.json(payload, {
    status,
    headers: {
      'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=120',
    },
  })
}

export async function GET(_request, { params }) {
  const { slug } = await params
  if (!slug) return json({ ok: false, error: 'Missing slug.' }, 400)

  const seller = await getSellerBySlug(slug)
  if (!seller) return json({ ok: false, error: 'Storefront not found.' }, 404)

  const products = await getPublicProductsForSeller(seller.id)
  return json({ ok: true, seller, products })
}
