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
  // Retailer only picks how many CARTONS. Per-size pairs are derived from
  // the manufacturer-defined `sizeDistribution` × cartons.
  const [cartons, setCartons] = useState(2)
  const [imgIdx, setImgIdx] = useState(0)
  const [added, setAdded] = useState(false)

  // Carton size + per-size ratio come straight from the product doc (sanitize()
  // auto-fills an even ratio for legacy rows that don't have one yet).
  const pairsPerCarton = Math.max(1, Number(product?.pairsPerCarton) || 16)
  const distribution   = product?.sizeDistribution || {}

  // Once the product resolves, seed the color and start at 2 cartons.
  useEffect(() => {
    if (!product) return
    if (product.colors?.[0]) setColor(product.colors[0])
    setCartons(2)
  }, [product?.id])

  const gallery = useMemo(() => {
    if (!product) return []
    // Use the manufacturer-uploaded images. Fall back to the single-image
    // hero (or a placeholder) only if the product has no images at all.
    const imgs = Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : (product.image ? [product.image] : ['/procur-logo.png'])
    return imgs.filter(Boolean).slice(0, 8)
  }, [product?.image, product?.images])

  const similar = useMemo(() => {
    if (!product) return []
    return PRODUCTS.filter((p) => p.categorySlug === product.categorySlug && p.id !== product.id).slice(0, 4)
  }, [product?.id, product?.categorySlug])

  // Per-size pair map for the CURRENT carton selection.
  const sizeBreakdown = useMemo(() => {
    const out = {}
    for (const [s, per] of Object.entries(distribution)) {
      const n = Math.max(0, Math.round(Number(per) || 0)) * Math.max(0, cartons)
      if (n > 0) out[s] = n
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [distribution, cartons])

  const totalPairs = cartons * pairsPerCarton
  const subtotal   = totalPairs * (product?.mrp || 0)
  const meetsMoq   = cartons >= 1

  if (!product && !loading) return notFound()
  if (!product) return null

  function bumpCartons(delta) {
    setCartons((n) => Math.max(1, (Number(n) || 0) + delta))
  }
  function setCartonsInput(v) {
    const n = Number(String(v).replace(/\D/g, ''))
    setCartons(Math.max(1, isNaN(n) ? 1 : n))
  }

  async function handleAddToCart() {
    if (!meetsMoq) return
    addItem({
      sku: product.id,
      slug: product.slug,
      name: product.name,
      image: product.image,
      mrp: product.mrp,
      color,
      size: Object.keys(sizeBreakdown)[0] || (product.sizes?.[0] || 'Assorted'),
      leadTime: product.dispatch,
      quantity: totalPairs,
      pairsPerCarton,
      sizeBreakdown,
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
    <div className="max-w-7xl mx-auto space-y-8 overflow-x-hidden">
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
        <div className="min-w-0">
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
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono font-bold text-slate-500 tracking-wider break-all">
              SKU: {product.sku || product.slug || (product.id || '').slice(0, 8)}
            </span>
            {product.verified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                <ShieldCheck className="h-3 w-3" /> Verified
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 break-words">{product.name}</h1>

          {(Number(product.reviews) > 0 || Number(product.sold) > 0) && (
            <div className="mt-3 flex items-center gap-4 flex-wrap text-sm">
              {Number(product.reviews) > 0 && (
                <span className="inline-flex items-center gap-1">
                  <span className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className={cn('h-4 w-4', i < Math.round(Number(product.rating)) ? 'fill-amber-400 text-amber-400' : 'text-slate-200')} />
                    ))}
                  </span>
                  <span className="font-semibold text-slate-900">{product.rating}</span>
                  <span className="text-slate-500">({product.reviews} reviews)</span>
                </span>
              )}
              {Number(product.reviews) > 0 && Number(product.sold) > 0 && (
                <span className="text-slate-300">·</span>
              )}
              {Number(product.sold) > 0 && (
                <span className="inline-flex items-center gap-1 text-slate-600">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  <span className="font-semibold text-slate-900">{Number(product.sold).toLocaleString('en-IN')}+ pairs</span> sold
                </span>
              )}
            </div>
          )}

          {/* Price */}
          <div className="mt-6 flex items-baseline gap-3 flex-wrap">
            <span className="text-4xl font-bold tracking-tight text-slate-900">{currency(product.mrp)}</span>
            <span className="text-sm text-slate-500">MRP · per pair</span>
          </div>

          {/* Chips: MOQ, Lead time */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <InfoChip icon={Package} label="MOQ (Minimum Order)"
              value={`${pairsPerCarton} pair${pairsPerCarton !== 1 ? 's' : ''} · 1 carton`} tone="blue" />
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

          {/* Order Quantity in cartons + locked per-size distribution
              -----------------------------------------------------------
              Retailer picks the number of cartons only (default 2). Per-size
              pairs are automatically computed from the manufacturer's ratio
              and rendered as a read-only table below. */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Order Quantity</span>
              <span className="text-[11px] text-slate-500">
                1 carton = <b className="text-slate-700">{pairsPerCarton}</b> pairs · Minimum <b className="text-slate-700">1</b> carton
              </span>
            </div>

            {/* Carton stepper */}
            <div className="rounded-2xl border-2 border-slate-200 p-4 flex items-center justify-between gap-3 bg-gradient-to-br from-slate-50 to-white">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Cartons</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  <b className="text-slate-900">{totalPairs}</b> pair{totalPairs === 1 ? '' : 's'} · <b className="text-slate-900">{currency(subtotal)}</b>
                  <span className="opacity-60"> ({currency(product.mrp)}/pair)</span>
                </div>
              </div>
              <div className="inline-flex items-stretch rounded-xl border-2 border-slate-200 overflow-hidden bg-white shrink-0">
                <button type="button" onClick={() => bumpCartons(-1)} aria-label="Decrease cartons"
                  className="h-11 w-11 grid place-items-center hover:bg-slate-50 text-slate-700 disabled:opacity-40"
                  disabled={cartons <= 1}>
                  <Minus className="h-4 w-4" />
                </button>
                <input value={cartons} onChange={(e) => setCartonsInput(e.target.value)}
                  inputMode="numeric" aria-label="Cartons"
                  className="h-11 w-16 text-center font-bold text-slate-900 border-x-2 border-slate-200 outline-none focus:bg-blue-50" />
                <button type="button" onClick={() => bumpCartons(1)} aria-label="Increase cartons"
                  className="h-11 w-11 grid place-items-center hover:bg-slate-50 text-slate-700">
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Locked per-size distribution (read-only). */}
            <div className="mt-3 rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 text-[10px] uppercase tracking-widest text-slate-500 font-bold flex items-center justify-between">
                <span>Size-wise Pair Distribution</span>
                <span className="text-[10px] text-slate-400 normal-case tracking-normal">Set by manufacturer · Locked</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-white text-slate-500">
                    <tr>
                      <th className="text-left px-4 py-2 font-semibold">Size</th>
                      {(product.sizes || []).map((s) => (
                        <th key={s} className="text-center px-3 py-2 font-semibold">{s}</th>
                      ))}
                      <th className="text-right px-4 py-2 font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="bg-slate-50/60 border-t border-slate-100">
                      <td className="px-4 py-2 text-slate-500">Per carton</td>
                      {(product.sizes || []).map((s) => (
                        <td key={s} className="text-center px-3 py-2 text-slate-700 font-mono">
                          {Number(distribution[s]) || 0}
                        </td>
                      ))}
                      <td className="text-right px-4 py-2 font-bold text-slate-700">{pairsPerCarton}</td>
                    </tr>
                    <tr className="border-t border-slate-100">
                      <td className="px-4 py-2 text-slate-500">Your order ({cartons} × cartons)</td>
                      {(product.sizes || []).map((s) => {
                        const val = Number(sizeBreakdown[s]) || 0
                        return (
                          <td key={s} className="text-center px-3 py-2">
                            <span className={cn(
                              'inline-flex min-w-[36px] justify-center rounded-md px-2 py-0.5 font-bold',
                              val > 0 ? 'bg-blue-50 text-blue-800 ring-1 ring-blue-200' : 'text-slate-400',
                            )}>{val}</span>
                          </td>
                        )
                      })}
                      <td className="text-right px-4 py-2 font-bold text-blue-800">{totalPairs}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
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
