'use client'

/**
 * CategoryClient — public category browse (premium redesign).
 * -----------------------------------------------------------
 * Marketplace-style category page:
 *   • Hero with product-image mosaic preview
 *   • Breadcrumb navigation
 *   • Filter chips (gender, verified-only, ready-stock)
 *   • Sort dropdown (newest, price ↑/↓, rating)
 *   • Product grid with the same "Login to see price" gate
 *   • Trust strip + CTA
 */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Search, Package, ArrowRight, ShieldCheck, ImageOff, Star, ArrowLeft,
  ChevronRight, Filter, Store, Truck, IndianRupee, SlidersHorizontal, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import Footer from '@/components/nav/Footer'

const SORT_OPTIONS = [
  { id: 'newest',    label: 'Newest first' },
  { id: 'popular',   label: 'Popular' },
  { id: 'price-asc', label: 'Price: Low to High' },
  { id: 'price-desc',label: 'Price: High to Low' },
  { id: 'rating',    label: 'Top rated' },
]

const GENDER_CHIPS = ['All', 'Men', 'Women', 'Unisex', 'Kids']

/**
 * Explicit hex-value gradients keyed by category slug. We store them here
 * instead of relying on Tailwind gradient classes because Tailwind's JIT
 * purges dynamic class names (e.g. from-sky-500 to-blue-500) if the exact
 * string never appears verbatim in source. Inline styles are Purge-proof.
 */
const CATEGORY_GRADIENTS = {
  'sports-shoes':    ['#3b82f6', '#06b6d4'], // blue → cyan
  'casual-shoes':    ['#6366f1', '#a855f7'], // indigo → purple
  'formal-shoes':    ['#334155', '#0f172a'], // slate-700 → slate-900
  'school-shoes':    ['#f59e0b', '#f97316'], // amber → orange
  'sandals':         ['#eab308', '#f59e0b'], // yellow → amber
  'slippers':        ['#0ea5e9', '#3b82f6'], // sky → blue
  'safety-shoes':    ['#ca8a04', '#854d0e'], // yellow-600 → yellow-800
  'boots':           ['#ef4444', '#ea580c'], // red → orange
  'kids-footwear':   ['#14b8a6', '#10b981'], // teal → emerald
  'womens-footwear': ['#ec4899', '#f43f5e'], // pink → rose
}
function gradientFor(slug) {
  const [a, b] = CATEGORY_GRADIENTS[slug] || ['#64748b', '#334155']
  return { linear: `linear-gradient(135deg, ${a}, ${b})`, vertical: `linear-gradient(180deg, ${a}, ${b})` }
}

export default function CategoryClient({ category, products, canSeePrice, siblings = [] }) {
  const [query, setQuery]     = useState('')
  const [gender, setGender]   = useState('All')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [readyOnly, setReadyOnly]       = useState(false)
  const [sort, setSort]       = useState('newest')
  const [showFilters, setShowFilters] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = products.slice()
    if (q) list = list.filter((p) => (
      (p.name || '').toLowerCase().includes(q) ||
      (p.sellerName || '').toLowerCase().includes(q) ||
      (p.sku || '').toLowerCase().includes(q)
    ))
    if (gender !== 'All')   list = list.filter((p) => (p.gender || 'Unisex') === gender)
    if (verifiedOnly)       list = list.filter((p) => p.sellerVerified)
    if (readyOnly)          list = list.filter((p) => p.readyStock !== false)

    switch (sort) {
      case 'popular':    list.sort((a, b) => (b.sold || 0) - (a.sold || 0));                       break
      case 'price-asc':  list.sort((a, b) => Number(a.mrp ?? 0) - Number(b.mrp ?? 0));             break
      case 'price-desc': list.sort((a, b) => Number(b.mrp ?? 0) - Number(a.mrp ?? 0));             break
      case 'rating':     list.sort((a, b) => parseFloat(b.rating || 0) - parseFloat(a.rating || 0)); break
      default:           list.sort((a, b) => String(b.createdAt || '').localeCompare(a.createdAt || ''))
    }
    return list
  }, [products, query, gender, verifiedOnly, readyOnly, sort])

  // Manufacturer count (unique sellers with a product live in this category).
  const sellerCount = useMemo(() => {
    return new Set(products.map((p) => p.sellerSlug).filter(Boolean)).size
  }, [products])

  // Pick up to 4 product images for the hero mosaic.
  const heroImages = useMemo(() => {
    return products
      .map((p) => p.images?.[0] || p.image)
      .filter(Boolean)
      .slice(0, 4)
  }, [products])

  const activeFilters = (gender !== 'All' ? 1 : 0) + (verifiedOnly ? 1 : 0) + (readyOnly ? 1 : 0)

  function clearFilters() {
    setGender('All'); setVerifiedOnly(false); setReadyOnly(false)
  }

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

      {/* Breadcrumb */}
      <div className="container pt-4">
        <nav className="text-xs text-slate-500 inline-flex items-center gap-1.5 font-medium">
          <Link href="/" className="hover:text-slate-900">Home</Link>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <Link href="/#categories" className="hover:text-slate-900">Categories</Link>
          <ChevronRight className="h-3 w-3 text-slate-400" />
          <span className="text-slate-900">{category.name}</span>
        </nav>
      </div>

      {/* Hero — split with product mosaic */}
      <section className="container pt-4 pb-6">
        <div className={cn('relative overflow-hidden rounded-3xl bg-gradient-to-br shadow-lg',
          category.accent || 'from-blue-500 to-cyan-500')}>
          <div className="absolute inset-0 opacity-25 pointer-events-none"
            style={{ backgroundImage: 'radial-gradient(circle at 20% 0%, rgba(255,255,255,0.5), transparent 45%), radial-gradient(circle at 90% 100%, rgba(0,0,0,0.15), transparent 45%)' }} />
          <div className="relative grid md:grid-cols-[1fr,320px] items-stretch">
            {/* Copy */}
            <div className="p-6 md:p-10 text-white flex flex-col justify-center">
              <div className="text-[10px] uppercase tracking-widest font-bold text-white/70 mb-2">Category</div>
              <h1 className="text-3xl md:text-5xl font-bold tracking-tight leading-[1.05]">{category.name}</h1>
              <p className="mt-3 text-white/90 text-sm md:text-base max-w-lg">{category.description}</p>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur px-3 py-1.5 rounded-full text-xs font-semibold">
                  <Package className="h-3.5 w-3.5" /> {products.length} live product{products.length === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur px-3 py-1.5 rounded-full text-xs font-semibold">
                  <Store className="h-3.5 w-3.5" /> {sellerCount} manufacturer{sellerCount === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur px-3 py-1.5 rounded-full text-xs font-semibold">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified only
                </span>
              </div>
            </div>
            {/* Product mosaic */}
            {heroImages.length > 0 ? (
              <div className="hidden md:grid grid-cols-2 grid-rows-2 gap-1 p-3">
                {heroImages.map((src, i) => (
                  <div key={i} className={cn('relative overflow-hidden rounded-xl bg-white/20',
                    heroImages.length === 1 && 'col-span-2 row-span-2',
                    heroImages.length === 2 && 'col-span-2',
                    heroImages.length === 3 && i === 0 && 'row-span-2',
                  )}>
                    <Image src={src} alt="" fill sizes="200px" className="object-cover" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="hidden md:flex items-center justify-center p-6 opacity-40">
                <Package className="h-32 w-32 text-white" strokeWidth={1.5} />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="container pb-4">
        <div className="grid grid-cols-3 gap-2 md:gap-3">
          <TrustPill icon={ShieldCheck} label="Verified" sub="Manufacturers KYC'd" />
          <TrustPill icon={IndianRupee} label="GST invoice" sub="On every order" />
          <TrustPill icon={Truck}       label="Pan-India" sub="Doorstep delivery" />
        </div>
      </section>

      {/* Toolbar */}
      <section className="container pb-4">
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="p-3 md:p-4">
            <div className="flex flex-col md:flex-row md:items-center gap-3">
              {/* Search */}
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search this category…"
                  className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>
              {/* Sort */}
              <div className="flex items-center gap-2">
                <label className="text-[11px] font-semibold text-slate-500 hidden md:inline">Sort</label>
                <select value={sort} onChange={(e) => setSort(e.target.value)}
                  className="h-10 rounded-xl border border-slate-200 text-sm px-3 pr-8 bg-white focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100">
                  {SORT_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
                <Button variant="outline" onClick={() => setShowFilters((v) => !v)}
                  className="rounded-xl h-10 md:hidden relative">
                  <SlidersHorizontal className="h-4 w-4" />
                  {activeFilters > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-blue-600 text-white text-[10px] font-bold grid place-items-center">{activeFilters}</span>
                  )}
                </Button>
              </div>
            </div>

            {/* Filter chips — collapsed on mobile behind Filters button */}
            <div className={cn('flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-100',
              !showFilters && 'hidden md:flex')}>
              {/* Gender */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {GENDER_CHIPS.map((g) => (
                  <button key={g} onClick={() => setGender(g)}
                    className={cn('px-3 h-8 rounded-full text-xs font-semibold border transition-colors',
                      gender === g
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-blue-300 hover:text-slate-900')}>{g}</button>
                ))}
              </div>
              <div className="hidden md:block h-6 w-px bg-slate-200 mx-1" />
              {/* Toggles */}
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input type="checkbox" checked={verifiedOnly} onChange={(e) => setVerifiedOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                Verified sellers only
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input type="checkbox" checked={readyOnly} onChange={(e) => setReadyOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500" />
                Ready stock
              </label>
              {activeFilters > 0 && (
                <button onClick={clearFilters}
                  className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900">
                  <X className="h-3 w-3" /> Clear filters
                </button>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Result count */}
      <section className="container pb-3">
        <div className="text-xs font-semibold text-slate-500">
          Showing <span className="text-slate-900">{filtered.length}</span> of {products.length} products
          {query && <> for &ldquo;<span className="text-slate-900">{query}</span>&rdquo;</>}
        </div>
      </section>

      {/* Grid / empty */}
      <section className="container pb-16">
        {filtered.length === 0 ? (
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-12 text-center">
              <Package className="h-10 w-10 mx-auto text-slate-300" />
              <div className="mt-3 text-lg font-bold text-slate-900">
                {products.length === 0 ? 'No live products in this category yet' : 'No matches for your search or filters'}
              </div>
              <div className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {products.length === 0
                  ? 'Manufacturers haven\'t published anything under this category yet. Check back soon or explore other categories.'
                  : 'Try clearing filters or searching for a different term.'}
              </div>
              <div className="mt-4 flex items-center justify-center gap-2">
                {(query || activeFilters > 0) && (
                  <Button variant="outline" className="rounded-xl" onClick={() => { setQuery(''); clearFilters() }}>
                    <X className="h-4 w-4 mr-2" /> Clear all
                  </Button>
                )}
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

      {/* Related categories — horizontal scroll */}
      {siblings.length > 0 && (
        <section className="container pb-10">
          <div className="flex items-end justify-between mb-4">
            <div>
              <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Keep browsing</div>
              <h2 className="text-lg md:text-xl font-bold tracking-tight text-slate-900 mt-0.5">Explore more categories</h2>
            </div>
            <Link href="/#categories" className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="-mx-4 px-4 md:mx-0 md:px-0 overflow-x-auto no-scrollbar">
            <div className="flex gap-3 md:gap-4 pb-2 min-w-max md:min-w-0 md:grid md:grid-cols-4 lg:grid-cols-6 md:gap-4">
              {siblings.map((sib) => {
                const g = gradientFor(sib.slug)
                return (
                <Link
                  key={sib.slug}
                  href={`/categories/${sib.slug}`}
                  className="group relative w-44 md:w-auto shrink-0 rounded-2xl overflow-hidden border border-slate-200 bg-white hover:border-blue-300 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                >
                  {/* Left accent stripe using each category's brand gradient (inline hex, Purge-proof) */}
                  <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: g.vertical }} />
                  <div className="pl-4 pr-3 py-3.5 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl grid place-items-center shrink-0 text-white shadow-sm"
                      style={{ background: g.linear }}>
                      <Package className="h-4 w-4" strokeWidth={2.5} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-slate-900 leading-tight line-clamp-1 group-hover:text-blue-700 transition-colors">{sib.name}</div>
                      <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 group-hover:text-blue-600 transition-colors">
                        Browse <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </div>
                </Link>
              )})}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="border-t border-slate-200 bg-white">
        <div className="container py-12 flex flex-col md:flex-row items-start md:items-center gap-6 md:justify-between">
          <div className="max-w-xl">
            <h3 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">Want to see prices &amp; place bulk orders?</h3>
            <p className="mt-2 text-sm text-slate-600">Sign up as a verified retailer to unlock trade pricing, GST-invoiced delivery, and dedicated support.</p>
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

      {/* Global marketing footer (same as homepage) */}
      <Footer />
    </div>
  )
}

function TrustPill({ icon: Icon, label, sub }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 md:p-4 flex items-center gap-3">
      <div className="h-9 w-9 rounded-xl bg-emerald-50 text-emerald-600 grid place-items-center shrink-0">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <div className="text-xs font-bold text-slate-900 leading-tight">{label}</div>
        <div className="text-[10px] text-slate-500 leading-tight truncate">{sub}</div>
      </div>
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
  // Card links to the public product page (`/p/{slug}`) so it's shareable and
  // works for both anonymous visitors AND signed-in retailers. Signed-in
  // retailers see the full price + "Order in cartons" CTA on that page.
  const productLink = `/p/${p.slug || p.id}`

  const priceBlock = canSeePrice ? (
    <div className="text-lg font-bold text-slate-900">₹{price.toLocaleString('en-IN')}</div>
  ) : (
    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2 py-1 leading-none">
      🔒 Login to see price
    </div>
  )

  return (
    <Link href={productLink} className="group block">
      <div className="rounded-2xl border border-slate-200 bg-white hover:shadow-xl hover:-translate-y-0.5 transition-all overflow-hidden">
        <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
          {img ? (
            <Image src={img} alt={p.name || 'Product'} fill sizes="(min-width:1024px) 25vw, 50vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
          ) : (
            <div className="h-full w-full grid place-items-center text-slate-300"><ImageOff className="h-8 w-8" /></div>
          )}
          {p.sellerVerified && (
            <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-sm">
              <ShieldCheck className="h-3 w-3" /> Verified
            </div>
          )}
          {p.readyStock !== false && (
            <div className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 text-white px-2 py-0.5 text-[10px] font-semibold shadow-sm">
              In stock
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
            {canSeePrice ? 'View & Order' : 'View details'} <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </div>
        </div>
      </div>
    </Link>
  )
}
