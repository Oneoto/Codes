'use client'

import { useEffect, useMemo, useState } from 'react'
import { ClipboardList, Search, RefreshCw, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const STATUS = {
  placed:    'bg-blue-50 text-blue-700 border-blue-100',
  shipped:   'bg-violet-50 text-violet-700 border-violet-100',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  cancelled: 'bg-red-50 text-red-700 border-red-100',
}
const FILTERS = ['all','placed','shipped','delivered','cancelled']

export default function AdminOrders() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (status !== 'all') p.set('status', status)
      if (q) p.set('q', q)
      const res = await fetch('/api/admin/orders?' + p.toString(), { credentials: 'include' })
      const d = await res.json(); if (d.ok) setRows(d.orders)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [status])

  const totals = useMemo(() => ({
    gmv: rows.reduce((s, o) => s + Number(o.total || 0), 0),
    orders: rows.length,
  }), [rows])

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-amber-600" /> Order Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">Every parent retailer order across the marketplace.</p>
        </div>
        <Button variant="outline" onClick={load} className="rounded-xl h-10"><RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat label="Total Orders" value={totals.orders} />
        <MiniStat label="GMV in view" value={currency(totals.gmv)} />
        <MiniStat label="Avg. Order" value={currency(totals.orders ? totals.gmv / totals.orders : 0)} />
        <MiniStat label="Filtered by" value={status.toUpperCase()} />
      </div>

      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setStatus(f)}
              className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                status === f ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
              {f.toUpperCase()}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); load() }} className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Order #, retailer email/name…"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100" />
        </form>
      </div>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold bg-slate-50 border-b border-slate-200">
            <tr><th className="text-left px-4 py-3">Order #</th><th className="text-left py-3">Retailer</th><th className="text-left py-3">Items</th><th className="text-right py-3">Total</th><th className="text-center py-3">Status</th><th className="text-left py-3 pr-4">Placed</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-xs text-slate-900">{o.orderNumber}</td>
                <td className="py-3">
                  <div className="text-xs font-semibold text-slate-900 truncate max-w-[160px]">{o.retailerName || '—'}</div>
                  <div className="text-[11px] text-slate-500">{o.retailerEmail}</div>
                </td>
                <td className="py-3 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1"><Package className="h-3 w-3" /> {o.items?.reduce((s, it) => s + Number(it.quantity || 0), 0)} pcs</span>
                </td>
                <td className="py-3 text-right font-bold text-slate-900">{currency(o.total)}</td>
                <td className="py-3 text-center">
                  <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border', STATUS[o.status] || 'bg-slate-100 text-slate-700 border-slate-200')}>{o.status}</span>
                </td>
                <td className="py-3 pr-4 text-xs text-slate-500">{o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
              </tr>
            ))}
            {rows.length === 0 && !loading && (<tr><td colSpan={6} className="py-12 text-center text-sm text-slate-500">No orders match.</td></tr>)}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4">
      <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
      <div className="mt-1 text-lg font-bold text-slate-900 truncate">{value}</div>
    </div>
  )
}
