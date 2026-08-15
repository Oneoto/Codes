'use client'

/**
 * /offers — public promotional landing page.
 * Layout: logo header → hero banner → 2 small banners → offer products grid → footer.
 * Prices show only for logged-in retailers; others see "Sign in to see offer price".
 * Buy Now → /offers/checkout?sku=… (login-gated single-product checkout).
 */
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Loader2, Lock, Zap, ShieldCheck, Truck, BadgePercent, ArrowRight, Tag, PackageOpen, Timer,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import Footer from '@/components/nav/Footer'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

/* ---------- live countdown (ticks every second) ---------- */
function timeLeft(endsAt) {
  const ms = Math.max(0, new Date(endsAt).getTime() - Date.now())
  return {
    ms,
    d: Math.floor(ms / 86400000),
    h: Math.floor((ms % 86400000) / 3600000),
    m: Math.floor((ms % 3600000) / 60000),
    s: Math.floor((ms % 60000) / 1000),
  }
}

function Countdown({ endsAt, onExpire }) {
  const [t, setT] = useState(() => timeLeft(endsAt))
  useEffect(() => {
    const id = setInterval(() => {
      const next = timeLeft(endsAt)
      setT(next)
      if (next.ms <= 0) {
        clearInterval(id)
        onExpire?.()
      }
    }, 1000)
    return () => clearInterval(id)
  }, [endsAt]) // eslint-disable-line react-hooks/exhaustive-deps

  if (t.ms <= 0) return null
  const pad = (n) => String(n).padStart(2, '0')
  const cells = [
    ...(t.d > 0 ? [{ v: String(t.d), l: 'Days' }] : []),
    { v: pad(t.h), l: 'Hrs' },
    { v: pad(t.m), l: 'Min' },
    { v: pad(t.s), l: 'Sec' },
  ]
  return (
    <div className="inline-flex items-center gap-2 md:gap-3 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 text-white px-4 py-2.5 shadow-lg shadow-red-500/20">
      <Timer className="h-4 w-4 md:h-5 md:w-5 shrink-0 animate-pulse" />
      <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest opacity-90">Offer ends in</span>
      <div className="flex items-center gap-1 md:gap-1.5">
        {cells.map((c, i) => (
          <div key={i} className="flex items-center gap-1 md:gap-1.5">
            {i > 0 ? <span className="font-extrabold opacity-60">:</span> : null}
            <div className="rounded-lg bg-white/15 backdrop-blur border border-white/20 px-1.5 md:px-2 py-0.5 md:py-1 text-center min-w-[34px] md:min-w-[42px]">
              <div className="text-sm md:text-lg font-extrabold tabular-nums leading-none">{c.v}</div>
              <div className="text-[8px] md:text-[9px] font-bold uppercase tracking-wider opacity-80">{c.l}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function BannerLink({ banner, className, children }) {
  const slug = banner?.categorySlug
  if (slug) {
    return <Link href={`/categories/${slug}`} className={className}>{children}</Link>
  }
  return <div className={className}>{children}</div>
}

export default function OffersClient() {
  const router = useRouter()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [expired, setExpired] = useState(false)

  useEffect(() => {
    let alive = true
    fetch('/api/offers-page', { credentials: 'include' })
      .then((r) => r.json())
      .then((j) => { if (alive) setData(j) })
      .catch(() => { if (alive) setData({ ok: false }) })
      .finally(() => alive && setLoading(false))
    return () => { alive = false }
  }, [])

  const page = data?.page
  const canSeePrice = !!data?.canSeePrice
  const loggedIn = !!data?.loggedIn

  function buyNow(sku) {
    const dest = `/offers/checkout?sku=${encodeURIComponent(sku)}`
    if (!loggedIn) {
      router.push(`/login?next=${encodeURIComponent(dest)}`)
      return
    }
    router.push(dest)
  }

  return (
    <div className="min-h-screen bg-slate-50 overflow-x-hidden flex flex-col">
      {/* ---------- Header ---------- */}
      <header className="sticky top-0 z-30 backdrop-blur bg-white/85 border-b border-slate-200">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3 gap-2">
          <Link href="/" className="inline-flex items-center gap-2 shrink-0">
            <img src="/procur-logo.png" alt="Procur" className="h-8 w-auto" />
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="rounded-xl text-slate-600 hidden sm:inline-flex">
              <Link href="/categories">Browse</Link>
            </Button>
            {loggedIn ? (
              <Button asChild size="sm" className="rounded-xl bg-blue-600 hover:bg-blue-700">
                <Link href="/retailer/dashboard">Dashboard</Link>
              </Button>
            ) : (
              <Button asChild size="sm" className="rounded-xl bg-blue-600 hover:bg-blue-700">
                <Link href={`/login?next=${encodeURIComponent('/offers')}`}>Sign in</Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-40">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : !page?.enabled || expired ? (
          /* ---------- Disabled / ended / empty state ---------- */
          <div className="max-w-2xl mx-auto px-4 py-24 text-center">
            <div className="mx-auto h-16 w-16 rounded-2xl bg-blue-50 grid place-items-center">
              {expired || page?.expired ? <Timer className="h-8 w-8 text-red-500" /> : <PackageOpen className="h-8 w-8 text-blue-600" />}
            </div>
            <h1 className="mt-6 text-2xl font-bold text-slate-900">
              {expired || page?.expired ? 'This offer has ended' : 'No live offers right now'}
            </h1>
            <p className="mt-2 text-slate-600">
              {expired || page?.expired
                ? 'The countdown hit zero — offer prices are no longer valid. Watch this space for the next drop!'
                : 'Our next offer drop is being prepared. Check back soon — or browse the full wholesale catalogue.'}
            </p>
            <Button asChild className="mt-6 rounded-xl bg-blue-600 hover:bg-blue-700">
              <Link href="/categories">Browse catalogue <ArrowRight className="h-4 w-4 ml-1" /></Link>
            </Button>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto px-4 py-6 md:py-8 space-y-8">
            {/* ---------- Title strip ---------- */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-red-50 border border-red-200 text-red-600 px-3 py-1 text-[11px] font-bold uppercase tracking-widest">
                <Zap className="h-3 w-3" /> Limited time
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-slate-900">{page.title}</h1>
              {page.subtitle ? <p className="text-slate-600 max-w-2xl mx-auto text-sm md:text-base">{page.subtitle}</p> : null}
              {page.endsAt ? (
                <div className="pt-2">
                  <Countdown endsAt={page.endsAt} onExpire={() => setExpired(true)} />
                </div>
              ) : null}
            </div>

            {/* ---------- Hero banner ---------- */}
            {page.heroBanner?.image ? (
              <BannerLink banner={page.heroBanner} className="block group rounded-3xl overflow-hidden border border-slate-200 shadow-sm">
                <img
                  src={page.heroBanner.image}
                  alt="Offer banner"
                  className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-300"
                />
              </BannerLink>
            ) : null}

            {/* ---------- Two small banners ---------- */}
            {(page.smallBanners || []).some((b) => b?.image) ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(page.smallBanners || []).filter((b) => b?.image).map((b, i) => (
                  <BannerLink key={i} banner={b} className="block group rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                    <img src={b.image} alt={`Offer banner ${i + 2}`} className="w-full h-auto object-cover group-hover:scale-[1.01] transition-transform duration-300" />
                  </BannerLink>
                ))}
              </div>
            ) : null}

            {/* ---------- Trust strip ---------- */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: ShieldCheck, label: 'Verified sellers' },
                { icon: Truck, label: 'Free shipping' },
                { icon: Tag, label: 'GST invoice' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2.5 text-xs md:text-sm font-semibold text-slate-700">
                  <Icon className="h-4 w-4 text-blue-600 shrink-0" /> <span className="truncate">{label}</span>
                </div>
              ))}
            </div>

            {/* ---------- Products ---------- */}
            <div>
              <div className="flex items-center gap-2 mb-4">
                <BadgePercent className="h-5 w-5 text-red-600" />
                <h2 className="text-lg md:text-xl font-bold text-slate-900">Offer Products</h2>
                <span className="text-xs font-bold rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-slate-600">{page.products.length}</span>
              </div>

              {page.products.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500 text-sm">
                  Products are being added to this offer. Check back shortly.
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-5">
                  {page.products.map((p) => (
                    <div key={p.sku} className="group rounded-2xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition-shadow overflow-hidden flex flex-col">
                      <div className="relative aspect-square bg-slate-100 overflow-hidden">
                        {p.image ? (
                          <img src={p.image} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        ) : (
                          <div className="w-full h-full grid place-items-center text-slate-300"><PackageOpen className="h-10 w-10" /></div>
                        )}
                        {p.discountPct > 0 ? (
                          <div className="absolute top-2 left-2 rounded-lg bg-red-600 text-white text-[11px] font-extrabold px-2 py-1 shadow">
                            {p.discountPct}% OFF
                          </div>
                        ) : null}
                      </div>
                      <div className="p-3 md:p-4 flex flex-col flex-1">
                        {p.category ? <div className="text-[10px] uppercase tracking-widest font-bold text-blue-600">{p.category}</div> : null}
                        <div className="mt-0.5 font-semibold text-slate-900 text-sm md:text-[15px] leading-snug line-clamp-2">{p.name}</div>

                        <div className="mt-2 min-h-[42px]">
                          {canSeePrice ? (
                            <div>
                              <div className="flex items-baseline gap-1.5 flex-wrap">
                                <span className="text-lg md:text-xl font-extrabold text-slate-900">{currency(p.offerPrice)}</span>
                                {p.originalPrice > p.offerPrice ? (
                                  <span className="text-xs text-slate-400 line-through">{currency(p.originalPrice)}</span>
                                ) : null}
                                <span className="text-[10px] text-slate-500">/ pair</span>
                              </div>
                              {p.pairsPerCarton ? (
                                <div className="text-[11px] text-slate-500">1 carton = {p.pairsPerCarton} pairs · {currency(p.offerPrice * p.pairsPerCarton)}/carton</div>
                              ) : null}
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                              <Lock className="h-3.5 w-3.5 text-blue-600 shrink-0" /> Sign in to see offer price
                            </div>
                          )}
                        </div>

                        <Button
                          onClick={() => buyNow(p.sku)}
                          className="mt-3 w-full rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs md:text-sm h-9"
                        >
                          {loggedIn ? 'Buy Now' : 'Sign in to Buy'} <ArrowRight className="h-3.5 w-3.5 ml-1" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="text-center text-[11px] text-slate-400 pb-2">
              Offer prices apply while the campaign is live. B2B pricing is visible only to verified retailers on Procur.
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
