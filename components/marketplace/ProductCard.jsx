'use client'

import { motion } from 'framer-motion'
import Image from 'next/image'
import Link from 'next/link'
import { Heart, GitCompare, FilePlus, Star, MapPin, ShieldCheck, Package, Clock, Check } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function ProductCard({ product, index = 0, saved, onToggleSave, compareOn, onToggleCompare }) {
  const p = product || {}
  // Safe defaults so a product record missing fields (e.g. cached from
  // localStorage or freshly-created via /api/products which uses a
  // slightly different schema) doesn't crash the entire page.
  const priceValue = Number(p.price ?? p.retailerPrice ?? p.mrp ?? 0)
  const mrpValue   = Number(p.mrp ?? p.retailerPrice ?? p.price ?? 0)
  const image      = p.image || p.images?.[0] || '/placeholder.png'
  const name       = p.name || 'Untitled Product'
  const slug       = p.slug || p.id || 'unknown'
  const manufacturerName     = p.manufacturer?.name || 'Unknown Seller'
  const manufacturerLocation = p.manufacturer?.location || '—'
  const colors     = Array.isArray(p.colors) ? p.colors : []
  const sizes      = Array.isArray(p.sizes)  ? p.sizes  : []
  const material   = p.material || '—'
  const rating     = p.rating ?? '4.5'
  const reviews    = p.reviews ?? 0
  const dispatch   = p.dispatch || 'Within 3 days'
  const moq        = p.moq ?? 5
  const discount   = Number(p.discount || 0)
  const readyStock = p.readyStock ?? true
  const verified   = p.verified ?? false

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.35, delay: (index % 12) * 0.03 }}>
      <div className="group relative rounded-2xl border border-slate-200 bg-white hover:shadow-xl hover:-translate-y-0.5 transition-all overflow-hidden">
        {/* Image */}
        <Link href={`/retailer/products/${slug}`} className="relative block aspect-[4/3] bg-slate-100 overflow-hidden">
          <Image src={image} alt={name} fill sizes="(min-width:1024px) 25vw, 50vw" loading="lazy" className="object-cover transition-transform duration-500 group-hover:scale-[1.06]" />
          {discount >= 40 && (
            <span className="absolute top-3 left-3 rounded-full bg-red-500 text-white text-[10px] font-bold px-2 py-0.5">-{discount}%</span>
          )}
          {readyStock === false ? (
            <>
              <span className="absolute top-3 right-3 rounded-full bg-red-500/95 text-white text-[10px] font-semibold px-2 py-0.5 backdrop-blur">Out of Stock</span>
              <span className="absolute inset-0 bg-white/40 pointer-events-none" aria-hidden="true" />
            </>
          ) : readyStock && (
            <span className="absolute top-3 right-3 rounded-full bg-emerald-500/95 text-white text-[10px] font-semibold px-2 py-0.5 backdrop-blur">Ready Stock</span>
          )}
          <button onClick={(e) => { e.preventDefault(); onToggleSave?.(p) }} aria-label="Save"
            className="absolute bottom-3 right-3 h-8 w-8 rounded-full bg-white/95 backdrop-blur border border-slate-200 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Heart className={cn('h-4 w-4', saved ? 'fill-red-500 text-red-500' : 'text-slate-500')} />
          </button>
        </Link>

        {/* Body */}
        <div className="p-4">
          <div className="flex items-center gap-1.5 text-[10px]">
            {verified && <ShieldCheck className="h-3 w-3 text-blue-600" />}
            <span className="text-slate-500 truncate">{manufacturerName}</span>
            <span className="text-slate-300">·</span>
            <MapPin className="h-3 w-3 text-slate-400" />
            <span className="text-slate-500 truncate">{manufacturerLocation}</span>
          </div>
          <Link href={`/retailer/products/${slug}`}><h3 className="mt-1.5 font-semibold text-slate-900 text-sm truncate hover:text-blue-600">{name}</h3></Link>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-bold text-slate-900">₹{priceValue.toLocaleString('en-IN')}</span>
            {mrpValue > priceValue && (
              <span className="text-xs text-slate-400 line-through">₹{mrpValue.toLocaleString('en-IN')}</span>
            )}
            <span className="ml-auto text-[10px] font-bold text-emerald-600 uppercase">/pair</span>
          </div>

          <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-600">
            <Badge variant="outline" className="rounded-full text-[10px] py-0 px-2">MOQ {moq}</Badge>
            <div className="flex items-center gap-0.5">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-slate-800">{rating}</span>
              <span className="text-slate-400">({reviews})</span>
            </div>
            <div className="ml-auto flex items-center gap-1 text-slate-500">
              <Clock className="h-3 w-3" /> {dispatch}
            </div>
          </div>

          <div className="mt-2 flex items-center gap-1.5">
            {colors.slice(0, 4).map((c) => (
              <span key={c} title={c} className="h-3 w-3 rounded-full ring-1 ring-slate-200" style={{ background: colorHex(c) }} />
            ))}
            <span className="text-[10px] text-slate-500 ml-1">{material}</span>
            <span className="ml-auto text-[10px] text-slate-500">{sizes.length} sizes</span>
          </div>

          <div className="mt-3 flex items-center gap-1.5">
            <Button asChild size="sm" className="flex-1 h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs">
              <Link href={`/retailer/products/${slug}`}>View Details</Link>
            </Button>
            <Button size="sm" variant="outline" className="h-8 rounded-lg text-xs px-2" title="Add to RFQ"><FilePlus className="h-3.5 w-3.5" /></Button>
            <Button size="sm" variant={compareOn ? 'default' : 'outline'} onClick={() => onToggleCompare?.(p)}
              className={cn('h-8 rounded-lg text-xs px-2', compareOn && 'bg-slate-900 hover:bg-slate-800 text-white')} title="Compare">
              {compareOn ? <Check className="h-3.5 w-3.5" /> : <GitCompare className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export function ProductCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <div className="aspect-[4/3] bg-slate-100 animate-pulse" />
      <div className="p-4 space-y-2">
        <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
        <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
        <div className="h-6 w-24 bg-slate-100 rounded animate-pulse" />
        <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
        <div className="h-8 w-full bg-slate-100 rounded animate-pulse" />
      </div>
    </div>
  )
}

function colorHex(name) {
  const map = { Black:'#111827', White:'#f8fafc', Brown:'#78350f', Blue:'#2563eb', Red:'#dc2626', Grey:'#64748b', Tan:'#c8a26b' }
  return map[name] || '#94a3b8'
}
