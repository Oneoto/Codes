import { notFound } from 'next/navigation'
import { CATEGORIES } from '@/lib/data/categories'
import { listProductsByCategorySlug } from '@/lib/products/product-service'
import { getSessionFromCookies } from '@/lib/auth/session'
import CategoryClient from './CategoryClient'

/**
 * /categories/[slug]
 * ------------------
 * Public category browse page. Shows every live product in the category from
 * every verified manufacturer. Anonymous visitors see products with the
 * "Login to see price" gate; logged-in retailers/admin see prices.
 */
export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }) {
  const { slug } = await params
  const category = CATEGORIES.find((c) => c.slug === slug)
  if (!category) return { title: 'Category not found — Procur' }
  return {
    title: `${category.name} — Wholesale on Procur`,
    description: `${category.description}. Browse verified B2B ${category.name.toLowerCase()} manufacturers on Procur.`,
    openGraph: {
      title: `${category.name} — Wholesale on Procur`,
      description: category.description,
      type: 'website',
    },
  }
}

export default async function CategoryPage({ params }) {
  const { slug } = await params
  const cat = CATEGORIES.find((c) => c.slug === slug)
  if (!cat) notFound()

  // Strip React component icon from the category — Server Components can only
  // pass plain data to Client Components.
  // eslint-disable-next-line no-unused-vars
  const { icon, ...category } = cat

  // Sibling categories (everything except the current one). Icons removed.
  const siblings = CATEGORIES
    .filter((c) => c.slug !== slug)
    .map(({ icon: _i, ...rest }) => rest)

  const session = await getSessionFromCookies()
  const canSeePrice = !!session && ['retailer', 'admin', 'manufacturer'].includes(session.role)

  const raw = await listProductsByCategorySlug(slug)
  const products = canSeePrice ? raw : raw.map((p) => {
    // eslint-disable-next-line no-unused-vars
    const { basePrice, payoutPrice, commission, markupPct, commissionPct, retailerPrice, mrp, price, ...rest } = p
    return rest
  })

  return <CategoryClient category={category} products={products} canSeePrice={canSeePrice} siblings={siblings} />
}
