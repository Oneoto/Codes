'use client'

/**
 * Public storefront — client presentation layer.
 * -----------------------------------------------
 * Rendered inside app/store/[slug]/page.js which SSR-loads data. This client
 * component just handles UI (search, category filter, share).  Every button
 * that would require auth (Add to cart, place order) sends the visitor to
 * /login?next=... so they can sign in first.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  ShieldCheck, MapPin, Store, Search, Share2, ArrowRight, Package, Star,
  BadgeCheck, Copy, CheckCircle2, Sparkles, Grid, LayoutGrid, ImageOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import WhatsAppShareButton from '@/components/share/WhatsAppShareButton'

export default function StorefrontClient({ seller, products, canSeePrice = false }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [copied, setCopied] = useState(false)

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
    const kind = new URLSearchParams(window.location.search).get('src') === 'qr' ? 'scan' : 'view'
    // Guard against bounces/back-forward cache double-fires within the same tab.
    const key = `procur.st.${seller.slug}.${kind}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    fetch(`/api/store/${encodeURIComponent(seller.slug)}/track`, {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind }),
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
    <div className="min-h-screen bg-slate-50">
      {/* Slim top bar (no auth-required nav) */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 border-b border-slate-200">
        <div className="container flex items-center justify-between h-14">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-emerald-500 grid place-items-center">
              <Sparkles className="h-4 w-4 text-white" strokeWidth={2.5} />
            </div>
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

      {/* Hero — seller identity */}
      <section className="relative">
        {seller.coverUrl ? (
          <div className="relative h-40 md:h-60 lg:h-72 w-full overflow-hidden">
            <Image src={seller.coverUrl} alt={`${seller.name} storefront cover`} fill sizes="100vw"
              priority className="object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-white via-white/30 to-transparent" />
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-emerald-50 pointer-events-none" />
        )}
        <div className={cn('container relative', seller.coverUrl ? '-mt-16 md:-mt-24 pb-8 md:pb-10' : 'py-10 md:py-14')}>
          <div className="flex flex-col md:flex-row md:items-end gap-6">
            <div className="h-20 w-20 md:h-24 md:w-24 rounded-2xl bg-white border border-slate-200 shadow-lg grid place-items-center overflow-hidden shrink-0">
              {seller.logoUrl ? (
                <Image src={seller.logoUrl} alt={seller.name} width={96} height={96} className="object-contain h-full w-full" />
              ) : (
                <div className="h-full w-full grid place-items-center bg-gradient-to-br from-blue-600 to-emerald-500 text-white text-2xl md:text-3xl font-bold">
                  {seller.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl md:text-4xl font-bold tracking-tight text-slate-900">{seller.name}</h1>
                {seller.verified && (
                  <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 rounded-full inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified Manufacturer
                  </Badge>
                )}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" /> {seller.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Store className="h-4 w-4 text-slate-400" /> {totalLive} live product{totalLive === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-slate-400" /> B2B minimum order applies
                </span>
              </div>
              {seller.tagline && (
                <p className="mt-3 text-sm md:text-base text-slate-700 max-w-2xl">{seller.tagline}</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <WhatsAppShareButton
                url={shareUrl}
                message={`Check out ${seller.name} on Procur — verified B2B footwear manufacturer.`}
                label="WhatsApp"
                size="default"
                className="h-10 hidden sm:inline-flex"
              />
              <Button onClick={nativeShare} variant="outline" className="rounded-xl h-10 hidden md:inline-flex">
                <Share2 className="h-4 w-4 mr-2" /> Share
              </Button>
              <Button onClick={copyLink} className="rounded-xl h-10 bg-slate-900 hover:bg-slate-800 text-white">
                {copied ? <><CheckCircle2 className="h-4 w-4 mr-2 text-emerald-400" /> Copied!</> : <><Copy className="h-4 w-4 mr-2" /> Copy Link</>}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <section className="container -mt-2 mb-6">
        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardContent className="p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search this store by product name, SKU, or category…"
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              />
            </div>
            {categories.length > 1 && (
              <div className="flex flex-wrap items-center gap-1.5 md:gap-2 overflow-x-auto no-scrollbar">
                {categories.map((c) => (
                  <button
                    key={c}
                    onClick={() => setCategory(c)}
                    className={cn(
                      'px-3 h-9 rounded-lg text-xs font-semibold transition-colors border shrink-0',
                      category === c
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300 hover:text-slate-900',
                    )}
                  >{c === 'all' ? 'All Products' : c}</button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* About the manufacturer */}
      {seller.about && (
        <section className="container mb-6">
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-5 md:p-6">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">About {seller.name}</div>
              <p className="mt-2 text-sm md:text-base text-slate-700 leading-relaxed whitespace-pre-line">{seller.about}</p>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Grid */}
      <section className="container pb-16">
        {filtered.length === 0 ? (
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-12 text-center">
              <Package className="h-10 w-10 mx-auto text-slate-300" />
              <div className="mt-3 text-lg font-bold text-slate-900">
                {products.length === 0 ? 'No live products yet' : 'No matches for your search'}
              </div>
              <div className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
                {products.length === 0
                  ? 'This manufacturer hasn\'t published any products on Procur yet. Check back soon.'
                  : 'Try a different search term or clear the category filter.'}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
            {filtered.map((p) => <PublicProductCard key={p.id || p.sku} product={p} sellerName={seller.name} sellerSlug={seller.slug} canSeePrice={canSeePrice} />)}
          </div>
        )}
      </section>

      {/* Footer CTA */}
      <section className="border-t border-slate-200 bg-white">
        <div className="container py-12 flex flex-col md:flex-row items-start md:items-center gap-6 md:justify-between">
          <div className="max-w-xl">
            <h3 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900">
              Want to order from {seller.name}?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Sign up as a verified retailer to place bulk orders, unlock trade prices,
              and get GST-invoiced delivery across India.
            </p>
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

function PublicProductCard({ product, sellerName, sellerSlug, canSeePrice = false }) {
  const p = product || {}
  const price = Number(p.mrp ?? p.retailerPrice ?? p.price ?? 0)
  const img   = p.images?.[0] || p.image || null
  const moq   = p.moq ?? 5
  const rating = p.rating ?? '4.5'
  const category = p.category || ''

  // Anonymous visitors see a locked-price pill (protects the seller's markup
  // from being scraped). Logged-in retailers / admin see the real price.
  const priceBlock = canSeePrice ? (
    <div className="text-lg font-bold text-slate-900">₹{price.toLocaleString('en-IN')}</div>
  ) : (
    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-full px-2 py-1 leading-none">
      🔒 Login to see price
    </div>
  )

  return (
    <Link href={canSeePrice ? '/retailer/explore' : `/login?next=${encodeURIComponent(`/store/${sellerSlug || ''}`)}`} className="group block">
      <div className="rounded-2xl border border-slate-200 bg-white hover:shadow-lg hover:-translate-y-0.5 transition-all overflow-hidden">
        <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
          {img ? (
            <Image src={img} alt={p.name || 'Product'} fill sizes="(min-width:1024px) 25vw, 50vw"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" />
          ) : (
            <div className="h-full w-full grid place-items-center text-slate-300"><ImageOff className="h-8 w-8" /></div>
          )}
          {p.verified && (
            <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 backdrop-blur px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              <BadgeCheck className="h-3 w-3" /> Verified
            </div>
          )}
        </div>
        <div className="p-3">
          {category && <div className="text-[11px] uppercase tracking-widest text-slate-400 font-semibold">{category}</div>}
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
