import { listPublicStorefronts, listFeaturedStorefronts } from '@/lib/store/slug-service'
import { CATEGORIES } from '@/lib/data/categories'
import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import StorefrontDirectoryClient from './StorefrontDirectoryClient'

/**
 * Public Storefront Directory — /store
 * -------------------------------------
 * SSR-fetches the featured hero row, the first page of storefronts, and the
 * category catalogue so social share cards, Google's crawler, and QR-poster
 * fallbacks all see real content. Search / pagination interactions live in
 * the client component.
 */
export const metadata = {
  title: 'Verified Manufacturers — Procur',
  description: 'Browse B2B footwear manufacturers on Procur. Explore every seller\u2019s storefront, catalogue and business profile.',
  openGraph: {
    title: 'Verified Manufacturers on Procur',
    description: 'Browse B2B footwear manufacturers on Procur.',
    type: 'website',
  },
  twitter: {
    title: 'Verified Manufacturers on Procur',
    description: 'Browse B2B footwear manufacturers on Procur.',
    card: 'summary_large_image',
  },
}

export default async function StorefrontDirectoryPage() {
  const [{ items, total }, featured] = await Promise.all([
    listPublicStorefronts({ page: 1, limit: 24 }),
    listFeaturedStorefronts(6),
  ])
  // Trim heavy icon component off — the client renders its own icon lookup.
  const categories = CATEGORIES.map(({ slug, name, description, accent }) => ({ slug, name, description, accent }))
  return (
    <>
      <Header />
      <StorefrontDirectoryClient
        initialItems={items}
        initialTotal={total}
        initialFeatured={featured}
        categories={categories}
      />
      <Footer />
    </>
  )
}
