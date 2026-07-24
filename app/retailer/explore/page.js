'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Heart, FileText, SlidersHorizontal, ChevronDown, ArrowUpDown, Package } from 'lucide-react'
import SearchBar from '@/components/marketplace/SearchBar'
import FilterSidebar from '@/components/marketplace/FilterSidebar'
import FilterChips from '@/components/marketplace/FilterChips'
import ProductCard, { ProductCardSkeleton } from '@/components/marketplace/ProductCard'
import CompareBar from '@/components/marketplace/CompareBar'
import EmptyState from '@/components/dashboard/EmptyState'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { PRODUCTS, FILTER_OPTIONS } from '@/lib/data/products'
import { motion } from 'framer-motion'

const SORTS = [
  { key: 'recommended', label: 'Recommended' },
  { key: 'newest', label: 'Newest' },
  { key: 'price-asc', label: 'Lowest Price' },
  { key: 'rating-desc', label: 'Highest Rating' },
  { key: 'dispatch-fast', label: 'Fastest Dispatch' },
  { key: 'best-selling', label: 'Best Selling' },
  { key: 'moq-asc', label: 'MOQ Low to High' },
]
const PAGE_SIZE = 12

export default function ExploreProductsPage() {
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({})
  const [sort, setSort] = useState('recommended')
  const [compare, setCompare] = useState([])
  const [saved, setSaved] = useState([])
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [showFilters, setShowFilters] = useState(false)
  const [recentlyViewed, setRecentlyViewed] = useState([])
  const [allProducts, setAllProducts] = useState(PRODUCTS)

  // Merge live products from DB with mock catalog
  useEffect(() => {
    let alive = true
    fetch('/api/products').then((r) => r.json()).then((data) => {
      if (!alive || !data?.ok) return
      const live = Array.isArray(data.products) ? data.products : []
      if (live.length > 0) {
        // Normalise live products to the same shape mock uses
        const normalised = live.map((p) => ({
          ...p,
          image: p.images?.[0] || '/placeholder.png',
          dispatch: p.dispatch || 'Within 3 days',
          rating: p.rating || '4.5',
          reviews: p.reviews || 0,
          sold: p.sold || 0,
          readyStock: p.readyStock ?? true,
          verified: p.verified ?? true,
          moq: p.moq || 5,
        }))
        setAllProducts([...normalised, ...PRODUCTS])
      }
    }).catch(() => {})
    return () => { alive = false }
  }, [])

  useEffect(() => {
    try { setRecentlyViewed(JSON.parse(localStorage.getItem('procur.recently-viewed') || '[]')) } catch {}
  }, [])

  const filtered = useMemo(() => {
    let out = allProducts
    const q = query.toLowerCase().trim()
    if (q) {
      out = out.filter((p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.id || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.manufacturer?.name || '').toLowerCase().includes(q) ||
        (p.material || '').toLowerCase().includes(q))
    }
    if (filters.categories?.length) out = out.filter((p) => filters.categories.includes(p.category))
    if (filters.manufacturers?.length) out = out.filter((p) => filters.manufacturers.includes(p.manufacturer?.name))
    if (filters.states?.length) out = out.filter((p) => filters.states.includes(p.state))
    if (filters.materials?.length) out = out.filter((p) => filters.materials.includes(p.material))
    if (filters.colors?.length) out = out.filter((p) => Array.isArray(p.colors) && p.colors.some((c) => filters.colors.includes(c)))
    if (filters.sizes?.length) out = out.filter((p) => Array.isArray(p.sizes) && p.sizes.some((s) => filters.sizes.includes(s)))
    if (filters.genders?.length) out = out.filter((p) => filters.genders.includes(p.gender))
    if (filters.dispatch?.length) out = out.filter((p) => filters.dispatch.includes(p.dispatch))
    if (filters.moqMax) out = out.filter((p) => (p.moq ?? 0) <= filters.moqMax)
    if (filters.priceMin) out = out.filter((p) => (p.price ?? p.retailerPrice ?? p.mrp ?? 0) >= filters.priceMin)
    if (filters.priceMax) out = out.filter((p) => (p.price ?? p.retailerPrice ?? p.mrp ?? 0) <= filters.priceMax)
    if (filters.readyStock) out = out.filter((p) => p.readyStock)
    if (filters.verified) out = out.filter((p) => p.verified)
    if (filters.minRating) out = out.filter((p) => +p.rating >= filters.minRating)

    switch (sort) {
      case 'newest':       out = [...out].sort((a, b) => b.createdAt - a.createdAt); break
      case 'price-asc':    out = [...out].sort((a, b) => a.price - b.price); break
      case 'rating-desc':  out = [...out].sort((a, b) => +b.rating - +a.rating); break
      case 'dispatch-fast':out = [...out].sort((a, b) => a.dispatch.localeCompare(b.dispatch)); break
      case 'best-selling': out = [...out].sort((a, b) => b.sold - a.sold); break
      case 'moq-asc':      out = [...out].sort((a, b) => a.moq - b.moq); break
      default: break
    }
    return out
  }, [query, filters, sort, allProducts])

  const counts = useMemo(() => {
    const c = { categories: {} }
    allProducts.forEach((p) => { c.categories[p.category] = (c.categories[p.category] || 0) + 1 })
    return c
  }, [allProducts])

  // Infinite scroll sentinel
  const sentinelRef = useRef(null)
  useEffect(() => {
    const el = sentinelRef.current
    if (!el) return
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setVisible((v) => Math.min(v + PAGE_SIZE, filtered.length))
    }, { rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [filtered.length])

  useEffect(() => { setVisible(PAGE_SIZE) }, [query, filters, sort])

  function toggleCompare(p) {
    setCompare((c) => c.find((x) => x.id === p.id) ? c.filter((x) => x.id !== p.id) : c.length >= 4 ? c : [...c, p])
  }
  function toggleSave(p) {
    setSaved((s) => s.includes(p.id) ? s.filter((x) => x !== p.id) : [...s, p.id])
  }
  function clearFilters() { setFilters({}) }

  const currentSort = SORTS.find((s) => s.key === sort)

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Explore Products</h1>
          <p className="mt-1 text-sm text-slate-500">Browse wholesale footwear from verified manufacturers across India.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="rounded-xl h-9">
            <Link href="/retailer/wishlist"><Heart className="h-3.5 w-3.5 mr-1.5" /> Saved{saved.length ? ` (${saved.length})` : ''}</Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="rounded-xl h-9">
            <Link href="/retailer/rfqs"><FileText className="h-3.5 w-3.5 mr-1.5" /> RFQs</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowFilters((v) => !v)} className="lg:hidden rounded-xl h-9">
            <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" /> Filters
          </Button>
        </div>
      </div>

      {/* Search */}
      <SearchBar value={query} onChange={setQuery} />

      {/* Body: filters + grid */}
      <div className="flex flex-col lg:flex-row gap-5">
        <div className={showFilters ? 'block' : 'hidden lg:block'}>
          <FilterSidebar filters={filters} setFilters={setFilters} counts={counts} options={FILTER_OPTIONS} onClear={clearFilters} />
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <div className="text-sm text-slate-600">
              <span className="font-semibold text-slate-900">{filtered.length}</span> products
              {query && <> for &ldquo;<span className="font-semibold text-slate-900">{query}</span>&rdquo;</>}
            </div>
            <div className="flex items-center gap-2">
              <FilterChips filters={filters} setFilters={setFilters} onClear={clearFilters} />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="rounded-lg h-9"><ArrowUpDown className="h-3.5 w-3.5 mr-1.5" /> {currentSort?.label}<ChevronDown className="h-3 w-3 ml-1" /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Sort by</DropdownMenuLabel><DropdownMenuSeparator />
                  {SORTS.map((s) => <DropdownMenuItem key={s.key} onClick={() => setSort(s.key)}>{s.label}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Grid or empty */}
          {filtered.length === 0 ? (
            <EmptyState icon={Package} title="No products found" description="Try clearing some filters or changing your search." cta={<Button onClick={clearFilters} className="rounded-xl">Reset filters</Button>} />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                {filtered.slice(0, visible).map((p, i) => (
                  <ProductCard key={p.id} product={p} index={i}
                    saved={saved.includes(p.id)} onToggleSave={toggleSave}
                    compareOn={!!compare.find((x) => x.id === p.id)} onToggleCompare={toggleCompare} />
                ))}
              </div>

              {visible < filtered.length && (
                <>
                  <div ref={sentinelRef} className="h-1" />
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                    {Array.from({ length: Math.min(4, filtered.length - visible) }).map((_, i) => <ProductCardSkeleton key={i} />)}
                  </div>
                  <div className="text-center">
                    <Button variant="outline" onClick={() => setVisible((v) => Math.min(v + PAGE_SIZE, filtered.length))} className="rounded-xl">Load more products</Button>
                  </div>
                </>
              )}
            </>
          )}

          {/* Recently viewed */}
          {recentlyViewed.length > 0 && (
            <section className="mt-8">
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-3">Recently Viewed</h2>
              <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
                {recentlyViewed.map((p) => (<div key={p.id} className="min-w-[220px]"><ProductCard product={p} /></div>))}
              </div>
            </section>
          )}

          {/* Recommended */}
          <section className="mt-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">Recommended for You</h2>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">AI Picks</span>
            </div>
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
              {[...allProducts].sort(() => 0.5).slice(0, 8).map((p, i) => (
                <div key={p.id + '-rec'} className="min-w-[260px] max-w-[260px]">
                  <ProductCard product={p} index={i}
                    saved={saved.includes(p.id)} onToggleSave={toggleSave}
                    compareOn={!!compare.find((x) => x.id === p.id)} onToggleCompare={toggleCompare} />
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Compare bar */}
      <CompareBar items={compare} onRemove={(p) => setCompare((c) => c.filter((x) => x.id !== p.id))} onClear={() => setCompare([])} onOpen={() => alert(`Compare drawer for ${compare.length} products — to be built in Sprint 2.2`)} />
    </div>
  )
}
