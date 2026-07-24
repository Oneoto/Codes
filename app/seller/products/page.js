'use client'

/**
 * Seller — My Products
 * ---------------------
 * Lists every product the signed-in manufacturer has uploaded, with:
 *   • Overview KPIs — Total, Live, Out of Stock
 *   • Search + Live/Out-of-stock filter
 *   • Inline toggle to mark a product Out of Stock / Back in Stock
 *
 * Fetches from `/api/products/mine`.  The stock toggle hits
 * `POST /api/seller/products/{id}/stock` with `{ readyStock: bool }`.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  Package, PackageCheck, PackageX, PlusCircle, Search, Loader2,
  CheckCircle2, XCircle, Ban, ChevronRight, ImageOff, Layers,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export default function SellerProductsPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')  // 'all' | 'live' | 'out'
  const [flash, setFlash] = useState(null)      // { type:'success'|'error', text:string }
  const [busy, setBusy] = useState({})          // { [productId]: true }

  async function load() {
    try {
      const r = await fetch('/api/products/mine', { credentials: 'include' })
      const d = await r.json()
      if (!d.ok) throw new Error(d.error || 'Failed to load products.')
      setProducts(Array.isArray(d.products) ? d.products : [])
      setError(null)
    } catch (e) {
      setError(e.message)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const stats = useMemo(() => {
    const total = products.length
    const live  = products.filter((p) => p.readyStock !== false).length
    const out   = total - live
    return { total, live, out }
  }, [products])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter((p) => {
      if (filter === 'live' && p.readyStock === false) return false
      if (filter === 'out'  && p.readyStock !== false) return false
      if (!q) return true
      return (
        (p.name || '').toLowerCase().includes(q) ||
        (p.sku  || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      )
    })
  }, [products, query, filter])

  async function toggleStock(product) {
    const nextReady = product.readyStock === false  // flip
    setBusy((b) => ({ ...b, [product.id]: true }))
    try {
      const r = await fetch(`/api/seller/products/${product.id}/stock`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ readyStock: nextReady }),
      })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Failed to update stock.')
      setProducts((list) => list.map((p) => (p.id === product.id ? { ...p, readyStock: nextReady } : p)))
      setFlash({
        type: 'success',
        text: nextReady
          ? `"${product.name}" is back in stock and visible to buyers.`
          : `"${product.name}" marked out of stock. Buyers won't be able to order it until you restock.`,
      })
    } catch (e) {
      setFlash({ type: 'error', text: e.message })
    } finally {
      setBusy((b) => { const n = { ...b }; delete n[product.id]; return n })
      setTimeout(() => setFlash(null), 4200)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Link href="/seller/dashboard" className="hover:text-slate-900">Dashboard</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-medium">My Products</span>
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Layers className="h-6 w-6 text-blue-600" /> My Products
          </h1>
          <p className="mt-1 text-sm text-slate-500">Manage your listed catalogue. Toggle stock in one click.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="rounded-xl h-10">
            <Link href="/seller/products/new-bulk"><Package className="h-4 w-4 mr-2" /> Add Bulk</Link>
          </Button>
          <Button asChild className="rounded-xl h-10 bg-blue-600 hover:bg-blue-700">
            <Link href="/seller/products/new-single"><PlusCircle className="h-4 w-4 mr-2" /> Add Product</Link>
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <Kpi label="Total Uploaded" value={stats.total} icon={Package}      tone="blue" />
        <Kpi label="Live"           value={stats.live}  icon={PackageCheck} tone="emerald" />
        <Kpi label="Out of Stock"   value={stats.out}   icon={PackageX}     tone="red" />
      </div>

      {/* Flash */}
      {flash && (
        <div className={cn(
          'rounded-xl border px-3 py-2.5 text-sm inline-flex items-start gap-2 w-full',
          flash.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800',
        )}>
          {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <XCircle className="h-4 w-4 shrink-0 mt-0.5" />}
          <span>{flash.text}</span>
        </div>
      )}

      {/* Toolbar */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product name, SKU or category…"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
            {[
              { k: 'all',  l: `All (${stats.total})` },
              { k: 'live', l: `Live (${stats.live})` },
              { k: 'out',  l: `Out (${stats.out})`  },
            ].map((f) => (
              <button
                key={f.k}
                onClick={() => setFilter(f.k)}
                className={cn(
                  'px-3 h-9 rounded-lg text-xs font-semibold transition-colors',
                  filter === f.k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800',
                )}
              >{f.l}</button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* List */}
      {loading ? (
        <div className="grid gap-3">
          {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : error ? (
        <Card className="rounded-2xl border-red-200 bg-red-50"><CardContent className="p-8 text-center text-red-800">
          <XCircle className="h-8 w-8 mx-auto text-red-500" />
          <div className="mt-2 font-semibold">{error}</div>
          <Button onClick={load} variant="outline" className="mt-3 rounded-xl">Try again</Button>
        </CardContent></Card>
      ) : filtered.length === 0 ? (
        <Card className="rounded-2xl border-slate-200"><CardContent className="p-10 text-center">
          <Package className="h-10 w-10 mx-auto text-slate-300" />
          <div className="mt-2 font-bold text-slate-900">No products {stats.total === 0 ? 'yet' : 'match your filters'}</div>
          <div className="text-sm text-slate-500 mt-1">
            {stats.total === 0
              ? 'Add your first product to get discovered by verified retailers.'
              : 'Try clearing filters or the search box.'}
          </div>
          {stats.total === 0 && (
            <Button asChild className="mt-4 rounded-xl bg-blue-600 hover:bg-blue-700 h-10">
              <Link href="/seller/products/new-single"><PlusCircle className="h-4 w-4 mr-2" /> Add your first product</Link>
            </Button>
          )}
        </CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {filtered.map((p) => (
            <ProductRow key={p.id} product={p} busy={!!busy[p.id]} onToggle={() => toggleStock(p)} />
          ))}
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Kpi({ label, value, icon: Icon, tone }) {
  const toneClasses = {
    blue:    { chip: 'from-blue-500 to-indigo-600' },
    emerald: { chip: 'from-emerald-500 to-teal-600' },
    red:     { chip: 'from-red-500 to-rose-600' },
  }[tone] || { chip: 'from-slate-500 to-slate-700' }
  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('h-11 w-11 rounded-xl grid place-items-center text-white shadow-sm bg-gradient-to-br', toneClasses.chip)}>
          <Icon className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
          <div className="text-xl font-bold text-slate-900">{value}</div>
        </div>
      </CardContent>
    </Card>
  )
}

function ProductRow({ product: p, busy, onToggle }) {
  const outOfStock = p.readyStock === false
  const image = (Array.isArray(p.images) && p.images[0]) || null

  return (
    <Card className={cn('rounded-2xl border-slate-200 overflow-hidden', outOfStock && 'bg-red-50/30 border-red-100')}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          {/* Thumbnail */}
          <div className="relative h-16 w-16 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
            {image ? (
              <Image src={image} alt={p.name} fill sizes="64px" className="object-cover" />
            ) : (
              <div className="h-full w-full grid place-items-center text-slate-300"><ImageOff className="h-6 w-6" /></div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="font-semibold text-slate-900 truncate">{p.name}</div>
              {outOfStock ? (
                <Badge variant="outline" className="rounded-full text-[10px] py-0 px-2 border-red-200 bg-red-100 text-red-700">
                  <Ban className="h-3 w-3 mr-1" /> Out of Stock
                </Badge>
              ) : (
                <Badge variant="outline" className="rounded-full text-[10px] py-0 px-2 border-emerald-200 bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Live
                </Badge>
              )}
            </div>
            <div className="mt-0.5 text-[11px] text-slate-500 flex items-center gap-2 flex-wrap">
              <span className="font-mono">{p.sku || '—'}</span>
              <span className="text-slate-300">·</span>
              <span>{p.category || 'Uncategorised'}</span>
              <span className="text-slate-300">·</span>
              <span>MOQ {p.moq ?? 5}</span>
            </div>
            <div className="mt-1.5 text-xs text-slate-600 inline-flex items-center gap-3 flex-wrap">
              <span>Base: <span className="font-bold text-slate-900">₹{Number(p.mrp || 0).toLocaleString('en-IN')}</span></span>
              <span>Retailer sees: <span className="font-bold text-blue-700">₹{Number(p.retailerPrice || 0).toLocaleString('en-IN')}</span></span>
              <span>You get: <span className="font-bold text-emerald-700">₹{Number(p.payoutPrice || 0).toLocaleString('en-IN')}</span></span>
            </div>
          </div>

          {/* Action */}
          <div className="shrink-0">
            <Button
              onClick={onToggle}
              disabled={busy}
              variant={outOfStock ? 'default' : 'outline'}
              className={cn(
                'rounded-xl h-10',
                outOfStock
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'border-red-200 text-red-700 hover:bg-red-50 hover:border-red-300',
              )}
            >
              {busy ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Updating…</>
              ) : outOfStock ? (
                <><PackageCheck className="h-4 w-4 mr-2" /> Mark Back In Stock</>
              ) : (
                <><PackageX className="h-4 w-4 mr-2" /> Mark Out of Stock</>
              )}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
