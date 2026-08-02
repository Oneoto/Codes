'use client'

/**
 * Storefront Directory client
 * ---------------------------
 * Public discovery grid for every manufacturer on Procur.
 *   1. Sticky top bar (logo + Home / Categories / Login).
 *   2. Dark hero with search + KYC chips.
 *   3. Featured Brands row — admin-pinned sellers with prominent cards.
 *   4. Category pill row — jump filter for shoppers.
 *   5. Main grid — every storefront (respects category + search filters).
 *
 * Data flow:
 *   • SSR delivers featured, page 1 of items, and the static category catalogue.
 *   • Any user interaction (search, category, next page) refetches via /api/store.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Search, ShieldCheck, MapPin, Package, Store, ArrowRight, Loader2, Sparkles,
  Building2, Home, ChevronLeft, ChevronRight, Star, Grid3x3,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 24

export default function StorefrontDirectoryClient({ initialItems, initialTotal, initialFeatured = [], categories = [] }) {
  const [items, setItems]       = useState(initialItems || [])
  const [total, setTotal]       = useState(initialTotal || 0)
  const [q, setQ]               = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage]         = useState(1)
  const [loading, setLoading]   = useState(false)
  const [firstRender, setFirstRender] = useState(true)

  // Debounced fetch when filters change (skip the very first render because
  // SSR already delivered page-1 with no filters).
  useEffect(() => {
    if (firstRender) { setFirstRender(false); return }
    let alive = true
    setLoading(true)
    const t = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
        if (q.trim())  params.set('q', q.trim())
        if (category)  params.set('category', category)
        const r = await fetch(`/api/store?${params}`, { credentials: 'omit' })
        const d = await r.json()
        if (!alive) return
        if (r.ok && d.ok) {
          setItems(d.items || [])
          setTotal(d.total || 0)
        }
      } catch {}
      finally { if (alive) setLoading(false) }
    }, 250)
    return () => { alive = false; clearTimeout(t) }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, category, page])

  const totalPages = Math.max(1, Math.ceil((total || 0) / PAGE_SIZE))
  const isFiltered = q.trim() || category

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Top bar */}
      <header className="sticky top-0 z-40 backdrop-blur bg-white/85 border-b border-slate-200">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <img src="/procur-logo.png" alt="Procur" className="h-8 w-8" />
            <span className="font-bold tracking-tight text-lg text-slate-900 hidden sm:inline">PROCUR</span>
          </Link>
          <nav className="flex items-center gap-1 md:gap-2 text-sm">
            <Link href="/" className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-slate-600 hover:bg-slate-100"><Home className="h-3.5 w-3.5" /> Home</Link>
            <Link href="/categories" className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg text-slate-600 hover:bg-slate-100"><Sparkles className="h-3.5 w-3.5" /> Categories</Link>
            <Button asChild size="sm" className="h-8 rounded-lg bg-orange-500 hover:bg-orange-600">
              <Link href="/login">Login</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
        <div className="absolute inset-0 opacity-30"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(255,183,77,0.15), transparent 50%), radial-gradient(circle at 80% 60%, rgba(56,189,248,0.12), transparent 55%)' }} />
        <div className="container mx-auto px-4 py-10 md:py-14 relative">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ring-1 ring-white/15">
              <Store className="h-3.5 w-3.5 text-orange-400" /> Verified Manufacturers
            </div>
            <h1 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight leading-tight">
              Discover India&rsquo;s best <span className="text-orange-400">footwear factories</span>
            </h1>
            <p className="mt-3 text-slate-300 md:text-lg max-w-2xl">
              Browse public storefronts from B2B footwear manufacturers on Procur &mdash; explore catalogues, book samples and connect directly with factories.
            </p>

            {/* Search */}
            <div className="mt-6 relative max-w-2xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
              <input
                value={q}
                onChange={(e) => { setPage(1); setQ(e.target.value) }}
                placeholder="Search brand, city, or category (e.g. Agra, sports shoes…)"
                className="w-full h-12 md:h-14 pl-12 pr-4 rounded-2xl bg-white text-slate-900 placeholder:text-slate-400 shadow-lg focus:outline-none focus:ring-4 focus:ring-orange-400/40"
              />
              {loading && (
                <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 animate-spin" />
              )}
            </div>

            <div className="mt-4 flex items-center gap-4 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> KYC verified</span>
              <span className="inline-flex items-center gap-1.5"><Package className="h-3.5 w-3.5 text-blue-400" /> Live inventory</span>
              <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 text-orange-400" /> Direct from factory</span>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Brands row */}
      {initialFeatured.length > 0 && !isFiltered && (
        <section className="container mx-auto px-4 pt-8 md:pt-10">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-lg md:text-xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-500 fill-amber-500" /> Featured Brands
            </h2>
            <span className="text-xs text-slate-500">Hand-picked by Procur</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {initialFeatured.slice(0, 6).map((s, idx) => (
              <FeaturedCard key={s.id} s={s} idx={idx} />
            ))}
          </div>
        </section>
      )}

      {/* Category pills */}
      <section className="container mx-auto px-4 pt-8 md:pt-10">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 inline-flex items-center gap-2">
            <Grid3x3 className="h-4 w-4" /> Browse by category
          </h2>
          {category && (
            <button onClick={() => { setCategory(''); setPage(1) }} className="text-xs font-semibold text-blue-700 hover:text-blue-900">Clear</button>
          )}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 no-scrollbar">
          <button
            onClick={() => { setCategory(''); setPage(1) }}
            className={cn('shrink-0 rounded-full px-4 h-9 text-xs font-semibold transition-all ring-1 whitespace-nowrap',
              category === ''
                ? 'bg-slate-900 text-white ring-slate-900'
                : 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-400')}
          >All categories</button>
          {categories.map((c) => {
            const active = category === c.slug
            return (
              <button key={c.slug}
                onClick={() => { setCategory(c.slug); setPage(1) }}
                className={cn('shrink-0 rounded-full px-4 h-9 text-xs font-semibold transition-all ring-1 whitespace-nowrap',
                  active
                    ? 'text-white ring-transparent shadow-md'
                    : 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-400')}
                style={active ? { background: `linear-gradient(90deg, ${accentToHex(c.accent, 0)}, ${accentToHex(c.accent, 1)})` } : undefined}
              >
                {c.name}
              </button>
            )
          })}
        </div>
      </section>

      {/* Directory */}
      <section className="container mx-auto px-4 py-6 md:py-8">
        <div className="flex items-baseline justify-between mb-5">
          <h2 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
            {isFiltered ? 'Filtered results' : 'All storefronts'}
            <span className="ml-2 text-sm font-medium text-slate-500">{total.toLocaleString('en-IN')} listed</span>
          </h2>
          {isFiltered && (
            <button onClick={() => { setQ(''); setCategory(''); setPage(1) }} className="text-xs font-semibold text-blue-700 hover:text-blue-900">Clear filters</button>
          )}
        </div>

        {items.length === 0 && !loading ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-14 text-center">
            <Store className="h-10 w-10 mx-auto text-slate-300" />
            <div className="mt-3 text-lg font-bold text-slate-900">No storefronts match your filters</div>
            <div className="text-sm text-slate-500 mt-1">
              Try broadening your terms or browse <Link href="/categories" className="text-blue-700 font-semibold hover:underline">by category</Link>.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-5">
            {items.map((s, idx) => <StorefrontCard key={s.id} s={s} idx={idx} categories={categories} />)}
          </div>
        )}

        {/* Pagination */}
        {items.length > 0 && totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="rounded-lg">
              <ChevronLeft className="h-4 w-4 mr-1" /> Previous
            </Button>
            <div className="text-sm text-slate-600 px-3">Page <b className="text-slate-900">{page}</b> of <b className="text-slate-900">{totalPages}</b></div>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="rounded-lg">
              Next <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="container mx-auto px-4 py-8 flex flex-col md:flex-row items-center justify-between gap-3 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <img src="/procur-logo.png" alt="Procur" className="h-6 w-6" />
            <span>&copy; {new Date().getFullYear()} Procur. Verified B2B footwear marketplace.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/categories" className="hover:text-slate-900">Categories</Link>
            <Link href="/login" className="hover:text-slate-900">Sign in</Link>
            <Link href="/get-started" className="hover:text-slate-900">Sell on Procur</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

/* -------- Featured card (larger, gradient border, star badge) -------- */
function FeaturedCard({ s, idx }) {
  const initial = (s.name || 'M').trim().charAt(0).toUpperCase()
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.35, delay: (idx % 6) * 0.04 }}
      className="group relative rounded-2xl p-[1.5px] bg-gradient-to-br from-amber-400 via-orange-400 to-pink-500 hover:shadow-xl transition-all"
    >
      <div className="rounded-2xl bg-white overflow-hidden h-full flex flex-col">
        {/* Cover */}
        <div className="relative h-28 bg-gradient-to-br from-slate-900 to-slate-700 overflow-hidden">
          {s.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90 group-hover:scale-105 transition-transform" />
          ) : (
            <div className="absolute inset-0 opacity-40"
              style={{ backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), transparent 60%), radial-gradient(circle at 70% 70%, rgba(255,183,77,0.30), transparent 55%)' }} />
          )}
          <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow">
            <Star className="h-3 w-3 fill-slate-900" /> Featured
          </div>
          {s.verified && (
            <div className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 text-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-emerald-400">
              <ShieldCheck className="h-3 w-3" /> Verified
            </div>
          )}
        </div>
        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-start gap-3 -mt-9 mb-2">
            <div className="h-14 w-14 rounded-xl bg-white ring-4 ring-white shadow-md overflow-hidden shrink-0 grid place-items-center">
              {s.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-orange-500 to-red-500 text-white text-lg font-bold grid place-items-center">{initial}</div>
              )}
            </div>
          </div>
          <h3 className="font-bold text-slate-900 text-base md:text-lg truncate">{s.name}</h3>
          {s.tagline && <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{s.tagline}</p>}
          <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1 min-w-0 truncate"><MapPin className="h-3 w-3 shrink-0" /> <span className="truncate">{s.location}</span></span>
            <span className="inline-flex items-center gap-1"><Package className="h-3 w-3" /> {s.productCount} live</span>
          </div>
          <Button asChild size="sm" className="mt-4 w-full rounded-xl h-9 bg-gradient-to-r from-slate-900 to-slate-800 hover:from-slate-800 hover:to-slate-900">
            <Link href={`/store/${s.slug}`}>
              Visit Storefront <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Link>
          </Button>
        </div>
      </div>
    </motion.div>
  )
}

/* -------- Regular directory card -------- */
function StorefrontCard({ s, idx, categories }) {
  const initial = (s.name || 'M').trim().charAt(0).toUpperCase()
  const catNames = (s.categories || [])
    .map((slug) => categories.find((c) => c.slug === slug)?.name)
    .filter(Boolean)
    .slice(0, 2)
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.35, delay: (idx % 8) * 0.03 }}
      className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-lg hover:border-slate-300 transition-all"
    >
      <div className="relative h-24 md:h-28 bg-gradient-to-br from-slate-900 to-slate-700 overflow-hidden">
        {s.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90 group-hover:scale-105 transition-transform" />
        ) : (
          <div className="absolute inset-0 opacity-40"
            style={{ backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), transparent 60%), radial-gradient(circle at 70% 70%, rgba(255,183,77,0.22), transparent 55%)' }} />
        )}
        {s.featured && (
          <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow">
            <Star className="h-3 w-3 fill-slate-900" /> Featured
          </div>
        )}
        {s.verified && (
          <div className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-emerald-500 text-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-emerald-400">
            <ShieldCheck className="h-3 w-3" /> Verified
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start gap-3 -mt-8 mb-2">
          <div className="h-14 w-14 rounded-xl bg-white ring-4 ring-white shadow-md overflow-hidden shrink-0 grid place-items-center">
            {s.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.logoUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-orange-500 to-red-500 text-white text-lg font-bold grid place-items-center">{initial}</div>
            )}
          </div>
        </div>
        <h3 className="font-bold text-slate-900 text-base md:text-lg truncate">{s.name}</h3>
        {s.tagline && (<p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{s.tagline}</p>)}
        <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1 min-w-0 truncate"><MapPin className="h-3 w-3 shrink-0" /> <span className="truncate">{s.location}</span></span>
          <span className="inline-flex items-center gap-1"><Package className="h-3 w-3" /> {s.productCount} live</span>
        </div>
        {catNames.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {catNames.map((n) => (
              <span key={n} className="text-[10px] font-semibold text-slate-600 bg-slate-100 rounded-full px-2 py-0.5">{n}</span>
            ))}
          </div>
        )}
        <Button asChild size="sm" className="mt-4 w-full rounded-xl h-9 bg-slate-900 hover:bg-slate-800">
          <Link href={`/store/${s.slug}`}>
            Visit Storefront <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Link>
        </Button>
      </div>
    </motion.div>
  )
}

/**
 * Extract the two colour stops from a Tailwind `from-x to-y` accent string so
 * we can inline them on active category pills. Tailwind's JIT purges
 * dynamically-composed classes so we go straight to hex.
 */
const TW_COLOR_HEX = {
  'blue-500': '#3b82f6',   'cyan-500':   '#06b6d4',
  'indigo-500': '#6366f1', 'purple-500': '#a855f7',
  'slate-700': '#334155',  'slate-900':  '#0f172a',
  'amber-500': '#f59e0b',  'orange-500': '#f97316',
  'yellow-500': '#eab308', 'sky-500':    '#0ea5e9',
  'yellow-600': '#ca8a04', 'yellow-800': '#854d0e',
  'red-500': '#ef4444',    'orange-600': '#ea580c',
  'teal-500': '#14b8a6',   'emerald-500':'#10b981',
  'pink-500': '#ec4899',   'rose-500':   '#f43f5e',
}
function accentToHex(accent = '', pos = 0) {
  const m = String(accent).match(/from-([a-z]+-\d+).*to-([a-z]+-\d+)/)
  if (!m) return pos === 0 ? '#0f172a' : '#334155'
  const key = pos === 0 ? m[1] : m[2]
  return TW_COLOR_HEX[key] || (pos === 0 ? '#0f172a' : '#334155')
}
