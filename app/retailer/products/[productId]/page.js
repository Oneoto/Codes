'use client'

/**
 * Retailer Product Details Page (simplified)
 *
 * Layout:
 *   [Gallery] [ Name · SKU · reviews · sold · MRP · MOQ(5) · Lead time
 *              · Color · Size · Quantity(min 5) · Add to Cart          ]
 *
 *   Description  · Reviews · Similar products
 */
import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter, notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight, Star, ShoppingCart, Check, Minus, Plus, Package, Truck,
  ShieldCheck, ArrowRight, TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { PRODUCTS } from '@/lib/data/products'
import { useCart, FIXED_MOQ } from '@/hooks/use-cart'

const CATEGORY_LABELS = {
  'sports-shoes': 'Sports Shoes', 'formal': 'Formal Shoes', 'ladies-flats': 'Ladies Flats',
  'kids': 'Kids Footwear', 'safety': 'Safety Footwear', 'boots': 'Boots',
  'slippers': 'Slippers & Flip-flops', 'casual': 'Casual',
}

function findProduct(idOrSlug) {
  return PRODUCTS.find((p) => p.id === idOrSlug || p.slug === idOrSlug || p.slug === String(idOrSlug).toLowerCase())
}

function currency(n) { return '₹' + Number(n || 0).toLocaleString('en-IN') }

/* ---------------- Page ---------------- */
export default function ProductPage() {
  const params = useParams()
  const router = useRouter()
  const raw = params?.productId
  const [livePr, setLivePr] = useState(null)
  const [loading, setLoading] = useState(true)

  const product = useMemo(() => livePr || findProduct(raw), [raw, livePr])

  // If not found in mock catalog, try DB
  useEffect(() => {
    if (findProduct(raw)) { setLoading(false); return }
    let alive = true
    fetch('/api/products').then((r) => r.json()).then((data) => {
      if (!alive) return
      const list = Array.isArray(data?.products) ? data.products : []
      const p = list.find((x) => x.id === raw || x.slug === raw || String(x.slug).toLowerCase() === String(raw).toLowerCase())
      if (p) setLivePr({
        ...p,
        image: p.images?.[0] || '/placeholder.png',
        dispatch: p.dispatch || 'Within 3 days',
        rating: p.rating || '4.5',
        reviews: p.reviews || 0,
        sold: p.sold || 0,
        readyStock: p.readyStock ?? true,
        verified: p.verified ?? true,
        moq: p.moq || 5,
      })
      setLoading(false)
    }).catch(() => setLoading(false))
    return () => { alive = false }
  }, [raw])

  // NOTE: All hooks below must be called on every render (before any
  // conditional return) to satisfy the Rules of Hooks. Safe defaults
  // are used while `product` is still null / loading.
  const { addItem } = useCart()
  const [color, setColor] = useState('Default')
  // Per-size quantity map (pairs). Keys are the sizes we saw on the
  // product. Values are non-negative integers.
  const [sizeQty, setSizeQty] = useState({})
  const [imgIdx, setImgIdx] = useState(0)
  const [added, setAdded] = useState(false)

  // Carton size — how many pairs make ONE carton for this product.
  // Manufacturer sets this at upload (default 16). MOQ / minimum-pair
  // threshold defaults to one carton so retailers always order in
  // whole-carton units.
  const pairsPerCarton = Math.max(1, Number(product?.pairsPerCarton) || 16)
  const minPairs       = Math.max(pairsPerCarton, Number(product?.moq) || pairsPerCarton)

  // Once the product resolves, seed the color and start each size at 0
  // (only on the first successful load — user selections take precedence
  // afterwards, so we key on product.id).
  useEffect(() => {
    if (!product) return
    if (product.colors?.[0]) setColor(product.colors[0])
    const seed = {}
    ;(product.sizes || []).forEach((s) => { seed[s] = 0 })
    setSizeQty(seed)
  }, [product?.id])

  const gallery = useMemo(() => {
    if (!product) return []
    return [product.image, product.image, product.image, product.image]
  }, [product?.image])

  const similar = useMemo(() => {
    if (!product) return []
    return PRODUCTS.filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id).slice(0, 4)
  }, [product?.id, product?.categorySlug])

  const totalPairs = useMemo(
    () => Object.values(sizeQty).reduce((a, b) => a + (Number(b) || 0), 0),
    [sizeQty],
  )
  const cartons          = totalPairs / pairsPerCarton
  const isWholeCarton    = totalPairs > 0 && totalPairs % pairsPerCarton === 0
  const meetsMoq         = totalPairs >= minPairs && isWholeCarton
  const subtotal         = totalPairs * (product?.mrp || 0)
  const pairsToNextCarton = totalPairs === 0 ? minPairs
                          : !isWholeCarton    ? pairsPerCarton - (totalPairs % pairsPerCarton)
                          :                     0

  if (!product && !loading) return notFound()
  if (!product) return null

  function bumpSize(s, delta) {
    setSizeQty((prev) => {
      const cur  = Math.max(0, Number(prev[s]) || 0)
      const next = Math.max(0, cur + delta)
      return { ...prev, [s]: next }
    })
  }
  function setSizeVal(s, v) {
    const n = Number(String(v).replace(/\D/g, ''))
    setSizeQty((prev) => ({ ...prev, [s]: Math.max(0, isNaN(n) ? 0 : n) }))
  }
  function fillMinCarton() {
    // Distribute minPairs evenly across sizes as a shortcut.
    const sizes = product.sizes || []
    if (sizes.length === 0) return
    const base = Math.floor(minPairs / sizes.length)
    let leftover = minPairs - base * sizes.length
    const next = {}
    sizes.forEach((s) => { next[s] = base + (leftover > 0 ? 1 : 0); if (leftover > 0) leftover-- })
    setSizeQty(next)
  }

  async function handleAddToCart() {
    if (!meetsMoq) return
    // Only include sizes with > 0 pairs in the breakdown.
    const breakdown = Object.fromEntries(
      Object.entries(sizeQty).filter(([, n]) => Number(n) > 0)
    )
    addItem({
      sku: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      mrp: product.mrp,
      color,
      // Keep a single legacy `size` field pointing at the first non-zero
      // size, so downstream code that isn't sizeBreakdown-aware still
      // shows something meaningful in the cart.
      size: Object.keys(breakdown)[0] || (product.sizes?.[0] || 'Assorted'),
      leadTime: product.dispatch,
      quantity: totalPairs,
      pairsPerCarton,
      sizeBreakdown: breakdown,
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 1400)
  }

  function handleBuyNow() {
    if (!meetsMoq) return
    handleAddToCart()
    router.push('/retailer/cart')
  }

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Breadcrumb */}
      <div className="text-xs text-slate-500 flex items-center gap-1 flex-wrap">
        <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/retailer/explore" className="hover:text-slate-900">Explore</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/retailer/explore?cat=${product.categorySlug}`} className="hover:text-slate-900">
          {CATEGORY_LABELS[product.categorySlug] || product.category}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-slate-900 font-medium truncate">{product.name}</span>
      </div>

      {/* ─────────────── Top: Gallery + Info ─────────────── */}
      <div className="grid lg:grid-cols-2 gap-6 lg:gap-10">
        {/* Gallery */}
        <div>
          <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-50 border border-slate-100">
            <Image
              key={imgIdx}
              src={gallery[imgIdx]}
              alt={product.name}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              priority
            />
            <div className="absolute top-4 left-4 flex flex-col gap-2">
              {product.readyStock && (
                <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white shadow-md">Ready Stock</Badge>
              )}
              {product.discount > 0 && (
                <Badge className="bg-red-600 hover:bg-red-600 text-white shadow-md">-{product.discount}% OFF</Badge>
              )}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {gallery.map((src, i) => (
              <button
                key={i}
                onClick={() => setImgIdx(i)}
                aria-label={`Preview image ${i + 1}`}
                className={cn(
                  'relative aspect-square rounded-xl overflow-hidden border-2 bg-slate-50 transition',
                  imgIdx === i ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-400'
                )}
              >
                <Image src={src} alt="" fill sizes="120px" className="object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Info */}
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-bold text-slate-500 tracking-wider">SKU: {product.id}</span>
            {product.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                <ShieldCheck className="h-3 w-3" /> Verified
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">{product.name}</h1>

          <div className="mt-3 flex items-center gap-4 flex-wrap text-sm">
            <span className="inline-flex items-center gap-1">
              <span className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={cn('h-4 w-4', i < Math.round(Number(product.rating)) ? 'fill-amber-400 text-amber-400' : 'text-slate-200')} />
                ))}
              </span>
              <span className="font-semibold text-slate-900">{product.rating}</span>
              <span className="text-slate-500">({product.reviews} reviews)</span>
            </span>
            <span className="text-slate-300">·</span>
            <span className="inline-flex items-center gap-1 text-slate-600">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              <span className="font-semibold text-slate-900">{Number(product.sold || 0).toLocaleString('en-IN')}+ pairs</span> sold
            </span>
          </div>

          {/* Price */}
          <div className="mt-6 flex items-baseline gap-3 flex-wrap">
            <span className="text-4xl font-bold tracking-tight text-slate-900">{currency(product.mrp)}</span>
            <span className="text-sm text-slate-500">MRP · per pair</span>
          </div>

          {/* Chips: MOQ, Lead time */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <InfoChip icon={Package} label="MOQ (Minimum Order)" value={`${FIXED_MOQ} pairs`} tone="blue" />
            <InfoChip icon={Truck}   label="Lead Time"           value={product.dispatch} tone="violet" />
          </div>

          {/* Color */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Color</span>
              <span className="text-xs text-slate-700 font-semibold">{color}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  aria-label={`Select color ${c}`}
                  className={cn(
                    'group flex items-center gap-2 rounded-xl border-2 px-3 h-10 text-xs font-semibold transition',
                    color === c ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-700 hover:border-slate-400'
                  )}
                >
                  <span className={cn('h-4 w-4 rounded-full border', colorToStyle(c))} />
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Size + per-size quantity table
              --------------------------------
              Retailer picks how many pairs of each size they want. Total
              MUST be a whole number of cartons and >= the minimum-order
              carton (checked in `meetsMoq` above). Live totals in pairs,
              cartons, and value shown below. */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Sizes &amp; Quantity</span>
              <span className="text-[11px] text-slate-500">
                1 carton = <b className="text-slate-700">{pairsPerCarton}</b> pairs · Min order <b className="text-slate-700">{minPairs}</b> pairs
              </span>
            </div>
            <div className="rounded-2xl border-2 border-slate-200 overflow-hidden divide-y divide-slate-100">
              {(product.sizes || []).map((s) => {
                const val = Number(sizeQty[s] ?? 0)
                return (
                  <div key={s} className="flex items-center gap-3 px-3 py-2.5 hover:bg-slate-50/60">
                    <span className={cn(
                      'min-w-[52px] h-9 grid place-items-center rounded-lg text-xs font-semibold border',
                      val > 0 ? 'bg-blue-50 text-blue-800 border-blue-200' : 'bg-slate-50 text-slate-700 border-slate-200',
                    )}>{s}</span>
                    <span className="text-[11px] text-slate-500 hidden sm:inline">pairs</span>
                    <div className="ml-auto inline-flex items-stretch rounded-lg border-2 border-slate-200 overflow-hidden bg-white">
                      <button type="button" onClick={() => bumpSize(s, -1)}
                        aria-label={`Decrease ${s}`}
                        className="h-9 w-9 grid place-items-center hover:bg-slate-100 text-slate-700 disabled:opacity-40"
                        disabled={val <= 0}>
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input value={val}
                        onChange={(e) => setSizeVal(s, e.target.value)}
                        aria-label={`Quantity for ${s}`}
                        inputMode="numeric"
                        className="h-9 w-14 text-center font-bold text-slate-900 border-x-2 border-slate-200 outline-none focus:bg-blue-50" />
                      <button type="button" onClick={() => bumpSize(s, 1)}
                        aria-label={`Increase ${s}`}
                        className="h-9 w-9 grid place-items-center hover:bg-slate-100 text-slate-700">
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="text-xs text-slate-500 min-w-[68px] text-right hidden sm:inline">
                      {val > 0 ? currency(val * product.mrp) : ''}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Order summary bar */}
            <div className={cn(
              'mt-3 rounded-xl border p-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs',
              meetsMoq
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : totalPairs === 0
                  ? 'bg-slate-50 border-slate-200 text-slate-700'
                  : 'bg-amber-50 border-amber-200 text-amber-900',
            )}>
              <div className="inline-flex items-center gap-1.5">
                <Package className="h-3.5 w-3.5" />
                <b>{totalPairs}</b> pair{totalPairs === 1 ? '' : 's'}
                <span className="opacity-60">·</span>
                <b>{Number.isFinite(cartons) ? (cartons % 1 === 0 ? cartons : cartons.toFixed(2)) : 0}</b> carton{cartons === 1 ? '' : 's'}
              </div>
              <div className="inline-flex items-center gap-1.5">
                <span className="opacity-70">Subtotal</span>
                <b className="text-slate-900">{currency(subtotal)}</b>
                <span className="opacity-60">({currency(product.mrp)}/pair)</span>
              </div>
              {!meetsMoq && (
                <div className="ml-auto inline-flex items-center gap-2">
                  <span>
                    {totalPairs === 0
                      ? `Add ${minPairs} pairs to meet the minimum order.`
                      : `Add ${pairsToNextCarton} more pair${pairsToNextCarton === 1 ? '' : 's'} to complete the next carton.`}
                  </span>
                  <button type="button" onClick={fillMinCarton}
                    className="rounded-md bg-white border border-current px-2 py-0.5 font-semibold hover:bg-amber-100 transition">
                    Fill min carton
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Add to cart + Buy now */}
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <Button
              onClick={handleAddToCart}
              size="lg"
              disabled={!meetsMoq}
              className={cn(
                'flex-1 h-14 rounded-xl font-semibold text-base shadow-lg transition-all',
                !meetsMoq
                  ? 'bg-slate-300 hover:bg-slate-300 text-white cursor-not-allowed shadow-none'
                  : added
                    ? 'bg-emerald-600 hover:bg-emerald-600 text-white shadow-emerald-500/30'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/30'
              )}
            >
              <AnimatePresence mode="wait">
                {added ? (
                  <motion.span
                    key="ok"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="inline-flex items-center gap-2"
                  >
                    <Check className="h-5 w-5" /> Added to Cart
                  </motion.span>
                ) : (
                  <motion.span
                    key="add"
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="inline-flex items-center gap-2"
                  >
                    <ShoppingCart className="h-5 w-5" /> Add to Cart
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
            <Button
              onClick={handleBuyNow}
              size="lg"
              variant="outline"
              disabled={!meetsMoq}
              className={cn(
                'h-14 rounded-xl font-semibold text-base border-2 transition',
                meetsMoq
                  ? 'border-slate-900 text-slate-900 hover:bg-slate-900 hover:text-white'
                  : 'border-slate-200 text-slate-400 cursor-not-allowed hover:bg-transparent',
              )}
            >
              Buy Now <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>

          <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5" />
            Secure checkout · GST invoice · Verified sellers
          </div>
        </div>
      </div>

      {/* ─────────────── Description ─────────────── */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-6 md:p-8">
          <h2 className="text-lg font-bold text-slate-900">Product Description</h2>
          <div className="mt-3 text-sm text-slate-700 leading-relaxed space-y-2">
            <p>
              {product.name} is crafted for wholesale distribution — engineered from premium {product.material.toLowerCase()} with a
              durable construction that stands up to daily retail turnover. Ideal for {product.gender.toLowerCase()} customers looking
              for quality and value.
            </p>
            <p>
              Manufactured by {product.manufacturer.name} in {product.manufacturer.location}, this SKU ships with GST invoice,
              polybag packaging, and comes with the standard 30-day defect replacement warranty. Ready-stock inventory keeps your
              retail shelves full.
            </p>
          </div>
          <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <SpecItem label="Material" value={product.material} />
            <SpecItem label="Category" value={CATEGORY_LABELS[product.categorySlug] || product.category} />
            <SpecItem label="Gender"   value={product.gender} />
            <SpecItem label="Origin"   value={product.state} />
          </div>
        </CardContent>
      </Card>

      {/* ─────────────── Reviews ─────────────── */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-6 md:p-8">
          <div className="flex items-end justify-between flex-wrap gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Reviews</h2>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-4xl font-bold text-slate-900">{product.rating}</span>
                <div>
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={cn('h-4 w-4', i < Math.round(Number(product.rating)) ? 'fill-amber-400 text-amber-400' : 'text-slate-200')} />
                    ))}
                  </div>
                  <div className="text-xs text-slate-500">Based on {product.reviews} reviews</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {sampleReviews(product).map((r, i) => (
              <div key={i} className="rounded-xl border border-slate-100 bg-slate-50/50 p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white grid place-items-center font-bold text-xs">
                    {r.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-slate-900">{r.name}</div>
                    <div className="text-[11px] text-slate-500">{r.location} · {r.at}</div>
                  </div>
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, j) => (
                      <Star key={j} className={cn('h-3.5 w-3.5', j < r.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-200')} />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{r.text}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* ─────────────── Similar Products ─────────────── */}
      {similar.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">Similar Products</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {similar.map((p) => (
              <Link
                key={p.id}
                href={`/retailer/products/${p.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white hover:border-slate-300 hover:shadow-md transition overflow-hidden"
              >
                <div className="relative aspect-square bg-slate-50 overflow-hidden">
                  <Image src={p.image} alt={p.name} fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover group-hover:scale-105 transition-transform duration-300" />
                </div>
                <div className="p-3">
                  <div className="text-[10px] font-mono text-slate-500 tracking-wider">{p.id}</div>
                  <div className="mt-0.5 text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="font-bold text-slate-900">{currency(p.mrp)}</span>
                    <span className="text-[11px] text-slate-500 inline-flex items-center gap-0.5">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {p.rating}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------- helpers ---------------- */
function InfoChip({ icon: Icon, label, value, tone = 'blue' }) {
  const tones = {
    blue:   'bg-blue-50 text-blue-800 border-blue-100',
    violet: 'bg-violet-50 text-violet-800 border-violet-100',
  }
  return (
    <div className={cn('rounded-xl border px-3 py-2.5', tones[tone] || tones.blue)}>
      <div className="text-[10px] uppercase tracking-widest opacity-70 font-bold inline-flex items-center gap-1">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="mt-0.5 text-sm font-bold">{value}</div>
    </div>
  )
}

function SpecItem({ label, value }) {
  return (
    <div className="rounded-xl bg-slate-50/60 border border-slate-100 p-3">
      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">{label}</div>
      <div className="mt-0.5 text-sm font-semibold text-slate-900">{value}</div>
    </div>
  )
}

function colorToStyle(name) {
  const map = {
    Black: 'bg-slate-900 border-slate-900',
    White: 'bg-white border-slate-300',
    Brown: 'bg-amber-800 border-amber-800',
    Blue:  'bg-blue-600 border-blue-600',
    Red:   'bg-red-600 border-red-600',
    Grey:  'bg-slate-400 border-slate-400',
    Tan:   'bg-amber-300 border-amber-300',
  }
  return map[name] || 'bg-slate-200 border-slate-200'
}

function sampleReviews(product) {
  const seed = (product?.name?.charCodeAt(0) || 65) % 3
  const pool = [
    { name: 'Rajesh Kumar', location: 'Delhi',    stars: 5, at: '2 days ago',   text: 'Excellent quality for the price. Sold 200+ pairs already at my shop.' },
    { name: 'Priya Menon',  location: 'Chennai',  stars: 4, at: '1 week ago',   text: 'Very comfortable, good stitching. Would order again.' },
    { name: 'Amit Sharma',  location: 'Mumbai',   stars: 5, at: '2 weeks ago',  text: 'Manufacturer is prompt with dispatch. Customers love the fit.' },
    { name: 'Sunita Patel', location: 'Ahmedabad',stars: 4, at: '3 weeks ago',  text: 'Value for money. Packaging could be better but shoes are solid.' },
  ]
  return pool.slice(seed, seed + 3)
}
