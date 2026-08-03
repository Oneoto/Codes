import Link from 'next/link'
import Image from 'next/image'
import { ShieldCheck, MapPin, Package, ArrowRight, Store } from 'lucide-react'
import { listFeaturedStorefronts, listPublicStorefronts } from '@/lib/store/slug-service'
import { Button } from '@/components/ui/button'

/**
 * BlogFeaturedManufacturers
 * -------------------------
 * A "Featured manufacturers on Procur" strip rendered below the article body
 * on every /blog/[slug] page. Turns readers into buyers by pointing them at
 * real verified sellers on the marketplace.
 *
 * Strategy:
 *   1. Try `listFeaturedStorefronts(4)` — admin-pinned brands, best conversion
 *   2. Fall back to the top 4 storefronts from the public directory
 *   3. If both are empty, render nothing (component is defensive-null-safe)
 *
 * Server component so it fetches at request time and needs no client JS.
 */
export default async function BlogFeaturedManufacturers() {
  let brands = []
  try {
    brands = await listFeaturedStorefronts(4)
    if (!brands || brands.length < 3) {
      const { items } = await listPublicStorefronts({ page: 1, limit: 4 })
      // Merge in items not already featured so we always hit 3-4 rows if any exist.
      const seen = new Set(brands.map((b) => b.id))
      for (const it of items) {
        if (brands.length >= 4) break
        if (!seen.has(it.id)) brands.push(it)
      }
    }
  } catch {
    brands = []
  }
  if (!brands || brands.length === 0) return null

  return (
    <section className="border-t border-slate-200 bg-white">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="flex items-end justify-between mb-6 gap-3">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-orange-800 ring-1 ring-orange-200">
              <Store className="h-3 w-3 text-orange-500" /> Discover
            </div>
            <h2 className="mt-2 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
              Featured manufacturers on Procur
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Hand-picked storefronts you can browse and order from directly &mdash; no middlemen.
            </p>
          </div>
          <Button asChild variant="outline" size="sm" className="rounded-xl">
            <Link href="/store">
              Browse all <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
          {brands.slice(0, 4).map((b) => (
            <BrandCard key={b.id} brand={b} />
          ))}
        </div>
      </div>
    </section>
  )
}

function BrandCard({ brand: b }) {
  const initial = (b.name || 'M').trim().charAt(0).toUpperCase()
  return (
    <Link
      href={`/store/${b.slug}`}
      className="group block rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-xl hover:-translate-y-0.5 hover:border-slate-300 transition-all"
    >
      <div className="relative h-24 bg-gradient-to-br from-slate-900 to-slate-700 overflow-hidden">
        {b.coverUrl ? (
          // Cover uses next/image with unoptimized loader for external URLs.
          <Image src={b.coverUrl} alt="" fill sizes="(min-width:1024px) 25vw, 100vw"
            className="object-cover opacity-90 group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="absolute inset-0 opacity-40"
            style={{ backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.15), transparent 60%), radial-gradient(circle at 70% 70%, rgba(255,183,77,0.22), transparent 55%)' }} />
        )}
        {b.verified && (
          <div className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-white/95 text-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-emerald-200 shadow-sm">
            <ShieldCheck className="h-3 w-3" /> Verified
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start gap-3 -mt-8 mb-2">
          <div className="h-12 w-12 rounded-xl bg-white ring-4 ring-white shadow-md overflow-hidden shrink-0 grid place-items-center">
            {b.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={b.logoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-orange-500 to-red-500 text-white text-sm font-bold grid place-items-center">{initial}</div>
            )}
          </div>
        </div>
        <h3 className="font-bold text-slate-900 text-sm md:text-base truncate">{b.name}</h3>
        <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1 min-w-0 truncate"><MapPin className="h-3 w-3 shrink-0" /> <span className="truncate">{b.location}</span></span>
          <span className="inline-flex items-center gap-1"><Package className="h-3 w-3" /> {b.productCount}</span>
        </div>
        <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-900 group-hover:text-orange-600 transition-colors">
          Visit storefront <ArrowRight className="h-3 w-3" />
        </div>
      </div>
    </Link>
  )
}
