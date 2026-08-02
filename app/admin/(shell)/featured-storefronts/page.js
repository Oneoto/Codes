'use client'

/**
 * Admin — Featured Storefronts
 * ----------------------------
 * Curate which manufacturer storefronts are pinned to the top of /store.
 *
 * UI:
 *   • Left column: currently pinned sellers (drag order via number input) —
 *     click "Save order" to persist.
 *   • Right column: all sellers with a slug — search + one-tap Feature button.
 *   • Featured sellers are visually badged with a Star.
 *
 * Backing endpoints:
 *   GET  /api/admin/storefronts
 *   POST /api/admin/storefronts/[id]/feature   body { featured, order }
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Star, Search, ShieldCheck, Package, Loader2, Store, ExternalLink,
  Save, X, Plus, MapPin,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const MAX_FEATURED = 6

export default function FeaturedStorefrontsPage() {
  const [rows, setRows]       = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ]             = useState('')
  const [saving, setSaving]   = useState({}) // id -> bool
  const [orderDraft, setOrderDraft] = useState({}) // id -> number

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      const r = await fetch(`/api/admin/storefronts?${params}`, { credentials: 'include' })
      const d = await r.json()
      if (r.ok && d.ok) setRows(d.items || [])
    } catch {} finally { setLoading(false) }
  }, [q])

  useEffect(() => { load() }, [load])

  const featured = useMemo(
    () => rows.filter((r) => r.featured).sort((a, b) => (a.featuredOrder || 0) - (b.featuredOrder || 0)),
    [rows],
  )
  const rest = useMemo(() => rows.filter((r) => !r.featured), [rows])

  async function toggleFeature(id, next, order) {
    setSaving((m) => ({ ...m, [id]: true }))
    try {
      const r = await fetch(`/api/admin/storefronts/${id}/feature`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: next, order }),
      })
      const d = await r.json()
      if (r.ok && d.ok) {
        toast.success(next ? 'Pinned as featured' : 'Removed from featured')
        setRows((rs) => rs.map((x) => x.id === id
          ? { ...x, featured: d.seller.featured, featuredOrder: d.seller.featuredOrder }
          : x))
        setOrderDraft((m) => { const c = { ...m }; delete c[id]; return c })
      } else {
        toast.error(d.error || 'Update failed')
      }
    } catch {
      toast.error('Network error')
    } finally {
      setSaving((m) => ({ ...m, [id]: false }))
    }
  }

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Star className="h-6 w-6 text-amber-500 fill-amber-500" /> Featured Storefronts
          </h1>
          <p className="text-sm text-slate-500 mt-1">Pin up to {MAX_FEATURED} manufacturer storefronts to the top of the public <Link href="/store" target="_blank" className="text-blue-700 hover:underline">/store</Link> directory.</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Pinned</div>
          <div className="text-2xl font-bold font-mono text-slate-900">{featured.length}<span className="text-sm text-slate-400 font-normal">/{MAX_FEATURED}</span></div>
        </div>
      </div>

      {/* Featured pinned list */}
      <Card className="rounded-2xl border-amber-200 shadow-sm bg-amber-50/40">
        <CardContent className="p-4 md:p-5">
          <h2 className="text-sm font-bold uppercase tracking-widest text-amber-800 mb-3 inline-flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> Currently pinned
          </h2>
          {featured.length === 0 ? (
            <div className="text-sm text-slate-600 py-2">Nothing pinned yet. Feature a seller from the list below to give them the top spot.</div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {featured.map((s) => {
                const draft = orderDraft[s.id]
                const hasDraft = draft != null && Number(draft) !== Number(s.featuredOrder || 0)
                const initial = (s.name || 'M').charAt(0).toUpperCase()
                return (
                  <div key={s.id} className="rounded-xl bg-white border border-amber-200 p-3 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-amber-400 to-orange-500 text-white text-sm font-bold grid place-items-center shrink-0 overflow-hidden">
                      {s.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={s.logoUrl} alt="" className="h-full w-full object-cover" />
                      ) : initial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 truncate flex items-center gap-1.5">
                        {s.name}
                        {s.verified && <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono truncate">/store/{s.slug}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="text-[10px] uppercase font-bold text-slate-500">Order</label>
                      <input
                        type="number"
                        value={draft ?? s.featuredOrder ?? 0}
                        onChange={(e) => setOrderDraft((m) => ({ ...m, [s.id]: Number(e.target.value) }))}
                        className="h-8 w-16 rounded-md border border-slate-200 text-xs text-center font-mono focus:outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100"
                        min={0} max={9999}
                      />
                      {hasDraft && (
                        <Button size="sm" className="h-8 rounded-md bg-amber-600 hover:bg-amber-700" disabled={!!saving[s.id]}
                          onClick={() => toggleFeature(s.id, true, Number(draft))}>
                          {saving[s.id] ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                        </Button>
                      )}
                      <Button size="sm" variant="outline" className="h-8 rounded-md text-red-600 hover:bg-red-50" disabled={!!saving[s.id]}
                        onClick={() => toggleFeature(s.id, false)}>
                        <X className="h-3 w-3 mr-1" /> Unpin
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Search */}
      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-3 md:p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search all manufacturer storefronts by name, slug or city…"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
          </div>
        </CardContent>
      </Card>

      {/* All sellers */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-slate-500 inline-flex items-center gap-2 justify-center w-full">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading storefronts…
            </div>
          ) : rest.length === 0 && featured.length === 0 ? (
            <div className="p-12 text-center">
              <Store className="h-10 w-10 mx-auto text-slate-300" />
              <div className="mt-3 text-lg font-bold text-slate-900">No storefronts yet</div>
              <div className="text-sm text-slate-500 mt-1">Manufacturers appear here once they land on their first storefront URL.</div>
            </div>
          ) : rest.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">Every listed storefront is already featured. Search above to find others.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-[10px] uppercase tracking-widest font-bold text-slate-500">
                    <th className="text-left px-4 py-3">Manufacturer</th>
                    <th className="text-left px-4 py-3 hidden md:table-cell">Location</th>
                    <th className="text-right px-4 py-3 hidden md:table-cell">Products</th>
                    <th className="text-right px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {rest.map((s) => {
                    const initial = (s.name || 'M').charAt(0).toUpperCase()
                    const disabled = featured.length >= MAX_FEATURED
                    return (
                      <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="h-8 w-8 rounded-lg overflow-hidden bg-gradient-to-br from-slate-700 to-slate-900 text-white text-xs font-bold grid place-items-center shrink-0">
                              {s.logoUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={s.logoUrl} alt="" className="h-full w-full object-cover" />
                              ) : initial}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate flex items-center gap-1.5">
                                {s.name}
                                {s.verified && <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono truncate">/store/{s.slug}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <span className="text-xs text-slate-600 inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {s.location}</span>
                        </td>
                        <td className="px-4 py-3 text-right hidden md:table-cell font-mono text-slate-700">
                          <span className="inline-flex items-center gap-1"><Package className="h-3 w-3 text-slate-400" /> {s.productCount}</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <Button asChild size="sm" variant="outline" className="rounded-lg h-8 text-xs">
                              <Link href={`/store/${s.slug}`} target="_blank"><ExternalLink className="h-3 w-3 mr-1" /> View</Link>
                            </Button>
                            <Button
                              size="sm"
                              className={cn('rounded-lg h-8 text-xs', disabled ? 'bg-slate-200 text-slate-500 hover:bg-slate-200 cursor-not-allowed' : 'bg-amber-500 hover:bg-amber-600')}
                              disabled={disabled || !!saving[s.id]}
                              title={disabled ? `Max ${MAX_FEATURED} featured. Unpin one first.` : 'Feature this storefront'}
                              onClick={() => toggleFeature(s.id, true, (featured[featured.length - 1]?.featuredOrder || 0) + 10)}
                            >
                              {saving[s.id] ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3 mr-1" />}
                              Feature
                            </Button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
