import Link from 'next/link'
import { listPublicStorefronts } from '@/lib/store/slug-service'
import StorefrontDirectoryClient from './StorefrontDirectoryClient'

/**
 * Public Storefront Directory — /store
 * -------------------------------------
 * SSR-fetches the first page of verified manufacturers so social share cards,
 * Google's crawler, and QR-poster fallbacks all see real content. Search /
 * pagination interactions live in the client component.
 */
export const metadata = {
  title: 'Verified Manufacturers — Procur',
  description: 'Browse verified B2B footwear manufacturers on Procur. Explore every seller’s storefront, catalogue and business profile.',
  openGraph: {
    title: 'Verified Manufacturers on Procur',
    description: 'Browse verified B2B footwear manufacturers on Procur.',
    type: 'website',
  },
  twitter: {
    title: 'Verified Manufacturers on Procur',
    description: 'Browse verified B2B footwear manufacturers on Procur.',
    card: 'summary_large_image',
  },
}

export default async function StorefrontDirectoryPage() {
  const { items, total } = await listPublicStorefronts({ page: 1, limit: 24 })
  return <StorefrontDirectoryClient initialItems={items} initialTotal={total} />
}
