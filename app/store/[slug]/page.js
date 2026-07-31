import { notFound } from 'next/navigation'
import { getSellerBySlug, getPublicProductsForSeller } from '@/lib/store/slug-service'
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
  const products = await getPublicProductsForSeller(seller.id)
  return <StorefrontClient seller={seller} products={products} />
}
