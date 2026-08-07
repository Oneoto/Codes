import { notFound } from 'next/navigation'
import { getPublicProductBySlugOrId } from '@/lib/products/product-service'
import { getSessionFromCookies } from '@/lib/auth/session'
import PublicProductClient from './PublicProductClient'

/**
 * /p/[slug]
 * ----------
 * Public, shareable product page. Anyone with the link can open it — no login
 * required. Pricing is intentionally hidden from anonymous visitors; a
 * "Sign in to see price" CTA nudges them to /login. Signed-in retailers /
 * admins see the retailer price and a direct "Order" link that routes to the
 * retailer product detail page (which powers the carton flow + cart).
 *
 * The slug is generated on product creation (see product-service.js) and
 * looks like: `retro-high-top-sneakers-a1b2c3` — short, WhatsApp-friendly.
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { slug } = await params
  // Metadata doesn't need pricing — always strip it.
  const product = await getPublicProductBySlugOrId(slug, { stripPrice: true })
  if (!product) return { title: 'Product not found — Procur' }
  const title = `${product.name} — ${product.sellerName || 'Wholesale on Procur'}`
  const description = (product.description || `Buy ${product.name} in wholesale bulk on Procur. Verified manufacturer · GST invoice · Ready stock.`).slice(0, 200)
  const image = product.images?.[0] || null
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: image ? [{ url: image }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: image ? [image] : [],
    },
  }
}

export default async function PublicProductPage({ params }) {
  const { slug } = await params
  const session = await getSessionFromCookies()
  const canSeePrice = !!session && ['retailer', 'admin', 'manufacturer', 'sub_admin'].includes(session.role)

  // Fetch WITHOUT pricing for anonymous visitors so no B2B price ever ends up
  // in the response payload (including React Server Component flight data).
  const product = await getPublicProductBySlugOrId(slug, { stripPrice: !canSeePrice })
  if (!product) notFound()

  return (
    <PublicProductClient
      product={product}
      canSeePrice={canSeePrice}
      isRetailer={session?.role === 'retailer' || session?.role === 'admin'}
    />
  )
}
