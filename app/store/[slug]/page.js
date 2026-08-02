import { notFound } from 'next/navigation'
import { getSellerBySlug, getPublicProductsForSeller } from '@/lib/store/slug-service'
import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import StorefrontClient from './StorefrontClient'

/**
 * Public seller storefront — /store/[slug]
 * -----------------------------------------
 * Server component: SSR fetches seller + product list so pages are shareable
 * previews (WhatsApp / Twitter / Google will see real content).  All
 * interactive bits (Copy Link, Filter, share) live in the client component.
 *
 * The page is wrapped in the site-wide <Header /> and <Footer /> so this
 * storefront lives inside the same shell as the marketing site.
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
  // Price is ALWAYS gated behind login on the public storefront — the storefront
  // is a lead-generation page shared by manufacturers with prospects, and the
  // rule is "login or signup mandatory to see price".  Actual ordering (with
  // full pricing visible) happens on /retailer/explore for authenticated buyers.
  // We strip every price field from the SSR payload so nothing leaks via view
  // source either.
  const canSeePrice = false
  const products = raw.map((p) => {
    // eslint-disable-next-line no-unused-vars
    const { mrp, retailerPrice, price, ...rest } = p || {}
    return rest
  })
  return (
    <>
      <Header />
      <StorefrontClient seller={seller} products={products} canSeePrice={canSeePrice} />
      <Footer />
    </>
  )
}
