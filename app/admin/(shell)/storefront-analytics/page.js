'use client'

/**
 * Admin — Storefront Analytics
 * -----------------------------
 * Cross-manufacturer analytics dashboard. Shows every seller's views + scans
 * across a selectable window, with a 7-day sparkline per row, search, sort,
 * and quick jump into each seller's public storefront.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Store, Eye, ScanLine, Search, Loader2, ExternalLink, ShieldCheck,
  TrendingUp, ArrowUpDown, Users2,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const SORTS = [
  { id: 'views',  label: 'Most views' },
  { id: 'scans',  label: 'Most QR scans' },
  { id: 'total',  label: 'Most total hits' },
  { id: 'recent', label: 'Most recent' },
]

export default function StorefrontAnalyticsPage() {
  const [days, setDays] = useState(30)
  const [q, setQ]       = useState('')
  const [sort, setSort] = useState('views')
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState({ totals: { views: 0, scans: 0, sellers: 0 }, sellers: [] })

  useEffect(() => {
    let alive = true
    setLoading(true)
    ;(async () => {
      try {
        const params = new URLSearchParams({ days: String(days), sort })
        if (q.trim()) params.set('q', q.trim())
        const r = await fetch(`/api/admin/storefront-analytics?${params}`, { credentials: 'include' })
        const d = await r.json()
        if (!alive) return
        if (r.ok && d.ok) setData({ totals: d.totals, sellers: d.sellers })
      } catch {}
      finally { if (alive) setLoading(false) }
    })()
    return () => { alive = false }
  }, [days, sort, q])

  const totals = data.totals || { views: 0, scans: 0, sellers: 0 }
  const peak = useMemo(() =>
    Math.max(1, ...data.sellers.flatMap((s) => s.byDay.map((d) => d.views + d.scans))),
  [data.sellers])

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Store className="h-6 w-6 text-emerald-600" /> Storefront Analytics
          </h1>
          <p className="text-sm text-slate-500 mt-1">Cross-manufacturer visibility — every seller&apos;s views and QR scans in one place.</p>
        </div>
        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 shrink-0">
          {[7, 30, 90].map((n) => (
            <button key={n} onClick={() => setDays(n)}
              className={cn('px-3 py-1.5 text-xs font-semibold rounded-md transition-colors',
                days === n ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-900')}>
              {n}d
            </button>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <TotalCard label="Total Views" value={totals.views} icon={Eye}
          from="#3b82f6" to="#2563eb" hint={`Across ${totals.sellers} manufacturer${totals.sellers === 1 ? '' : 's'}`} />
        <TotalCard label="Total QR Scans" value={totals.scans} icon={ScanLine}
          from="#10b981" to="#0d9488" hint="From printed posters" />
        <TotalCard label="Active Sellers" value={totals.sellers} icon={Users2}
          from="#8b5cf6" to="#7c3aed" hint={`In the last ${days} days`} />
      </div>

      {/* Toolbar */}
      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-3 md:p-4 flex flex-col md:flex-row md:items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search by manufacturer name or storefront slug…"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-semibold text-slate-500 hidden md:inline">Sort</label>
            <select value={sort} onChange={(e) => setSort(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 text-sm px-3 pr-8 bg-white focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-slate-500 inline-flex items-center gap-2 justify-center w-full">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading analytics…
            </div>
          ) : data.sellers.length === 0 ? (
            <div className="p-10 text-center">
              <Store className="h-10 w-10 mx-auto text-slate-300" />
              <div className="mt-3 text-lg font-bold text-slate-900">No traffic in this window</div>
              <div className="text-sm text-slate-500 mt-1">
                No manufacturer storefronts received a hit in the last {days} days
                {q && <> matching &ldquo;{q}&rdquo;</>}.
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr className="text-[10px] uppercase tracking-widest font-bold text-slate-500">
                    <th className="text-left px-4 py-3">Manufacturer</th>
                    <th className="text-right px-4 py-3">Views</th>
                    <th className="text-right px-4 py-3">QR Scans</th>
                    <th className="text-right px-4 py-3 hidden md:table-cell">Total</th>
                    <th className="text-left px-4 py-3 hidden lg:table-cell">Last 7 Days</th>
                    <th className="text-right px-4 py-3 hidden md:table-cell">Last hit</th>
                    <th className="text-right px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.sellers.map((s) => (
                    <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate flex items-center gap-1.5">
                              {s.businessName}
                              {s.verified && <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono truncate">/store/{s.slug}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-blue-700">{s.views.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700">{s.scans.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-700 hidden md:table-cell">{s.total.toLocaleString('en-IN')}</td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <MiniSpark days={s.byDay} peak={peak} />
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-slate-500 hidden md:table-cell whitespace-nowrap">
                        {s.lastAt ? new Date(s.lastAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button asChild size="sm" variant="outline" className="rounded-lg h-8 text-xs">
                          <Link href={`/store/${s.slug}`} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3 w-3 mr-1.5" /> Visit
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function TotalCard({ label, value, icon: Icon, from, to, hint }) {
  return (
    <div className="rounded-2xl text-white p-5 shadow-sm relative overflow-hidden"
      style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}>
      <div className="flex items-center justify-between">
        <div className="h-9 w-9 rounded-lg bg-white/20 grid place-items-center">
          <Icon className="h-4 w-4" />
        </div>
        <div className="text-[10px] uppercase tracking-widest font-bold text-white/80">{label}</div>
      </div>
      <div className="mt-3 text-3xl font-bold font-mono leading-none">{Number(value || 0).toLocaleString('en-IN')}</div>
      <div className="mt-1 text-[11px] text-white/85">{hint}</div>
    </div>
  )
}

function MiniSpark({ days, peak }) {
  return (
    <div className="flex items-end gap-0.5 h-8 w-28">
      {days.map((d, i) => {
        const total = d.views + d.scans
        const h = total === 0 ? 3 : Math.max(4, Math.round((total / peak) * 32))
        return (
          <div key={i} className="flex-1 flex flex-col justify-end">
            {d.views > 0 && <div className="w-full bg-blue-500" style={{ height: `${(d.views / peak) * 32}px` }} />}
            {d.scans > 0 && <div className="w-full bg-emerald-500" style={{ height: `${(d.scans / peak) * 32}px` }} />}
            {total === 0 && <div className="w-full bg-slate-200 rounded-sm" style={{ height: `${h}px` }} />}
          </div>
        )
      })}
    </div>
  )
}
