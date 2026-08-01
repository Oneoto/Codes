'use client'

/**
 * CategoryClient — public category browse view
 * -------------------------------------------
 * Same login-to-see-price gate as the storefront page. Each product card links
 * back to its seller's storefront so buyers can explore the full catalogue of
 * the manufacturer they're interested in.
 */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Search, Package, ArrowRight, ShieldCheck, ImageOff, Star, ArrowLeft,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export default function CategoryClient({ category, products, canSeePrice }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) => (
      (p.name || '').toLowerCase().includes(q) ||
      (p.sellerName || '').toLowerCase().includes(q) ||
      (p.sku || '').toLowerCase().includes(q)
    ))
  }, [products, query])

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top bar */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 border-b border-slate-200">
        <div className="container flex items-center justify-between h-14">
          <Link href="/" className="inline-flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/procur-logo.png" alt="Procur" className="h-8 w-8 object-contain" />
            <span className="font-bold text-slate-900 tracking-tight">PROCUR</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="rounded-xl h-9 text-slate-600 hover:text-slate-900">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="rounded-xl h-9 bg-blue-600 hover:bg-blue-700 text-white text-xs md:text-sm">
              <Link href="/get-started">Get Started <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className={cn('relative overflow-hidden bg-gradient-to-br',
        category.accent || 'from-blue-500 to-cyan-500')}>
        <div className="absolute inset-0 opacity-20 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 30% 0%, rgba(255,255,255,0.4), transparent 40%), radial-gradient(circle at 90% 100%, rgba(0,0,0,0.15), transparent 50%)' }} />
        <div className="container relative py-10 md:py-14 text-white">
          <Link href="/#categories" className="inline-flex items-center gap-1.5 text-white/80 hover:text-white text-xs font-semibold mb-3">
            <ArrowLeft className="h-3.5 w-3.5" /> All Categories
          </Link>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight">{category.name}</h1>
          <p className="mt-2 text-white/90 text-sm md:text-base max-w-2xl">{category.description}</p>
          <div className="mt-4 inline-flex items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur px-3 py-1 rounded-full">
              <Package className="h-3.5 w-3.5" /> {products.length} live product{products.length === 1 ? '' : 's'}
            </span>
            <span className="inline-flex items-center gap-1.5 bg-white/15 backdrop-blur px-3 py-1 rounded-full">
              <ShieldCheck className="h-3.5 w-3.5" /> Verified manufacturers only
            </span>
          </div>
        </div>
      </section>

      {/* Search */}
      <section className="container -mt-6 mb-6 relative z-10">
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="p-3 md:p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search this category by product name, SKU, or manufacturer…"
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Grid */}
      <section className="container pb-16">
        {filtered.length === 0 ? (
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-12 text-center">
              <Package className="h-10 w-10 mx-auto text-slate-300" />
              <div className="mt-3 text-lg font-bold text-slate-900">
                {products.length === 0 ? 'No live products in this category yet' : 'No matches for your search'}
              </div>
              <div className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {products.length === 0
                  ? 'Manufacturers haven\'t published anything under this category yet. Check back soon or explore other categories.'
                  : 'Try a different search term.'}
              </div>
              <div className="mt-4">
                <Button asChild variant="outline" className="rounded-xl">
                  <Link href="/#categories"><ArrowLeft className="h-4 w-4 mr-2" /> Browse other categories</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {filtered.map((p) => <PublicProductCard key={p.id || p.sku} product={p} canSeePrice={canSeePrice} />)}
          </div>
        )}
      </section>

      {/* Footer CTA */}
      <section className="border-t border-slate-200 bg-white">
        <div className="container py-12 flex flex-col md:flex-row items-start md:items-center gap-6 md:justify-between">
          <div className="max-w-xl">
            <h3 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">Want to see prices &amp; order?</h3>
            <p className="mt-2 text-sm text-slate-600">Sign up as a verified retailer to unlock trade pricing, place bulk orders, and get GST-invoiced delivery across India.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" className="rounded-xl h-11 px-5">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="rounded-xl h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white">
              <Link href="/get-started">Get Started as a Retailer <ArrowRight className="h-4 w-4 ml-2" /></Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}

function PublicProductCard({ product, canSeePrice }) {
  const p = product || {}
  const price = Number(p.mrp ?? p.retailerPrice ?? p.price ?? 0)
  const img = p.images?.[0] || p.image || null
  const moq = p.moq ?? 5
  const rating = p.rating ?? '4.5'
  const sellerName = p.sellerName || 'Manufacturer'
  const sellerLink = p.sellerSlug
    ? (canSeePrice ? `/store/${p.sellerSlug}` : `/login?next=${encodeURIComponent(`/store/${p.sellerSlug}`)}`)
    : (canSeePrice ? '/retailer/explore' : '/login')

  const priceBlock = canSeePrice ? (
    <div className="text-lg font-bold text-slate-900">₹{price.toLocaleString('en-IN')}</div>
  ) : (
    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2 py-1 leading-none">
      🔒 Login to see price
    </div>
  )

  return (
    <Link href={sellerLink} className="group block">
      <div className="rounded-2xl border border-slate-200 bg-white hover:shadow-lg hover:-translate-y-0.5 transition-all overflow-hidden">
        <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
          {img ? (
            <Image src={img} alt={p.name || 'Product'} fill sizes="(min-width:1024px) 25vw, 50vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
          ) : (
            <div className="h-full w-full grid place-items-center text-slate-300"><ImageOff className="h-8 w-8" /></div>
          )}
          {p.sellerVerified && (
            <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              <ShieldCheck className="h-3 w-3" /> Verified
            </div>
          )}
        </div>
        <div className="p-3">
          <div className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold truncate">{sellerName}</div>
          <div className="mt-0.5 font-semibold text-slate-900 line-clamp-2 text-sm min-h-[2.5rem]">
            {p.name || 'Untitled'}
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            {priceBlock}
            <div className="text-[11px] text-slate-500 font-medium shrink-0">MOQ {moq}</div>
          </div>
          <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber-600 font-semibold">
            <Star className="h-3 w-3 fill-amber-500 stroke-amber-500" /> {rating}
          </div>
          <div className="mt-3 h-9 rounded-xl bg-slate-900 group-hover:bg-blue-600 transition-colors text-white text-xs font-semibold inline-flex items-center justify-center w-full">
            {canSeePrice ? 'View & Order' : 'Sign in to Order'} <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </div>
        </div>
      </div>
    </Link>
  )
}
