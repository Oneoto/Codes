'use client'

import { useEffect, useState } from 'react'
import { BarChart3, TrendingUp, Landmark, ShoppingBag, Award, RefreshCw, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const WINDOWS = [
  { k: 7,   l: '7d' },
  { k: 30,  l: '30d' },
  { k: 90,  l: '90d' },
  { k: 365, l: '1y' },
]

export default function AdminReports() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(30)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/reports?days=${days}`, { credentials: 'include' })
      const d = await res.json(); if (d.ok) setReport(d.report)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [days])

  const t = report?.totals || {}

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-emerald-600" /> Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">Platform GMV, commission earned, top sellers and taxes collected.</p>
        </div>
        <div className="flex items-center gap-1.5">
          {WINDOWS.map((w) => (
            <button key={w.k} onClick={() => setDays(w.k)}
              className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                days === w.k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
              {w.l}
            </button>
          ))}
          <Button variant="outline" onClick={load} className="rounded-xl h-9"><RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /></Button>
        </div>
      </div>

      <div className="grid md:grid-cols-4 gap-3">
        <Kpi label="GMV" value={currency(t.gmv)} icon={TrendingUp} tone="from-emerald-500 to-teal-600" />
        <Kpi label="Commission" value={currency(t.commission)} icon={Landmark} tone="from-indigo-500 to-purple-600" />
        <Kpi label="GST Collected" value={currency(t.gst)} icon={Landmark} tone="from-amber-500 to-orange-500" />
        <Kpi label="Fees (Platform + Handling)" value={currency(Number(t.platformFee || 0) + Number(t.handlingFee || 0))} icon={ShoppingBag} tone="from-blue-500 to-cyan-500" />
      </div>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
        <h3 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2"><TrendingUp className="h-5 w-5 text-emerald-600" /> Daily GMV</h3>
        <Trend series={report?.trend || []} />
      </CardContent></Card>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
        <h3 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2"><Award className="h-5 w-5 text-amber-600" /> Top Manufacturers</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
              <tr className="border-b border-slate-200">
                <th className="text-left py-2">Manufacturer</th>
                <th className="text-right py-2">Sub-orders</th>
                <th className="text-right py-2">Pairs</th>
                <th className="text-right py-2">Revenue</th>
                <th className="text-right py-2">Payout</th>
                <th className="text-right py-2">Commission</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(report?.topSellers || []).map((s, i) => (
                <tr key={s.manufacturerId} className="hover:bg-slate-50">
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-slate-100 grid place-items-center text-[10px] font-bold text-slate-600">{i + 1}</div>
                      <div>
                        <div className="font-semibold text-slate-900">{s.name || '—'}</div>
                        <div className="text-[10px] font-mono text-slate-500">{s.code}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-right text-slate-700">{s.orders}</td>
                  <td className="py-3 text-right text-slate-700">{s.items}</td>
                  <td className="py-3 text-right font-bold text-slate-900">{currency(s.retailerRevenue)}</td>
                  <td className="py-3 text-right text-emerald-700 font-semibold">{currency(s.payout)}</td>
                  <td className="py-3 text-right text-indigo-700 font-semibold">{currency(s.commission)}</td>
                </tr>
              ))}
              {(!report?.topSellers || report.topSellers.length === 0) && (
                <tr><td colSpan={6} className="py-12 text-center text-sm text-slate-500">No sales data in this window.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent></Card>
    </div>
  )
}

function Kpi({ label, value, icon: Icon, tone }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5">
      <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center text-white shadow-sm', tone)}><Icon className="h-5 w-5" /></div>
      <div className="mt-3 text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
    </div>
  )
}
function Trend({ series = [] }) {
  if (series.length === 0) return <div className="mt-6 text-center text-sm text-slate-500 py-12">No data in this window.</div>
  const max = Math.max(1, ...series.map((s) => s.gmv || 0))
  return (
    <div className="mt-6 grid gap-1" style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0,1fr))` }}>
      {series.map((s, i) => {
        const h = Math.round((s.gmv / max) * 100)
        return (
          <div key={i} className="relative h-40 flex items-end">
            <div className="w-full rounded-t-md bg-gradient-to-t from-emerald-500 to-emerald-300" style={{ height: Math.max(4, h) + '%' }} title={`${s.date}: ₹${s.gmv}`}></div>
          </div>
        )
      })}
    </div>
  )
}
