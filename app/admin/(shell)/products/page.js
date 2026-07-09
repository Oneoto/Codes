'use client'

import { useEffect, useState } from 'react'
import { Package, Search, RefreshCw, Eye, EyeOff, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

export default function AdminProducts() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState('')

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams(); if (q) p.set('q', q)
      const res = await fetch('/api/admin/products?' + p.toString(), { credentials: 'include' })
      const d = await res.json(); if (d.ok) setRows(d.products)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function togglePublish(p) {
    setBusy(p.id)
    try {
      const res = await fetch(`/api/admin/products/${p.id}/publish`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ published: !p.published }),
      })
      const d = await res.json()
      if (d.ok) setRows((prev) => prev.map((x) => (x.id === p.id ? { ...x, published: !p.published } : x)))
    } finally { setBusy('') }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Package className="h-6 w-6 text-blue-600" /> Product Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">All products listed on Procur — unpublish flagged listings platform-wide.</p>
        </div>
        <Button variant="outline" onClick={load} className="rounded-xl h-10"><RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh</Button>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); load() }} className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, SKU, or manufacturer…"
          className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
      </form>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3">Product</th>
              <th className="text-left py-3">SKU</th>
              <th className="text-left py-3">Manufacturer</th>
              <th className="text-left py-3">Category</th>
              <th className="text-right py-3">Base</th>
              <th className="text-right py-3">Retail</th>
              <th className="text-right py-3">Payout</th>
              <th className="text-center py-3">Status</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-slate-100 grid place-items-center overflow-hidden shrink-0">
                      {p.images?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                      ) : <Package className="h-4 w-4 text-slate-400" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 truncate max-w-[220px]">{p.name}</div>
                      <div className="text-[11px] text-slate-500">{p.color} · {p.material || '—'}</div>
                    </div>
                  </div>
                </td>
                <td className="py-3 font-mono text-xs text-slate-700">{p.sku}</td>
                <td className="py-3 text-xs text-slate-700">{p.manufacturer?.name || '—'}</td>
                <td className="py-3 text-xs text-slate-600">{p.category}</td>
                <td className="py-3 text-right font-bold text-slate-900">{currency(p.basePrice || p.mrp)}</td>
                <td className="py-3 text-right text-slate-700">{currency(p.retailerPrice)}</td>
                <td className="py-3 text-right text-emerald-700 font-semibold">{currency(p.payoutPrice)}</td>
                <td className="py-3 text-center">
                  <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border',
                    p.published ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-100 text-slate-600 border-slate-200')}>
                    {p.published ? 'Live' : 'Hidden'}
                  </span>
                </td>
                <td className="py-3 pr-4 text-right">
                  <Button variant="outline" size="sm" disabled={busy === p.id} onClick={() => togglePublish(p)}
                    className="rounded-lg h-8 text-xs">
                    {busy === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> :
                      p.published ? <><EyeOff className="h-3.5 w-3.5 mr-1" /> Unpublish</> :
                                    <><Eye className="h-3.5 w-3.5 mr-1" /> Publish</>}
                  </Button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && !loading && (
              <tr><td colSpan={9} className="py-12 text-center text-sm text-slate-500">No products yet.</td></tr>
            )}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}
