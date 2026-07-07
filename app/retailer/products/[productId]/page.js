'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound, useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight, ShieldCheck, MapPin, Star, Heart, GitCompare, Share2, Download,
  Truck, Package, Clock, Factory, Award, Phone, MessageSquare, FileText,
  Maximize2, Play, ZoomIn, Copy, ChevronLeft, Minus, Plus, X, ArrowRight,
  BadgeCheck, CalendarDays, ShoppingCart, CheckCircle2, Sparkles
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { PRODUCTS } from '@/lib/data/products'
import ProductCard from '@/components/marketplace/ProductCard'
import { cn } from '@/lib/utils'

/* ------------------------------ helpers ------------------------------ */
function colorHex(name) {
  const map = { Black:'#111827', White:'#f8fafc', Brown:'#78350f', Blue:'#2563eb', Red:'#dc2626', Grey:'#64748b', Tan:'#c8a26b' }
  return map[name] || '#94a3b8'
}

/* ------------------------------ Gallery ------------------------------ */
function ProductGallery({ product }) {
  const images = useMemo(() => [product.image, product.image, product.image, product.image, product.image], [product.image])
  const [i, setI] = useState(0)
  const [full, setFull] = useState(false)
  return (
    <div className="space-y-3">
      <div className="relative aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 group">
        <Image src={images[i]} alt={product.name} fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.05]" priority />
        <button onClick={() => setFull(true)} className="absolute top-3 right-3 h-9 w-9 grid place-items-center rounded-full bg-white/95 backdrop-blur border border-slate-200 opacity-0 group-hover:opacity-100 transition" aria-label="Zoom">
          <Maximize2 className="h-4 w-4 text-slate-700" />
        </button>
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {product.discount >= 40 && <Badge className="bg-red-500 hover:bg-red-500 text-white rounded-full">-{product.discount}% OFF</Badge>}
          {product.readyStock && <Badge className="bg-emerald-500 hover:bg-emerald-500 text-white rounded-full">Ready Stock</Badge>}
        </div>
        <button onClick={() => setI((v) => (v - 1 + images.length) % images.length)} className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/95 border border-slate-200 grid place-items-center opacity-0 group-hover:opacity-100" aria-label="Prev"><ChevronLeft className="h-4 w-4" /></button>
        <button onClick={() => setI((v) => (v + 1) % images.length)} className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/95 border border-slate-200 grid place-items-center opacity-0 group-hover:opacity-100" aria-label="Next"><ChevronRight className="h-4 w-4" /></button>
      </div>
      <div className="grid grid-cols-6 gap-2">
        {images.map((src, idx) => (
          <button key={idx} onClick={() => setI(idx)} className={cn('relative aspect-square rounded-xl overflow-hidden border-2', i === idx ? 'border-blue-600' : 'border-transparent hover:border-slate-300')}>
            <Image src={src} alt="" fill sizes="80px" className="object-cover" />
          </button>
        ))}
        <button className="relative aspect-square rounded-xl bg-slate-900 grid place-items-center text-white" title="Product video (soon)"><Play className="h-4 w-4" /></button>
      </div>

      <AnimatePresence>
        {full && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setFull(false)}
            className="fixed inset-0 z-50 bg-slate-900/85 backdrop-blur-sm grid place-items-center p-6">
            <button onClick={() => setFull(false)} className="absolute top-4 right-4 h-10 w-10 grid place-items-center rounded-full bg-white text-slate-900"><X className="h-5 w-5" /></button>
            <div className="relative w-[min(90vw,900px)] aspect-square">
              <Image src={images[i]} alt={product.name} fill className="object-contain" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------ Variant selector ------------------------------ */
function VariantSelector({ product, size, setSize, color, setColor }) {
  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-bold uppercase tracking-widest text-slate-500">Color</div>
          <span className="text-xs text-slate-600 font-medium">{color}</span>
        </div>
        <div className="flex gap-2">
          {product.colors.map((c) => (
            <button key={c} onClick={() => setColor(c)} title={c}
              className={cn('h-9 w-9 rounded-full ring-2 transition', color === c ? 'ring-blue-600 scale-105' : 'ring-slate-200 hover:ring-slate-400')}
              style={{ background: colorHex(c) }} />
          ))}
        </div>
      </div>
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-bold uppercase tracking-widest text-slate-500">Size (UK)</div>
          <a href="#docs" className="text-xs text-blue-600 font-semibold">Size chart</a>
        </div>
        <div className="flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <button key={s} onClick={() => setSize(s)}
              className={cn('h-10 min-w-10 px-3 rounded-lg border text-sm font-medium', size === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400')}>
              {s.replace('UK ','')}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------ Bulk pricing table ------------------------------ */
function BulkPricingTable({ product }) {
  const base = product.price
  const tiers = [
    { moq: product.moq, price: base },
    { moq: product.moq * 2, price: Math.round(base * 0.95) },
    { moq: product.moq * 10, price: Math.round(base * 0.9) },
    { moq: product.moq * 20, price: Math.round(base * 0.87), best: true },
  ]
  return (
    <div className="rounded-2xl border border-slate-200 overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60">
        <h3 className="font-semibold text-slate-900 text-sm">Bulk Pricing</h3>
      </div>
      <table className="w-full text-sm">
        <thead className="bg-white">
          <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
            <th className="px-4 py-2 font-semibold">Order size</th>
            <th className="px-4 py-2 font-semibold">Unit price</th>
            <th className="px-4 py-2 font-semibold">Discount</th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((t) => (
            <tr key={t.moq} className={cn('border-t border-slate-100', t.best && 'bg-blue-50')}>
              <td className="px-4 py-2.5 font-medium text-slate-900">{t.moq.toLocaleString('en-IN')}+ pairs {t.best && <Badge className="ml-2 bg-blue-600 hover:bg-blue-600 text-white text-[10px]">Best value</Badge>}</td>
              <td className="px-4 py-2.5 font-bold text-slate-900">₹{t.price.toLocaleString('en-IN')}</td>
              <td className="px-4 py-2.5 text-emerald-600 font-semibold">-{Math.round((1 - t.price / base) * 100)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ------------------------------ RFQ Drawer ------------------------------ */
function RFQDrawer({ open, onClose, product, quantity, variant }) {
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [rfqNumber, setRfqNumber] = useState('')

  // Reset on close
  function handleClose() {
    if (submitting) return
    onClose()
    setTimeout(() => { setSent(false); setError(''); setRfqNumber('') }, 300)
  }

  async function submit(e) {
    e.preventDefault()
    setError('')
    const form = new FormData(e.currentTarget)
    const payload = {
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        image: product.image,
        category: product.category,
        categorySlug: product.categorySlug,
      },
      manufacturer: product.manufacturer,
      quantity: Number(form.get('quantity')) || 0,
      targetPrice: form.get('targetPrice') ? Number(form.get('targetPrice')) : null,
      requiredBy: form.get('requiredBy') || null,
      notes: form.get('notes') || '',
      variant,
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/rfqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(data.error || 'Something went wrong. Please try again.')
      } else {
        setRfqNumber(data.rfq.rfqNumber)
        setSent(true)
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={(o) => !o && handleClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader><SheetTitle>Request Quote</SheetTitle></SheetHeader>
        {sent ? (
          <div className="py-12 text-center">
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="mx-auto h-14 w-14 rounded-full bg-emerald-100 grid place-items-center">
              <CheckCircle2 className="h-7 w-7 text-emerald-600" />
            </motion.div>
            <h3 className="mt-4 font-bold text-slate-900">RFQ sent successfully</h3>
            <p className="mt-1 text-sm text-slate-600">{product.manufacturer.name} will respond within 24 hours.</p>
            {rfqNumber && (
              <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-3 py-1 text-xs">
                <span className="text-slate-600">RFQ Number:</span>
                <span className="font-mono font-bold text-blue-700">{rfqNumber}</span>
              </div>
            )}
            <div className="mt-6 flex flex-col gap-2">
              <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700">
                <Link href="/retailer/rfqs">View all RFQs <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button variant="outline" onClick={handleClose} className="rounded-xl">Close</Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 flex items-center gap-3">
              <div className="relative h-14 w-14 rounded-lg overflow-hidden shrink-0">
                <Image src={product.image} alt="" fill className="object-cover" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 truncate">{product.name}</div>
                <div className="text-xs text-slate-500">{product.manufacturer.name} · MOQ {product.moq}</div>
              </div>
            </div>
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}
            <Field label="Quantity (pairs)" required><input name="quantity" type="number" defaultValue={quantity} min={product.moq} className="input" required /></Field>
            <Field label="Target price / pair (₹)"><input name="targetPrice" type="number" placeholder={String(product.price)} className="input" /></Field>
            <Field label="Required delivery date" required><input name="requiredBy" type="date" className="input" required min={new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString().slice(0, 10)} /></Field>
            <Field label="Additional notes"><textarea name="notes" rows={3} placeholder="Colour ratio, packaging, sample requirements…" className="input min-h-[80px]" /></Field>
            <Field label="Reference images (optional)"><input name="refs" type="file" multiple className="input file:mr-3 file:rounded file:border-0 file:bg-blue-600 file:text-white file:px-3 file:py-1 file:text-xs" /></Field>
            <Button type="submit" size="lg" disabled={submitting} className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold disabled:opacity-70">
              {submitting ? (<><span className="h-4 w-4 mr-2 rounded-full border-2 border-white/40 border-t-white animate-spin" /> Sending…</>) : (<>Send RFQ <ArrowRight className="ml-2 h-4 w-4" /></>)}
            </Button>
            <p className="text-[10px] text-slate-500 text-center">By sending, you agree to Procur&apos;s RFQ policy.</p>
            <style jsx>{`.input { width:100%; height:40px; padding:0 12px; border-radius:12px; border:1px solid #e2e8f0; font-size:14px; outline:none; }
              .input:focus { border-color:#2563eb; box-shadow:0 0 0 4px rgb(219 234 254); }
              textarea.input { padding: 8px 12px; height: auto; }`}</style>
          </form>
        )}
      </SheetContent>
    </Sheet>
  )
}
function Field({ label, required, children }) {
  return (
    <div>
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
      <div className="mt-1">{children}</div>
    </div>
  )
}

/* ------------------------------ Share menu ------------------------------ */
function ShareButton({ product }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const url = typeof window !== 'undefined' ? window.location.href : ''
  const text = `Check out ${product.name} on Procur`
  const options = [
    { label: 'Copy Link',  action: async () => { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600) } },
    { label: 'WhatsApp',   action: () => window.open(`https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`) },
    { label: 'Email',      action: () => window.open(`mailto:?subject=${encodeURIComponent(text)}&body=${encodeURIComponent(url)}`) },
    { label: 'LinkedIn',   action: () => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`) },
  ]
  return (
    <div className="relative">
      <Button variant="outline" size="icon" onClick={() => setOpen((o) => !o)} className="h-10 w-10 rounded-xl" title="Share"><Share2 className="h-4 w-4" /></Button>
      {open && (
        <div className="absolute right-0 top-full mt-2 z-20 w-44 rounded-xl border border-slate-200 bg-white shadow-lg p-1" onMouseLeave={() => setOpen(false)}>
          {options.map((o) => (
            <button key={o.label} onClick={() => { o.action(); if (o.label !== 'Copy Link') setOpen(false) }} className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-slate-50">
              {o.label === 'Copy Link' && copied ? <span className="inline-flex items-center gap-1.5 text-emerald-600"><CheckCircle2 className="h-3.5 w-3.5" /> Copied!</span> : o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------ PAGE ------------------------------ */
export default function ProductDetailsPage() {
  const params = useParams()
  const id = params?.productId
  const product = PRODUCTS.find((p) => p.slug === id || p.id === id)
  if (!product) return <NotFound />

  const [size, setSize] = useState(product.sizes[0])
  const [color, setColor] = useState(product.colors[0])
  const [qty, setQty] = useState(product.moq)
  const [saved, setSaved] = useState(false)
  const [rfqOpen, setRfqOpen] = useState(false)
  const [toast, setToast] = useState('')

  const total = qty * product.price
  const similar = PRODUCTS.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 8)

  function toggleSave() {
    setSaved((s) => !s)
    setToast(saved ? 'Removed from wishlist' : 'Saved to wishlist')
    setTimeout(() => setToast(''), 1800)
  }

  const specs = [
    ['Material', product.material], ['Upper Material', product.material], ['Sole Material', 'Rubber'],
    ['Closure Type', 'Lace-up'], ['Heel Type', 'Flat'], ['Weight', '380 g / pair'],
    ['Packaging', 'Individual box'], ['Country of Origin', 'India'],
    ['Manufacturing Capacity', '25,000 pairs / month'], ['Dispatch Time', product.dispatch],
    ['Warranty', '90 days manufacturing defects'], ['Certifications', 'BIS, ISO 9001'],
  ]

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
        <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/retailer/explore" className="hover:text-slate-900">Explore Products</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href={`/retailer/explore?cat=${product.categorySlug}`} className="hover:text-slate-900">{product.category}</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="font-semibold text-slate-900 truncate">{product.name}</span>
      </nav>

      {/* Header row: gallery + info + sticky purchase */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,45%)_minmax(0,55%)] gap-6">
        <ProductGallery product={product} />

        <div className="space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>SKU: <span className="font-mono font-semibold text-slate-700">{product.id}</span></span>
              <span>·</span><span>{product.category}</span>
              <span>·</span><span>{product.gender}</span>
            </div>
            <h1 className="mt-1.5 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">{product.name}</h1>
            <div className="mt-2 flex items-center gap-3">
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="font-semibold text-slate-900">{product.rating}</span>
                <span className="text-xs text-slate-500">({product.reviews} reviews)</span>
              </div>
              <span className="text-slate-300">·</span>
              <div className="text-xs text-slate-600 inline-flex items-center gap-1"><Package className="h-3 w-3" /> {product.sold}+ pairs sold</div>
            </div>
          </div>

          {/* Pricing */}
          <div className="rounded-2xl border border-slate-200 p-5 bg-gradient-to-br from-blue-50/40 to-white">
            <div className="flex items-baseline gap-3 flex-wrap">
              <span className="text-4xl font-bold text-slate-900">₹{product.price.toLocaleString('en-IN')}</span>
              <span className="text-lg text-slate-400 line-through">₹{product.mrp.toLocaleString('en-IN')}</span>
              <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 rounded-full">You save {product.discount}%</Badge>
            </div>
            <div className="mt-1 text-xs text-slate-500">Wholesale price per pair · GST 18% extra · MRP ₹{product.mrp}</div>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <MetaPill icon={Package} label="MOQ" value={`${product.moq} pairs`} />
              <MetaPill icon={Factory} label="Capacity" value="25K/mo" />
              <MetaPill icon={Clock} label="Lead time" value={product.dispatch} />
              <MetaPill icon={Truck} label="Stock" value={product.readyStock ? 'Ready' : 'Made to order'} />
            </div>
          </div>

          {/* Variants */}
          <VariantSelector product={product} size={size} setSize={setSize} color={color} setColor={setColor} />

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <Button size="lg" onClick={() => setRfqOpen(true)} className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg shadow-blue-600/25">
              <FileText className="h-4 w-4 mr-2" /> Request Quote
            </Button>
            <Button size="lg" variant="outline" onClick={toggleSave} className={cn('h-12 rounded-xl px-4', saved && 'border-red-200 text-red-600')}>
              <motion.span animate={saved ? { scale: [1, 1.4, 1] } : { scale: 1 }} transition={{ duration: 0.35 }}>
                <Heart className={cn('h-4 w-4 mr-2', saved && 'fill-red-500 text-red-500')} />
              </motion.span>
              {saved ? 'Saved' : 'Wishlist'}
            </Button>
            <Button size="lg" variant="outline" className="h-12 rounded-xl px-4"><GitCompare className="h-4 w-4 mr-2" /> Compare</Button>
            <ShareButton product={product} />
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <Button size="sm" variant="ghost" className="h-8 rounded-lg"><Phone className="h-3.5 w-3.5 mr-1.5" /> Contact Manufacturer</Button>
            <Button size="sm" variant="ghost" className="h-8 rounded-lg"><Download className="h-3.5 w-3.5 mr-1.5" /> Download Catalogue</Button>
            <Button size="sm" variant="ghost" className="h-8 rounded-lg"><MessageSquare className="h-3.5 w-3.5 mr-1.5" /> Chat</Button>
          </div>
        </div>
      </div>

      {/* Manufacturer card + Sticky purchase */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-6">
        <div className="space-y-6">
          {/* Manufacturer */}
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-5">
              <div className="flex items-start gap-4">
                <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 grid place-items-center text-white text-lg font-bold shrink-0">
                  {product.manufacturer.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">{product.manufacturer.name}</span>
                    {product.verified && <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 rounded-full"><BadgeCheck className="h-3 w-3 mr-1" /> Verified</Badge>}
                    <Badge variant="outline" className="rounded-full">GST Verified</Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {product.manufacturer.location}</span>
                    <span>·</span><span>Est. 2014 · 10 yrs</span>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="rounded-xl">View Profile <ArrowRight className="h-3 w-3 ml-1" /></Button>
              </div>
              <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                {[
                  { l: 'Response Rate',  v: '96%',  a: 'bg-emerald-50 text-emerald-700' },
                  { l: 'Avg. Response',  v: '2h',   a: 'bg-blue-50 text-blue-700' },
                  { l: 'On-time Delivery', v: '92%', a: 'bg-violet-50 text-violet-700' },
                  { l: 'Total Products', v: '184',  a: 'bg-amber-50 text-amber-700' },
                ].map((k) => (
                  <div key={k.l} className={cn('rounded-xl p-3', k.a)}>
                    <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">{k.l}</div>
                    <div className="text-base font-bold mt-0.5">{k.v}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Bulk pricing */}
          <BulkPricingTable product={product} />

          {/* Specs */}
          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/60"><h3 className="font-semibold text-slate-900 text-sm">Specifications</h3></div>
            <div className="grid sm:grid-cols-2">
              {specs.map(([k, v], i) => (
                <div key={k} className={cn('flex justify-between gap-3 px-4 py-2.5 text-sm', i % 2 === 0 && 'bg-slate-50/50', 'border-b border-slate-100 last:border-b-0')}>
                  <span className="text-slate-500">{k}</span><span className="font-medium text-slate-900 text-right">{v}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery */}
          <Card className="rounded-2xl border-slate-200"><CardContent className="p-5">
            <h3 className="font-semibold text-slate-900 mb-3">Delivery Information</h3>
            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <DeliveryStat icon={Clock}    l="Dispatch"     v={product.dispatch} />
              <DeliveryStat icon={Truck}    l="Est. Delivery" v="3-9 days" />
              <DeliveryStat icon={Package}  l="Partners"     v="Delhivery, BlueDart" />
              <DeliveryStat icon={MapPin}   l="Coverage"     v="Pan-India (28K PIN codes)" />
            </div>
            <div className="mt-4 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">Return policy:</span> Defective goods can be returned within 7 days of delivery. Consumer-side returns not accepted for wholesale orders.
            </div>
          </CardContent></Card>

          {/* Description */}
          <Card className="rounded-2xl border-slate-200"><CardContent className="p-5">
            <h3 className="font-semibold text-slate-900 mb-3">About this product</h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              The <b>{product.name}</b> is manufactured by {product.manufacturer.name} out of {product.manufacturer.location}. Made from premium
              {' '}{product.material.toLowerCase()} uppers with a durable rubber outsole and reinforced stitching, this footwear is engineered
              for the Indian wholesale market with year-round comfort and long-lasting build quality.
            </p>
            <ul className="mt-3 grid sm:grid-cols-2 gap-y-1.5 gap-x-6 text-sm text-slate-700">
              {['Anti-skid rubber outsole','Moisture-wicking lining','Reinforced double-stitching','Cushioned insole for comfort','Available in 6 sizes','Individual box packaging'].map((f) => (
                <li key={f} className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" /> {f}</li>
              ))}
            </ul>
            <div className="mt-4 rounded-xl border border-slate-100 p-3">
              <div className="text-xs font-semibold text-slate-900 mb-1">Care instructions</div>
              <p className="text-xs text-slate-600">Wipe with a soft dry cloth. Do not machine wash. Store in a cool, dry place away from direct sunlight.</p>
            </div>
          </CardContent></Card>

          {/* Documents */}
          <Card id="docs" className="rounded-2xl border-slate-200"><CardContent className="p-5">
            <h3 className="font-semibold text-slate-900 mb-3">Documents</h3>
            <div className="grid sm:grid-cols-2 gap-2">
              {[
                ['Product Catalogue', 'PDF', '4.2 MB'],
                ['Technical Datasheet', 'PDF', '1.1 MB'],
                ['Size Chart', 'PDF', '340 KB'],
                ['Compliance (BIS, ISO)', 'PDF', '720 KB'],
              ].map(([n, t, s]) => (
                <button key={n} className="flex items-center gap-3 rounded-xl border border-slate-200 hover:border-blue-300 hover:shadow-sm bg-white p-3 text-left transition">
                  <div className="h-9 w-9 rounded-lg bg-red-100 text-red-600 grid place-items-center font-bold text-[10px]">{t}</div>
                  <div className="flex-1 min-w-0"><div className="text-sm font-semibold text-slate-900 truncate">{n}</div><div className="text-[10px] text-slate-500">{s}</div></div>
                  <Download className="h-4 w-4 text-slate-400" />
                </button>
              ))}
            </div>
          </CardContent></Card>

          {/* Reviews */}
          <Card className="rounded-2xl border-slate-200"><CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-slate-900">Ratings &amp; Reviews</h3>
              <select className="text-xs h-8 rounded-lg border border-slate-200 px-2"><option>Latest</option><option>Highest Rating</option><option>Lowest Rating</option></select>
            </div>
            <div className="grid md:grid-cols-[220px,1fr] gap-6">
              <div className="text-center">
                <div className="text-5xl font-bold text-slate-900">{product.rating}</div>
                <div className="flex items-center justify-center gap-1 text-amber-400 my-1">
                  {[...Array(5)].map((_, i) => <Star key={i} className={cn('h-4 w-4', i < Math.round(product.rating) ? 'fill-current' : 'fill-slate-200 text-slate-200')} />)}
                </div>
                <div className="text-xs text-slate-500">{product.reviews} verified reviews</div>
              </div>
              <div className="space-y-1.5">
                {[5,4,3,2,1].map((n) => (
                  <div key={n} className="flex items-center gap-2 text-xs">
                    <span className="w-3 text-slate-600">{n}</span>
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-amber-400 rounded-full" style={{ width: `${[65,22,8,3,2][5-n]}%` }} /></div>
                    <span className="w-8 text-right text-slate-500">{[65,22,8,3,2][5-n]}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-6 space-y-4">
              {[
                { n: 'Rajesh K.', c: 'Delhi',  r: 5, t: 'Great quality for wholesale. Bought 500 pairs, sold out in 2 weeks.', v: true },
                { n: 'Priya M.',  c: 'Jaipur', r: 4, t: 'Comfortable and durable. Some minor stitching issues on 3 pairs.',   v: true },
              ].map((r, i) => (
                <div key={i} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-slate-200 grid place-items-center font-bold text-slate-700 text-xs">{r.n[0]}</div>
                    <div className="text-sm font-semibold text-slate-900">{r.n}</div>
                    <span className="text-xs text-slate-500">· {r.c}</span>
                    {r.v && <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 rounded-full text-[10px]">Verified purchase</Badge>}
                    <div className="ml-auto flex items-center gap-0.5 text-amber-400">{[...Array(r.r)].map((_, k) => <Star key={k} className="h-3 w-3 fill-current" />)}</div>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{r.t}</p>
                </div>
              ))}
            </div>
          </CardContent></Card>

          {/* Similar products */}
          <section>
            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-3">Similar Products</h2>
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
              {similar.map((p) => (
                <div key={p.id} className="min-w-[240px] max-w-[240px]"><ProductCard product={p} /></div>
              ))}
            </div>
          </section>

          {/* Recommendations */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">Recommended for You</h2>
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full inline-flex items-center gap-1"><Sparkles className="h-3 w-3" /> AI Picks</span>
            </div>
            <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
              {PRODUCTS.slice(0, 8).map((p) => (
                <div key={p.id + '-rec'} className="min-w-[240px] max-w-[240px]"><ProductCard product={p} /></div>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky purchase card (desktop) */}
        <aside className="hidden lg:block">
          <div className="sticky top-[92px] rounded-2xl border border-slate-200 bg-white shadow-lg p-5 space-y-4">
            <div>
              <div className="text-xs text-slate-500">Wholesale price</div>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-bold text-slate-900">₹{product.price.toLocaleString('en-IN')}</span>
                <span className="text-sm text-slate-400 line-through">₹{product.mrp.toLocaleString('en-IN')}</span>
              </div>
              <div className="text-[10px] text-emerald-600 font-semibold uppercase tracking-wider">GST 18% extra</div>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-2"><div className="text-[10px] text-slate-500 uppercase font-semibold">MOQ</div><div className="font-bold text-slate-900">{product.moq}</div></div>
              <div className="rounded-lg bg-slate-50 p-2"><div className="text-[10px] text-slate-500 uppercase font-semibold">Variant</div><div className="font-bold text-slate-900 truncate">{color} · {size.replace('UK ','')}</div></div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1">Quantity (pairs)</div>
              <div className="flex items-center gap-2">
                <button onClick={() => setQty((q) => Math.max(product.moq, q - product.moq))} className="h-10 w-10 rounded-lg border border-slate-200 grid place-items-center hover:bg-slate-50"><Minus className="h-4 w-4" /></button>
                <input type="number" value={qty} onChange={(e) => setQty(Math.max(product.moq, +e.target.value || product.moq))} className="flex-1 h-10 text-center rounded-lg border border-slate-200 font-semibold" />
                <button onClick={() => setQty((q) => q + product.moq)} className="h-10 w-10 rounded-lg border border-slate-200 grid place-items-center hover:bg-slate-50"><Plus className="h-4 w-4" /></button>
              </div>
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-100 p-3">
              <div className="flex items-center justify-between text-xs text-slate-600"><span>Subtotal ({qty} pairs)</span><span className="font-semibold text-slate-900">₹{total.toLocaleString('en-IN')}</span></div>
              <div className="flex items-center justify-between text-xs text-slate-600 mt-1"><span>GST 18%</span><span className="font-semibold text-slate-900">₹{Math.round(total * 0.18).toLocaleString('en-IN')}</span></div>
              <div className="mt-2 pt-2 border-t border-blue-200 flex items-baseline justify-between"><span className="text-xs text-slate-700 font-semibold">Total</span><span className="text-lg font-bold text-blue-700">₹{Math.round(total * 1.18).toLocaleString('en-IN')}</span></div>
            </div>
            <Button size="lg" onClick={() => setRfqOpen(true)} className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg shadow-blue-600/25">
              <FileText className="h-4 w-4 mr-2" /> Request Quote
            </Button>
            <Button size="lg" variant="outline" onClick={toggleSave} className="w-full h-11 rounded-xl">
              <Heart className={cn('h-4 w-4 mr-2', saved && 'fill-red-500 text-red-500')} /> {saved ? 'Saved' : 'Add to Wishlist'}
            </Button>
            <div className="flex items-center justify-center gap-2 text-[10px] text-slate-500">
              <ShieldCheck className="h-3 w-3 text-blue-600" /> Secure escrow · Verified supplier · GST compliant
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile sticky action bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 shadow-lg px-4 py-3 flex items-center gap-3">
        <div>
          <div className="text-[10px] text-slate-500 uppercase font-semibold">Total</div>
          <div className="font-bold text-slate-900">₹{Math.round(total * 1.18).toLocaleString('en-IN')}</div>
        </div>
        <Button onClick={() => setRfqOpen(true)} className="flex-1 h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">Request Quote <ArrowRight className="h-4 w-4 ml-2" /></Button>
      </div>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }}
            className="fixed bottom-24 lg:bottom-6 left-1/2 -translate-x-1/2 z-40 rounded-full bg-slate-900 text-white text-xs font-medium px-4 py-2 shadow-lg">
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <RFQDrawer open={rfqOpen} onClose={() => setRfqOpen(false)} product={product} quantity={qty} variant={{ color, size }} />
    </div>
  )
}

function MetaPill({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-white px-3 py-2">
      <div className="flex items-center gap-1.5 text-slate-500 text-[10px] uppercase font-semibold"><Icon className="h-3 w-3" /> {label}</div>
      <div className="mt-0.5 text-sm font-bold text-slate-900">{value}</div>
    </div>
  )
}

function DeliveryStat({ icon: Icon, l, v }) {
  return (
    <div className="rounded-xl border border-slate-100 p-3">
      <Icon className="h-4 w-4 text-blue-600" />
      <div className="mt-1.5 text-[10px] uppercase font-semibold text-slate-500 tracking-wider">{l}</div>
      <div className="text-sm font-semibold text-slate-900">{v}</div>
    </div>
  )
}

/* ------------------------------ Not found ------------------------------ */
function NotFound() {
  return (
    <div className="min-h-[60vh] grid place-items-center p-6">
      <div className="text-center max-w-md">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-slate-100 grid place-items-center"><Package className="h-8 w-8 text-slate-400" /></div>
        <h2 className="mt-4 text-2xl font-bold text-slate-900">Product not found</h2>
        <p className="mt-1 text-sm text-slate-500">This SKU may have been discontinued or removed by the manufacturer.</p>
        <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700"><Link href="/retailer/explore">Back to Explore <ArrowRight className="h-4 w-4 ml-2" /></Link></Button>
      </div>
    </div>
  )
}
