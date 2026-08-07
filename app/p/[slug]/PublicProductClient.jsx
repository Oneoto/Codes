'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronRight, Package, Truck, ShieldCheck, Store, Lock, Copy, Check,
  Share2, MessageCircle, ArrowRight, MapPin, Ruler, Palette, Boxes,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

export default function PublicProductClient({ product, canSeePrice, isRetailer }) {
  const [imgIdx, setImgIdx] = useState(0)
  const [copied, setCopied] = useState(false)
  const [shareUrl, setShareUrl] = useState('')

  useEffect(() => {
    if (typeof window !== 'undefined') setShareUrl(window.location.href)
  }, [])

  const gallery = useMemo(() => {
    const imgs = (product.images || []).filter(Boolean)
    if (imgs.length === 0) return ['/procur-logo.png']
    return imgs
  }, [product.images])

  const pairsPerCarton = Math.max(1, Number(product.pairsPerCarton) || 16)
  const distribution   = product.sizeDistribution || {}

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch { /* clipboard blocked — fall back to prompt */ }
  }

  async function nativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Check out ${product.name} on Procur — ${product.sellerName || 'verified wholesale'}.`,
          url: shareUrl,
        })
      } catch { /* user dismissed */ }
    } else {
      copyLink()
    }
  }

  const whatsappHref = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(`${product.name} on Procur — ${shareUrl}`)}`
    : '#'

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Compact top nav for anonymous visitors so the link feels like a real
          shareable page — not the retailer app shell. */}
      <header className="sticky top-0 z-30 backdrop-blur bg-white/85 border-b border-slate-200">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
          <Link href="/" className="inline-flex items-center gap-2 font-bold text-slate-900">
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 grid place-items-center text-white text-xs">P</span>
            <span className="tracking-tight">Procur</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="rounded-xl hidden sm:inline-flex">
              <Link href="/categories">Browse</Link>
            </Button>
            {canSeePrice ? (
              <Button asChild size="sm" className="rounded-xl bg-slate-900 hover:bg-slate-800">
                <Link href={isRetailer ? `/retailer/products/${product.slug || product.id}` : '/admin/products'}>
                  {isRetailer ? 'Order now' : 'Open in Admin'} <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            ) : (
              <Button asChild size="sm" className="rounded-xl bg-blue-600 hover:bg-blue-700">
                <Link href={`/login?next=${encodeURIComponent(`/p/${product.slug || product.id}`)}`}>
                  Sign in
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 md:py-10 space-y-8">
        {/* Breadcrumb */}
        <nav className="text-xs text-slate-500 flex items-center gap-1 flex-wrap">
          <Link href="/" className="hover:text-slate-900">Procur</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href="/categories" className="hover:text-slate-900">Categories</Link>
          {product.category && (
            <>
              <ChevronRight className="h-3 w-3" />
              <Link href={`/categories/${product.categorySlug || ''}`} className="hover:text-slate-900">
                {product.category}
              </Link>
            </>
          )}
          <ChevronRight className="h-3 w-3" />
          <span className="text-slate-900 font-medium truncate">{product.name}</span>
        </nav>

        <div className="grid lg:grid-cols-2 gap-6 lg:gap-10">
          {/* Gallery */}
          <div>
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
              <Image
                key={imgIdx}
                src={gallery[imgIdx]}
                alt={product.name}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
                priority
                unoptimized
              />
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {product.readyStock !== false && (
                  <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white shadow-md">Ready Stock</Badge>
                )}
                {product.sellerVerified && (
                  <Badge className="bg-blue-600 hover:bg-blue-600 text-white shadow-md inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Verified Seller
                  </Badge>
                )}
              </div>
            </div>
            {gallery.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2">
                {gallery.slice(0, 5).map((src, i) => (
                  <button
                    key={i}
                    onClick={() => setImgIdx(i)}
                    aria-label={`Preview image ${i + 1}`}
                    className={cn(
                      'relative aspect-square rounded-xl overflow-hidden border-2 bg-white transition',
                      imgIdx === i ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200 hover:border-slate-400'
                    )}
                  >
                    <Image src={src} alt="" fill sizes="120px" className="object-cover" unoptimized />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-mono font-bold text-slate-500 tracking-wider">SKU · {product.sku || product.id?.slice(0, 8)}</span>
              {product.category && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  {product.category}
                </span>
              )}
              {product.gender && (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 text-purple-700 border border-purple-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  {product.gender}
                </span>
              )}
            </div>
            <h1 className="mt-2 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">{product.name}</h1>

            {/* Seller row */}
            {product.sellerName && (
              <div className="mt-3 inline-flex items-center gap-2 text-sm">
                <Store className="h-4 w-4 text-slate-500" />
                {product.sellerSlug ? (
                  <Link href={`/store/${product.sellerSlug}`} className="font-semibold text-slate-800 hover:text-blue-700 underline decoration-dotted underline-offset-2">
                    {product.sellerName}
                  </Link>
                ) : (
                  <span className="font-semibold text-slate-800">{product.sellerName}</span>
                )}
                {(product.sellerCity || product.sellerState) && (
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {[product.sellerCity, product.sellerState].filter(Boolean).join(', ')}
                  </span>
                )}
              </div>
            )}

            {/* Price block — gated */}
            <div className="mt-6">
              {canSeePrice ? (
                <div className="flex items-baseline gap-3 flex-wrap">
                  <span className="text-4xl font-bold tracking-tight text-slate-900">{currency(product.retailerPrice || product.mrp)}</span>
                  <span className="text-sm text-slate-500">per pair · wholesale</span>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-5 flex items-center gap-4">
                  <div className="h-11 w-11 rounded-xl bg-white grid place-items-center shrink-0 border border-blue-100">
                    <Lock className="h-5 w-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-slate-900">Sign in to see wholesale price</div>
                    <div className="text-xs text-slate-600 mt-0.5">B2B pricing is visible only to verified retailers on Procur.</div>
                  </div>
                  <Button asChild size="sm" className="rounded-xl bg-blue-600 hover:bg-blue-700 shrink-0">
                    <Link href={`/login?next=${encodeURIComponent(`/p/${product.slug || product.id}`)}`}>
                      Sign in
                    </Link>
                  </Button>
                </div>
              )}
            </div>

            {/* Chips */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <InfoChip icon={Boxes} label="Carton size" value={`${pairsPerCarton} pairs`} tone="blue" />
              <InfoChip icon={Truck} label="Lead time"  value={product.dispatch || 'Within 3 days'} tone="violet" />
            </div>

            {/* Colors */}
            {(product.colors || []).length > 0 && (
              <div className="mt-6">
                <div className="text-[11px] uppercase tracking-widest text-slate-500 font-bold inline-flex items-center gap-1 mb-2">
                  <Palette className="h-3 w-3" /> Colors available
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c) => (
                    <span key={c} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 h-9 text-xs font-semibold text-slate-800">
                      <span className={cn('h-4 w-4 rounded-full border', colorToStyle(c))} />
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {(product.sizes || []).length > 0 && (
              <div className="mt-5">
                <div className="text-[11px] uppercase tracking-widest text-slate-500 font-bold inline-flex items-center gap-1 mb-2">
                  <Ruler className="h-3 w-3" /> Sizes
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {product.sizes.map((s) => (
                    <span key={s} className="inline-grid place-items-center rounded-lg border border-slate-200 bg-white px-2 h-8 min-w-[36px] text-xs font-bold text-slate-800">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* CTA */}
            <div className="mt-7 flex flex-col sm:flex-row gap-3">
              {canSeePrice ? (
                <Button asChild size="lg" className="flex-1 h-14 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-lg shadow-blue-500/30">
                  <Link href={isRetailer ? `/retailer/products/${product.slug || product.id}` : '/admin/products'}>
                    {isRetailer ? 'Order in cartons' : 'Open in Admin'} <ArrowRight className="h-4 w-4 ml-2" />
                  </Link>
                </Button>
              ) : (
                <Button asChild size="lg" className="flex-1 h-14 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-lg shadow-blue-500/30">
                  <Link href={`/login?next=${encodeURIComponent(`/p/${product.slug || product.id}`)}`}>
                    <Lock className="h-4 w-4 mr-2" /> Sign in to order
                  </Link>
                </Button>
              )}
              <Button onClick={nativeShare} size="lg" variant="outline"
                className="h-14 rounded-xl border-2 border-slate-900 text-slate-900 hover:bg-slate-900 hover:text-white font-semibold">
                <Share2 className="h-4 w-4 mr-2" /> Share
              </Button>
            </div>

            {/* Share row — always visible copy + WhatsApp */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 flex items-center gap-2">
              <div className="flex-1 min-w-0 text-xs text-slate-600 truncate font-mono">{shareUrl || 'Loading link…'}</div>
              <button onClick={copyLink}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 h-9 text-xs font-semibold text-slate-700">
                {copied ? <><Check className="h-3.5 w-3.5 text-emerald-600" /> Copied</> : <><Copy className="h-3.5 w-3.5" /> Copy link</>}
              </button>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white px-3 h-9 text-xs font-semibold">
                <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
              </a>
            </div>

            <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5" />
              GST invoice · Verified sellers · 30-day defect replacement
            </div>
          </div>
        </div>

        {/* Description */}
        {product.description && (
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-6 md:p-8">
              <h2 className="text-lg font-bold text-slate-900">Product Description</h2>
              <p className="mt-3 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{product.description}</p>
              <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                <SpecItem label="Material" value={product.material || '—'} />
                <SpecItem label="Category" value={product.category || '—'} />
                <SpecItem label="Gender"   value={product.gender || 'Unisex'} />
                <SpecItem label="Carton"   value={`${pairsPerCarton} pairs`} />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Size distribution (public info — no prices) */}
        {Object.keys(distribution).length > 0 && (
          <Card className="rounded-2xl border-slate-200">
            <CardContent className="p-6 md:p-8">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-lg font-bold text-slate-900">Size-wise Distribution</h2>
                <span className="text-[11px] text-slate-500">Per carton · Locked by manufacturer</span>
              </div>
              <div className="mt-3 overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-500">
                    <tr>
                      <th className="text-left px-4 py-2 font-semibold">Size</th>
                      {(product.sizes || []).map((s) => (
                        <th key={s} className="text-center px-3 py-2 font-semibold">{s}</th>
                      ))}
                      <th className="text-right px-4 py-2 font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-slate-100">
                      <td className="px-4 py-2 text-slate-500">Pairs in one carton</td>
                      {(product.sizes || []).map((s) => (
                        <td key={s} className="text-center px-3 py-2 text-slate-800 font-mono font-bold">
                          {Number(distribution[s]) || 0}
                        </td>
                      ))}
                      <td className="text-right px-4 py-2 font-bold text-slate-900">{pairsPerCarton}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Foot CTA */}
        <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-blue-900 text-white p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6">
          <div className="flex-1">
            <div className="text-xs uppercase tracking-widest opacity-70 font-bold">Buy in bulk on Procur</div>
            <h3 className="mt-1 text-xl md:text-2xl font-bold">India’s premium B2B footwear marketplace</h3>
            <p className="mt-1 text-sm opacity-80">Verified manufacturers · GST invoicing · Ready stock · Nationwide dispatch.</p>
          </div>
          {!canSeePrice && (
            <Button asChild size="lg" className="rounded-xl bg-white text-slate-900 hover:bg-slate-100">
              <Link href={`/login?next=${encodeURIComponent(`/p/${product.slug || product.id}`)}`}>
                Sign in to see price <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      <footer className="mt-10 py-8 border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between flex-wrap gap-3 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} Procur. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link href="/store" className="hover:text-slate-900">Sellers</Link>
            <Link href="/categories" className="hover:text-slate-900">Categories</Link>
            <Link href="/support" className="hover:text-slate-900">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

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
    Green: 'bg-emerald-600 border-emerald-600',
    Grey:  'bg-slate-400 border-slate-400',
    Gray:  'bg-slate-400 border-slate-400',
    Tan:   'bg-amber-300 border-amber-300',
    Pink:  'bg-pink-500 border-pink-500',
    Beige: 'bg-amber-100 border-amber-200',
  }
  return map[name] || 'bg-slate-200 border-slate-200'
}
