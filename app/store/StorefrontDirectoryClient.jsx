'use client'

/**
 * Storefront Directory client (redesigned)
 * ----------------------------------------
 * A premium marketplace-style landing for public storefronts.
 *
 * Sections (top→bottom):
 *   1. Bright hero with animated gradient orbs, big search, stats strip.
 *   2. Trust bar (Verified · Direct-from-factory · Sample-friendly · Fair pricing).
 *   3. Featured Brands rail — hand-picked, gradient-bordered cards.
 *   4. Category strip — icon-driven pills using each category's brand gradient.
 *   5. Main grid — every storefront (respects category + search filters).
 *
 * The parent server component wraps this with the site-wide <Header /> +
 * <Footer />, so this file focuses purely on the marketplace canvas.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Search, ShieldCheck, MapPin, Package, Store, ArrowRight, Loader2, Sparkles,
  Building2, ChevronLeft, ChevronRight, Star, Grid3x3, Award, Zap, HandCoins,
  Users2, BadgeCheck, Factory,
  Zap as SneakerIcon, Briefcase, GraduationCap, Waves, Wind, HardHat, Mountain, Baby, Heart, Footprints,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 24

/* --------- Category icon + colour lookup (JIT-purge safe hex values) --------- */
const CATEGORY_ICON = {
  'sports-shoes':    SneakerIcon,
  'casual-shoes':    Footprints,
  'formal-shoes':    Briefcase,
  'school-shoes':    GraduationCap,
  'sandals':         Waves,
  'slippers':        Wind,
  'safety-shoes':    HardHat,
  'boots':           Mountain,
  'kids-footwear':   Baby,
  'womens-footwear': Heart,
}
const CATEGORY_HEX = {
  'sports-shoes':    ['#3b82f6', '#06b6d4'],
  'casual-shoes':    ['#6366f1', '#a855f7'],
  'formal-shoes':    ['#334155', '#0f172a'],
  'school-shoes':    ['#f59e0b', '#f97316'],
  'sandals':         ['#eab308', '#f59e0b'],
  'slippers':        ['#0ea5e9', '#3b82f6'],
  'safety-shoes':    ['#ca8a04', '#854d0e'],
  'boots':           ['#ef4444', '#ea580c'],
  'kids-footwear':   ['#14b8a6', '#10b981'],
  'womens-footwear': ['#ec4899', '#f43f5e'],
}
function catColors(slug) {
  return CATEGORY_HEX[slug] || ['#0f172a', '#334155']
}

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

  // Rough estimated stats for the hero strip (derived, cheap).
  const stats = useMemo(() => {
    const cities = new Set(items.map((i) => (i.location || '').split(',')[0].trim()).filter(Boolean))
    const catsCovered = new Set(items.flatMap((i) => i.categories || []))
    return {
      brands: initialTotal || 0,
      cities: cities.size || 0,
      categories: catsCovered.size || 0,
    }
     // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTotal])

  return (
    <main className="min-h-screen bg-white">
      {/* Spacer so the fixed marketing header doesn't hide the hero. */}
      <div className="h-20 md:h-24" aria-hidden />

      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white">
        {/* Animated gradient orbs */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-orange-300/40 blur-3xl animate-pulse" />
          <div className="absolute top-20 right-0 h-80 w-80 rounded-full bg-sky-300/30 blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
          <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-pink-300/25 blur-3xl animate-pulse" style={{ animationDelay: '4s' }} />
        </div>

        <div className="container mx-auto px-4 pt-10 md:pt-14 pb-12 md:pb-16 relative">
          <div className="mx-auto max-w-4xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-full bg-white/70 backdrop-blur px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ring-1 ring-slate-200 shadow-sm text-slate-700"
            >
              <Sparkles className="h-3.5 w-3.5 text-orange-500" />
              India&rsquo;s premier B2B footwear directory
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="mt-4 text-4xl md:text-6xl font-bold tracking-tight text-slate-900 leading-[1.05]"
            >
              Meet the factories.{' '}
              <span className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 bg-clip-text text-transparent">Own the margin.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.15 }}
              className="mt-4 text-slate-600 md:text-lg max-w-2xl mx-auto"
            >
              Every storefront on Procur is a real manufacturer with real inventory.
              Browse catalogues, request samples, and buy direct &mdash; no middlemen, no markups.
            </motion.p>

            {/* Search */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-8 relative max-w-2xl mx-auto"
            >
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-orange-400 via-pink-500 to-purple-500 blur-lg opacity-20" />
              <div className="relative flex items-center bg-white rounded-2xl shadow-xl ring-1 ring-slate-200">
                <Search className="ml-4 h-5 w-5 text-slate-400 shrink-0" />
                <input
                  value={q}
                  onChange={(e) => { setPage(1); setQ(e.target.value) }}
                  placeholder="Search brand, city, or category…"
                  className="flex-1 h-14 md:h-16 px-3 md:px-4 bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none text-base md:text-lg"
                />
                {loading && <Loader2 className="mr-3 h-5 w-5 text-slate-400 animate-spin shrink-0" />}
                <Button className="mr-2 h-11 rounded-xl bg-slate-900 hover:bg-slate-800 px-5 shrink-0 hidden sm:inline-flex">
                  Search
                </Button>
              </div>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="mt-10 grid grid-cols-3 gap-3 md:gap-8 max-w-2xl mx-auto"
            >
              <Stat value={stats.brands}     label="Manufacturers" />
              <Stat value={categories.length} label="Categories" />
              <Stat value={initialFeatured.length} label="Featured" accent />
            </motion.div>
          </div>
        </div>
      </section>

      {/* ============ TRUST BAR ============ */}
      <section className="border-y border-slate-200 bg-white">
        <div className="container mx-auto px-4 py-5 md:py-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            <TrustPill icon={ShieldCheck} title="Verified sellers" body="KYC-cleared GST & PAN"     tone="emerald" />
            <TrustPill icon={Factory}     title="Direct-from-factory" body="Skip the wholesaler tax" tone="orange" />
            <TrustPill icon={BadgeCheck}  title="Sample-friendly"   body="Book samples before bulk" tone="blue"    />
            <TrustPill icon={HandCoins}   title="Fair B2B pricing"  body="Wholesale rates, no min. order" tone="purple" />
          </div>
        </div>
      </section>

      {/* ============ FEATURED BRANDS ============ */}
      {initialFeatured.length > 0 && !isFiltered && (
        <section className="container mx-auto px-4 pt-12 md:pt-16">
          <div className="flex items-end justify-between mb-6">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-800 ring-1 ring-amber-200">
                <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> Hand-picked
              </div>
              <h2 className="mt-2 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Featured Brands</h2>
              <p className="text-sm text-slate-500 mt-1">Manufacturers we vouch for &mdash; live catalogues, verified paperwork.</p>
            </div>
            {initialFeatured.length > 3 && (
              <span className="hidden md:block text-xs text-slate-500">Scroll to explore &rarr;</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {initialFeatured.slice(0, 6).map((s, idx) => (
              <FeaturedCard key={s.id} s={s} idx={idx} categories={categories} />
            ))}
          </div>
        </section>
      )}

      {/* ============ CATEGORY STRIP ============ */}
      <section className="container mx-auto px-4 pt-12 md:pt-16">
        <div className="flex items-baseline justify-between mb-5">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
              <Grid3x3 className="h-5 w-5 md:h-6 md:w-6 text-slate-400" /> Browse by category
            </h2>
            <p className="text-sm text-slate-500 mt-1">Filter storefronts by the products they specialise in.</p>
          </div>
          {category && (
            <button onClick={() => { setCategory(''); setPage(1) }} className="text-xs font-semibold text-blue-700 hover:text-blue-900">Clear</button>
          )}
        </div>

        {/* Full grid on desktop, horizontal scroll on mobile */}
        <div className="hidden md:grid grid-cols-6 lg:grid-cols-10 gap-3">
          <CategoryTile active={category === ''}
            label="All" hex={['#0f172a', '#334155']}
            onClick={() => { setCategory(''); setPage(1) }}
            Icon={Sparkles}
          />
          {categories.map((c) => {
            const Icon = CATEGORY_ICON[c.slug] || Package
            return (
              <CategoryTile key={c.slug}
                active={category === c.slug}
                label={c.name}
                hex={catColors(c.slug)}
                onClick={() => { setCategory(c.slug); setPage(1) }}
                Icon={Icon}
              />
            )
          })}
        </div>
        <div className="md:hidden flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 no-scrollbar">
          <CategoryPill active={category === ''} label="All" hex={['#0f172a', '#334155']}
            onClick={() => { setCategory(''); setPage(1) }} />
          {categories.map((c) => (
            <CategoryPill key={c.slug} active={category === c.slug} label={c.name} hex={catColors(c.slug)}
              onClick={() => { setCategory(c.slug); setPage(1) }} />
          ))}
        </div>
      </section>

      {/* ============ MAIN DIRECTORY GRID ============ */}
      <section className="container mx-auto px-4 py-10 md:py-14">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            {isFiltered ? 'Filtered results' : 'All storefronts'}
            <span className="ml-3 text-sm font-medium text-slate-500">{total.toLocaleString('en-IN')} listed</span>
          </h2>
          {isFiltered && (
            <button onClick={() => { setQ(''); setCategory(''); setPage(1) }} className="text-xs font-semibold text-blue-700 hover:text-blue-900">Clear filters</button>
          )}
        </div>

        {items.length === 0 && !loading ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 p-14 text-center">
            <Store className="h-12 w-12 mx-auto text-slate-300" />
            <div className="mt-4 text-xl font-bold text-slate-900">No storefronts match your filters</div>
            <div className="text-sm text-slate-500 mt-1.5">
              Try broadening your terms, or explore by <Link href="/categories" className="text-blue-700 font-semibold hover:underline">category catalogue</Link>.
            </div>
            <Button className="mt-5 rounded-xl bg-slate-900 hover:bg-slate-800" onClick={() => { setQ(''); setCategory(''); setPage(1) }}>
              Show every storefront
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
            {items.map((s, idx) => <StorefrontCard key={s.id} s={s} idx={idx} categories={categories} />)}
          </div>
        )}

        {/* Pagination */}
        {items.length > 0 && totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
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

      {/* ============ CTA STRIP (before footer) ============ */}
      <section className="border-t border-slate-200 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white">
        <div className="container mx-auto px-4 py-12 md:py-16">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest ring-1 ring-white/15">
                <Building2 className="h-3.5 w-3.5 text-orange-400" /> Are you a manufacturer?
              </div>
              <h3 className="mt-3 text-2xl md:text-3xl font-bold tracking-tight">Launch your own Procur storefront in minutes.</h3>
              <p className="mt-2 text-slate-300">Free listing, KYC-verified badge, QR poster, and analytics baked in. Retailers across India are waiting.</p>
            </div>
            <div className="flex items-center gap-3">
              <Button asChild size="lg" className="rounded-xl bg-orange-500 hover:bg-orange-600 h-12">
                <Link href="/get-started">
                  Start selling <ArrowRight className="h-4 w-4 ml-1.5" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-xl h-12 bg-transparent border-white/25 text-white hover:bg-white/10 hover:text-white">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

/* ------------------------------ Sub-components ------------------------------ */

function Stat({ value, label, accent = false }) {
  return (
    <div className="text-center">
      <div className={cn('text-3xl md:text-4xl font-bold tracking-tight tabular-nums',
        accent ? 'text-amber-500' : 'text-slate-900')}>
        {value}
      </div>
      <div className="text-[11px] md:text-xs uppercase font-semibold tracking-widest text-slate-500 mt-0.5">{label}</div>
    </div>
  )
}

function TrustPill({ icon: Icon, title, body, tone }) {
  const toneCls = {
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    orange:  'bg-orange-50 text-orange-700 ring-orange-200',
    blue:    'bg-blue-50 text-blue-700 ring-blue-200',
    purple:  'bg-purple-50 text-purple-700 ring-purple-200',
  }[tone] || 'bg-slate-50 text-slate-700 ring-slate-200'
  return (
    <div className="flex items-center gap-3">
      <div className={cn('h-10 w-10 rounded-xl grid place-items-center ring-1 shrink-0', toneCls)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-sm font-bold text-slate-900 truncate">{title}</div>
        <div className="text-[11px] text-slate-500 truncate">{body}</div>
      </div>
    </div>
  )
}

function CategoryTile({ active, label, hex, onClick, Icon }) {
  return (
    <button
      onClick={onClick}
      className={cn('group relative rounded-2xl h-24 overflow-hidden ring-1 transition-all',
        active ? 'ring-transparent shadow-lg scale-[1.02]' : 'ring-slate-200 bg-white hover:ring-slate-400 hover:shadow-md')}
      style={active ? { background: `linear-gradient(135deg, ${hex[0]}, ${hex[1]})` } : undefined}
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-2">
        <Icon className={cn('h-6 w-6 transition-transform group-hover:scale-110',
          active ? 'text-white' : 'text-slate-700')} />
        <div className={cn('text-[11px] font-semibold text-center leading-tight',
          active ? 'text-white' : 'text-slate-800')}>
          {label}
        </div>
      </div>
      {!active && (
        <div className="absolute inset-x-0 bottom-0 h-1 opacity-70"
          style={{ background: `linear-gradient(90deg, ${hex[0]}, ${hex[1]})` }} />
      )}
    </button>
  )
}

function CategoryPill({ active, label, hex, onClick }) {
  return (
    <button
      onClick={onClick}
      className={cn('shrink-0 rounded-full px-4 h-9 text-xs font-semibold transition-all ring-1 whitespace-nowrap',
        active ? 'text-white ring-transparent shadow-md' : 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-400')}
      style={active ? { background: `linear-gradient(90deg, ${hex[0]}, ${hex[1]})` } : undefined}
    >{label}</button>
  )
}

/* -------- Featured card (larger, gradient border, star badge) -------- */
function FeaturedCard({ s, idx, categories }) {
  const initial = (s.name || 'M').trim().charAt(0).toUpperCase()
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4, delay: (idx % 6) * 0.05 }}
      className="group relative rounded-2xl p-[1.5px] bg-gradient-to-br from-amber-400 via-orange-500 to-pink-500 hover:shadow-2xl hover:-translate-y-0.5 transition-all"
    >
      <div className="rounded-2xl bg-white overflow-hidden h-full flex flex-col">
        {/* Cover */}
        <div className="relative h-32 md:h-36 bg-gradient-to-br from-slate-900 to-slate-700 overflow-hidden">
          {s.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500" />
          ) : (
            <div className="absolute inset-0 opacity-70"
              style={{ backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.18), transparent 60%), radial-gradient(circle at 70% 70%, rgba(255,183,77,0.35), transparent 55%), linear-gradient(135deg, #f59e0b, #ec4899)' }} />
          )}
          <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-900 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow ring-1 ring-amber-500/40">
            <Star className="h-3 w-3 fill-slate-900" /> Featured
          </div>
          {s.verified && (
            <div className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 text-emerald-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider ring-1 ring-emerald-200 shadow-sm">
              <ShieldCheck className="h-3 w-3" /> Verified
            </div>
          )}
        </div>
        <div className="p-5 flex-1 flex flex-col">
          <div className="flex items-start gap-3 -mt-11 mb-3">
            <div className="h-16 w-16 rounded-2xl bg-white ring-4 ring-white shadow-lg overflow-hidden shrink-0 grid place-items-center">
              {s.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.logoUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full bg-gradient-to-br from-orange-500 to-red-500 text-white text-xl font-bold grid place-items-center">{initial}</div>
              )}
            </div>
          </div>
          <h3 className="font-bold text-slate-900 text-lg md:text-xl truncate">{s.name}</h3>
          {s.tagline && <p className="text-sm text-slate-600 mt-1 line-clamp-2">{s.tagline}</p>}
          <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 min-w-0 truncate"><MapPin className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{s.location}</span></span>
            <span className="inline-flex items-center gap-1"><Package className="h-3.5 w-3.5" /> {s.productCount} live</span>
          </div>
          <Button asChild size="sm" className="mt-5 w-full rounded-xl h-10 bg-gradient-to-r from-slate-900 to-slate-800 hover:from-slate-800 hover:to-slate-900">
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
      className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:shadow-xl hover:-translate-y-0.5 hover:border-slate-300 transition-all"
    >
      <div className="relative h-28 md:h-32 bg-gradient-to-br from-slate-900 to-slate-700 overflow-hidden">
        {s.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s.coverUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500" />
        ) : (
          <div className="absolute inset-0 opacity-50"
            style={{ backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.15), transparent 60%), radial-gradient(circle at 70% 70%, rgba(255,183,77,0.22), transparent 55%)' }} />
        )}
        {s.featured && (
          <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow">
            <Star className="h-3 w-3 fill-slate-900" /> Featured
          </div>
        )}
        {s.verified && (
          <div className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 text-emerald-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ring-1 ring-emerald-200 shadow-sm">
            <ShieldCheck className="h-3 w-3" /> Verified
          </div>
        )}
      </div>
      <div className="p-4">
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
        <Button asChild size="sm" className="mt-4 w-full rounded-xl h-9 bg-slate-900 hover:bg-slate-800 group-hover:bg-orange-500 transition-colors">
          <Link href={`/store/${s.slug}`}>
            Visit Storefront <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Link>
        </Button>
      </div>
    </motion.div>
  )
}
