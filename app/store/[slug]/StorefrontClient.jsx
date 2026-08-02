'use client'

/**
 * Public storefront — redesigned client presentation layer.
 * ---------------------------------------------------------
 * Modern, premium look for `/store/[slug]`. Feels like a real branded
 * storefront rather than an admin page.
 *
 * Sections top→bottom:
 *   1. Cover-image hero with dark overlay + floating logo card + share bar.
 *   2. Highlight strip (Verified · Location · Live products · Established year).
 *   3. About the brand (optional, only when copy present).
 *   4. Sticky product toolbar (search + category pills).
 *   5. Product grid (locked-price aware, cinematic cards).
 *   6. Bright CTA banner "Want to order from …?" before site-wide footer.
 *
 * The site-wide <Header /> + <Footer /> are wired in the parent server page
 * — this component focuses on the storefront canvas only.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  ShieldCheck, MapPin, Store, Search, Share2, ArrowRight, Package, Star,
  BadgeCheck, Copy, CheckCircle2, Sparkles, ImageOff, Building2, Lock,
  Factory, CalendarDays, Award,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import WhatsAppShareButton from '@/components/share/WhatsAppShareButton'

export default function StorefrontClient({ seller, products, canSeePrice = false }) {
  const [query, setQuery]       = useState('')
  const [category, setCategory] = useState('all')
  const [copied, setCopied]     = useState(false)

  const categories = useMemo(() => {
    const set = new Set()
    products.forEach((p) => { if (p.category) set.add(p.category) })
    return ['all', ...Array.from(set).sort()]
  }, [products])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => {
      if (category !== 'all' && p.category !== category) return false
      if (!q) return true
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      )
    })
  }, [products, query, category])

  const totalLive = products.length
  const memberSinceYear = useMemo(() => {
    if (!seller.memberSince) return null
    try { return new Date(seller.memberSince).getFullYear() } catch { return null }
  }, [seller.memberSince])

  // Deferred to after mount so SSR and first CSR render match — otherwise the
  // `wa.me` link's ?text param would encode a different href on each side and
  // trip a hydration mismatch on Next.js 15.
  const [shareUrl, setShareUrl] = useState('')
  useEffect(() => { setShareUrl(window.location.href) }, [])

  // Fire-and-forget storefront analytics ping. Fires exactly once per mount.
  // We detect ?src=qr → count as a QR scan instead of a plain view.
  useEffect(() => {
    if (!seller?.slug) return
    let cancelled = false
    const params = new URLSearchParams(window.location.search)
    const kind = params.get('src') === 'qr' ? 'scan' : 'view'
    // Poster tag from the printed QR code (e.g. ?pt=shop-delhi). Kept as-is
    // on the client; the server normalises it once before recording.
    const posterTag = params.get('pt') || null
    // Sessionstore key is scoped by poster tag too so a visitor arriving from
    // two different physical posters in one session gets both counted.
    const key = `procur.st.${seller.slug}.${kind}.${posterTag || 'none'}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    fetch(`/api/store/${encodeURIComponent(seller.slug)}/track`, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, posterTag }),
      keepalive: true,
    }).catch(() => { if (!cancelled) sessionStorage.removeItem(key) })
    return () => { cancelled = true }
  }, [seller?.slug])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  async function nativeShare() {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${seller.name} on Procur`,
          text: `Check out ${seller.name}'s catalogue on Procur`,
          url: shareUrl,
        })
      } catch {}
    } else {
      copyLink()
    }
  }

  return (
    <main className="min-h-screen bg-white">
      {/* Spacer so fixed marketing header doesn't cover the hero. */}
      <div className="h-20 md:h-24" aria-hidden />

      {/* ==================== HERO (cover + identity) ==================== */}
      <section className="relative">
        {/* Cover */}
        <div className="relative h-52 md:h-80 lg:h-[22rem] w-full overflow-hidden">
          {seller.coverUrl ? (
            <>
              <Image
                src={seller.coverUrl}
                alt={`${seller.name} storefront cover`}
                fill priority sizes="100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-slate-900/40 via-slate-900/30 to-slate-900/70" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
              <div className="absolute inset-0 opacity-40"
                style={{ backgroundImage:
                  'radial-gradient(circle at 15% 20%, rgba(255,183,77,0.35), transparent 45%),' +
                  'radial-gradient(circle at 85% 80%, rgba(56,189,248,0.28), transparent 50%),' +
                  'radial-gradient(circle at 60% 30%, rgba(236,72,153,0.25), transparent 55%)' }} />
            </div>
          )}

          {/* Share bar — top-right of the cover */}
          <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
            <WhatsAppShareButton
              url={shareUrl}
              message={`Check out ${seller.name} on Procur — verified B2B footwear manufacturer.`}
              label="WhatsApp"
              size="sm"
              className="h-9 hidden sm:inline-flex bg-white/95 hover:bg-white text-slate-900"
            />
            <Button onClick={nativeShare} variant="secondary" size="sm"
              className="h-9 hidden md:inline-flex bg-white/95 hover:bg-white text-slate-900 rounded-lg">
              <Share2 className="h-3.5 w-3.5 mr-1.5" /> Share
            </Button>
            <Button onClick={copyLink} size="sm"
              className="h-9 rounded-lg bg-white/95 hover:bg-white text-slate-900">
              {copied
                ? <><CheckCircle2 className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> Copied!</>
                : <><Copy className="h-3.5 w-3.5 mr-1.5" /> Copy link</>}
            </Button>
          </div>
        </div>

        {/* Identity card — overlaps the cover */}
        <div className="container relative -mt-20 md:-mt-28 pb-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="rounded-3xl bg-white shadow-xl ring-1 ring-slate-200/70 p-5 md:p-7"
          >
            <div className="flex flex-col md:flex-row md:items-end gap-5 md:gap-6">
              {/* Logo */}
              <div className="h-24 w-24 md:h-28 md:w-28 rounded-2xl bg-white ring-4 ring-white shadow-md overflow-hidden grid place-items-center shrink-0 -mt-12 md:-mt-16 border border-slate-100">
                {seller.logoUrl ? (
                  <Image src={seller.logoUrl} alt={seller.name} width={112} height={112} className="object-cover h-full w-full" />
                ) : (
                  <div className="h-full w-full grid place-items-center bg-gradient-to-br from-orange-500 to-pink-500 text-white text-3xl md:text-4xl font-bold">
                    {seller.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              {/* Name + meta */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl md:text-4xl font-bold tracking-tight text-slate-900">{seller.name}</h1>
                  {seller.verified && (
                    <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 rounded-full inline-flex items-center gap-1 px-2.5 py-1">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified
                    </Badge>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase tracking-widest px-2 py-1">
                    <Building2 className="h-3 w-3" /> Manufacturer
                  </span>
                </div>
                {seller.tagline && (
                  <p className="mt-2 text-sm md:text-base text-slate-700 max-w-2xl">{seller.tagline}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-slate-400" /> {seller.location}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Store className="h-4 w-4 text-slate-400" /> {totalLive} live product{totalLive === 1 ? '' : 's'}
                  </span>
                  {memberSinceYear && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="h-4 w-4 text-slate-400" /> On Procur since {memberSinceYear}
                    </span>
                  )}
                </div>
              </div>

              {/* Mobile-only share row */}
              <div className="flex md:hidden items-center gap-2">
                <WhatsAppShareButton
                  url={shareUrl}
                  message={`Check out ${seller.name} on Procur — verified B2B footwear manufacturer.`}
                  label="WhatsApp"
                  size="sm"
                  className="h-9 flex-1"
                />
                <Button onClick={copyLink} size="sm" className="h-9 rounded-lg bg-slate-900 hover:bg-slate-800 text-white flex-1">
                  {copied ? <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== HIGHLIGHT STRIP ==================== */}
      <section className="container">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <Highlight icon={ShieldCheck} tone="emerald"
            title={seller.verified ? 'KYC verified' : 'On Procur network'}
            body={seller.verified ? 'GST + PAN cleared' : 'Registered manufacturer'} />
          <Highlight icon={Factory} tone="orange"
            title="Direct-from-factory"
            body="No middlemen, no markup" />
          <Highlight icon={BadgeCheck} tone="blue"
            title="B2B pricing"
            body="Bulk-ready wholesale rates" />
          <Highlight icon={Package} tone="purple"
            title="MOQ applies"
            body="Book samples before bulk" />
        </div>
      </section>

      {/* ==================== ABOUT ==================== */}
      {seller.about && (
        <section className="container mt-8 md:mt-10">
          <div className="rounded-3xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 p-6 md:p-8">
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-600 ring-1 ring-slate-200 shadow-sm">
              <Sparkles className="h-3 w-3 text-orange-500" /> About the brand
            </div>
            <h2 className="mt-3 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">{seller.name}</h2>
            <p className="mt-3 text-slate-700 leading-relaxed whitespace-pre-line max-w-3xl">
              {seller.about}
            </p>
          </div>
        </section>
      )}

      {/* ==================== PRODUCT TOOLBAR (sticky) ==================== */}
      <section className="container mt-10 md:mt-14">
        <div className="flex items-end justify-between mb-4">
          <div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Catalogue</h2>
            <p className="text-sm text-slate-500 mt-1">
              {totalLive === 0
                ? 'No live products yet.'
                : `Browse ${totalLive} live product${totalLive === 1 ? '' : 's'} from ${seller.name}.`}
            </p>
          </div>
          {!canSeePrice && totalLive > 0 && (
            <div className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-full px-3 py-1.5">
              <Lock className="h-3 w-3" /> Sign in to see B2B pricing
            </div>
          )}
        </div>

        <div className="sticky top-20 md:top-24 z-30 -mx-4 md:mx-0">
          <Card className="rounded-2xl border-slate-200 shadow-md bg-white/95 backdrop-blur">
            <CardContent className="p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-3">
              <div className="relative flex-1 min-w-0">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search this store by product name, SKU, or category…"
                  className="w-full h-11 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>
              {categories.length > 1 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-0.5 px-0.5">
                  {categories.map((c) => (
                    <button
                      key={c}
                      onClick={() => setCategory(c)}
                      className={cn(
                        'shrink-0 h-9 rounded-full px-3.5 text-xs font-semibold border transition-all whitespace-nowrap',
                        category === c
                          ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400 hover:text-slate-900',
                      )}
                    >{c === 'all' ? 'All products' : c}</button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ==================== PRODUCT GRID ==================== */}
      <section className="container pt-6 pb-16 md:pb-20">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/60 p-14 text-center">
            <Package className="h-12 w-12 mx-auto text-slate-300" />
            <div className="mt-4 text-xl font-bold text-slate-900">
              {products.length === 0 ? 'No live products yet' : 'No matches for your search'}
            </div>
            <div className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
              {products.length === 0
                ? `${seller.name} hasn't published any products on Procur yet. Check back soon.`
                : 'Try a different search term or clear the category filter.'}
            </div>
            {(query || category !== 'all') && products.length > 0 && (
              <Button onClick={() => { setQuery(''); setCategory('all') }} className="mt-5 rounded-xl bg-slate-900 hover:bg-slate-800">
                Show everything
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {filtered.map((p, i) => (
              <PublicProductCard
                key={p.id || p.sku || i}
                product={p}
                sellerName={seller.name}
                sellerSlug={seller.slug}
                canSeePrice={canSeePrice}
                idx={i}
              />
            ))}
          </div>
        )}
      </section>

      {/* ==================== CTA BEFORE FOOTER ==================== */}
      <section className="container pb-16 md:pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 md:p-12 text-white shadow-xl">
          <div className="absolute inset-0 pointer-events-none opacity-40"
            style={{ backgroundImage:
              'radial-gradient(circle at 15% 25%, rgba(255,183,77,0.35), transparent 40%),' +
              'radial-gradient(circle at 85% 75%, rgba(56,189,248,0.30), transparent 45%)' }} />
          <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest ring-1 ring-white/15">
                <Award className="h-3.5 w-3.5 text-amber-400" /> Ready to source?
              </div>
              <h3 className="mt-3 text-2xl md:text-3xl font-bold tracking-tight">Want to order from {seller.name}?</h3>
              <p className="mt-2 text-slate-300 md:text-lg">
                Sign up as a verified retailer to unlock trade prices, place bulk orders,
                and get GST-invoiced delivery across India.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <Button asChild size="lg" className="rounded-xl h-12 bg-orange-500 hover:bg-orange-600 px-6 shadow-lg">
                <Link href={`/get-started?next=${encodeURIComponent(`/store/${seller.slug || ''}`)}`}>
                  Get started as a retailer <ArrowRight className="h-4 w-4 ml-2" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline"
                className="rounded-xl h-12 px-6 bg-transparent border-white/25 text-white hover:bg-white/10 hover:text-white">
                <Link href={`/login?next=${encodeURIComponent(`/store/${seller.slug || ''}`)}`}>Sign in</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

/* --------------------------- Sub-components --------------------------- */

function Highlight({ icon: Icon, title, body, tone }) {
  const toneCls = {
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    orange:  'bg-orange-50 text-orange-700 ring-orange-200',
    blue:    'bg-blue-50 text-blue-700 ring-blue-200',
    purple:  'bg-purple-50 text-purple-700 ring-purple-200',
  }[tone] || 'bg-slate-50 text-slate-700 ring-slate-200'
  return (
    <div className="rounded-2xl bg-white ring-1 ring-slate-200 hover:ring-slate-300 hover:shadow-sm transition-all p-4 flex items-center gap-3">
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

function PublicProductCard({ product, sellerName, sellerSlug, canSeePrice = false, idx = 0 }) {
  const p = product || {}
  const price = Number(p.mrp ?? p.retailerPrice ?? p.price ?? 0)
  const img   = p.images?.[0] || p.image || null
  const moq   = p.moq ?? 5
  const rating = p.rating ?? '4.5'
  const category = p.category || ''

  const priceBlock = canSeePrice ? (
    <div className="text-lg font-bold text-slate-900">₹{price.toLocaleString('en-IN')}</div>
  ) : (
    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-full px-2 py-1 leading-none">
      <Lock className="h-3 w-3" /> Login to see price
    </div>
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: (idx % 12) * 0.03 }}
    >
      <Link
        href={canSeePrice ? '/retailer/explore' : `/login?next=${encodeURIComponent(`/store/${sellerSlug || ''}`)}`}
        className="group block"
      >
        <div className="rounded-2xl border border-slate-200 bg-white hover:shadow-xl hover:-translate-y-0.5 hover:border-slate-300 transition-all overflow-hidden">
          <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
            {img ? (
              <Image
                src={img}
                alt={p.name || 'Product'}
                fill sizes="(min-width:1024px) 25vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.06]"
              />
            ) : (
              <div className="h-full w-full grid place-items-center text-slate-300"><ImageOff className="h-8 w-8" /></div>
            )}
            {p.verified && (
              <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur px-2 py-0.5 text-[10px] font-semibold text-emerald-700 shadow-sm ring-1 ring-emerald-100">
                <BadgeCheck className="h-3 w-3" /> Verified
              </div>
            )}
            {!canSeePrice && (
              <div className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-slate-900/90 backdrop-blur text-white px-2 py-0.5 text-[10px] font-semibold shadow">
                <Lock className="h-3 w-3" /> B2B
              </div>
            )}
          </div>
          <div className="p-3.5">
            {category && <div className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">{category}</div>}
            <div className="mt-1 font-semibold text-slate-900 line-clamp-2 text-sm min-h-[2.5rem]">
              {p.name || 'Untitled'}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              {priceBlock}
              <div className="text-[11px] text-slate-500 font-medium shrink-0">MOQ {moq}</div>
            </div>
            <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber-600 font-semibold">
              <Star className="h-3 w-3 fill-amber-500 stroke-amber-500" /> {rating}
            </div>
            <div className="mt-3 h-9 rounded-xl bg-slate-900 group-hover:bg-orange-500 transition-colors text-white text-xs font-semibold inline-flex items-center justify-center w-full">
              {canSeePrice ? 'View & Order' : 'Sign in to Order'} <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
