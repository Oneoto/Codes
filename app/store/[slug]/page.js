import { notFound } from 'next/navigation'
import { getSellerBySlug, getPublicProductsForSeller } from '@/lib/store/slug-service'
import { getSessionFromCookies } from '@/lib/auth/session'
import StorefrontClient from './StorefrontClient'

/**
 * Public seller storefront — /store/[slug]
 * -----------------------------------------
 * Server component: SSR fetches seller + product list so pages are shareable
 * previews (WhatsApp / Twitter / Google will see real content).  All
 * interactive bits (Copy Link, Filter, etc.) live in the client component.
 */
export async function generateMetadata({ params }) {
  const { slug } = await params
  const seller = await getSellerBySlug(slug)
  if (!seller) return { title: 'Storefront not found — Procur' }
  const title = `${seller.name} — Verified Manufacturer on Procur`
  const description = seller.tagline
    || `Explore ${seller.name}'s catalogue on Procur. Verified B2B manufacturer in ${seller.location}.`
  return {
    title, description,
    openGraph: { title, description, type: 'website' },
    twitter:   { title, description, card: 'summary_large_image' },
  }
}

export default async function StorefrontPage({ params }) {
  const { slug } = await params
  const seller = await getSellerBySlug(slug)
  if (!seller) notFound()
  const raw = await getPublicProductsForSeller(seller.id)
  // If a retailer / admin / manufacturer is signed in they can see live retail
  // pricing. Anonymous visitors (the typical audience for a shared storefront
  // link) see "Login to see price" and the SSR payload has zero price fields
  // — this protects the seller's markup from being scraped by competitors.
  const session = await getSessionFromCookies()
  const canSeePrice = !!session && ['retailer', 'admin', 'manufacturer'].includes(session.role)
  const products = canSeePrice ? raw : raw.map((p) => {
    // eslint-disable-next-line no-unused-vars
    const { mrp, retailerPrice, price, ...rest } = p || {}
    return rest
  })
  return <StorefrontClient seller={seller} products={products} canSeePrice={canSeePrice} />
}
