'use client'

/**
 * Super Admin — Reports
 * ---------------------
 * • KPIs: Total Sales, GMV, Commission, Orders, Items, Payout.
 * • Tabs: Overall (trend) · Manufacturers · Retailers · Cities.
 * • Time window (7d / 30d / 90d / 1y).
 * • Export current tab as PDF / CSV / Excel — server-generated download.
 */
import { useEffect, useState } from 'react'
import {
  BarChart3, TrendingUp, Landmark, ShoppingBag, Award, RefreshCw, Package, Users, MapPin,
  Download, FileText, FileSpreadsheet, FileDown, Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

const WINDOWS = [
  { k: 7,   l: '7d'  },
  { k: 30,  l: '30d' },
  { k: 90,  l: '90d' },
  { k: 365, l: '1y'  },
]

const TABS = [
  { k: 'overall',       l: 'Overall',       icon: TrendingUp },
  { k: 'manufacturers', l: 'Manufacturers', icon: Award },
  { k: 'retailers',     l: 'Retailers',     icon: Users },
  { k: 'cities',        l: 'Cities',        icon: MapPin },
]

/** Export type varies by tab. */
const EXPORT_TYPE = { overall: 'summary', manufacturers: 'manufacturers', retailers: 'retailers', cities: 'cities' }

export default function AdminReports() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(30)
  const [tab, setTab] = useState('overall')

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
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-emerald-600" /> Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">Platform-wide sales, commission, and performance analytics.</p>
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

      {/* KPI band */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Kpi label="Total Sales / Orders" value={String(t.orders || 0)}    icon={ShoppingBag} tone="from-blue-500 to-indigo-600" />
        <Kpi label="Total GMV"            value={currency(t.gmv)}          icon={TrendingUp}  tone="from-emerald-500 to-teal-600" />
        <Kpi label="Total Commission"     value={currency(t.commission)}   icon={Landmark}    tone="from-indigo-500 to-purple-600" />
        <Kpi label="Manufacturer Payout"  value={currency(t.payout)}       icon={Award}       tone="from-amber-500 to-orange-500" />
        <Kpi label="Items Sold"           value={String(t.items || 0)}     icon={Package}     tone="from-violet-500 to-purple-600" />
        <Kpi label="GST Collected"        value={currency(t.gst)}          icon={Landmark}    tone="from-cyan-500 to-blue-500" />
      </div>

      {/* Tabs + Export controls */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {TABS.map((tt) => {
            const Icon = tt.icon
            return (
              <button key={tt.k} onClick={() => setTab(tt.k)}
                className={cn('shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                  tab === tt.k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
                <Icon className="h-3.5 w-3.5" /> {tt.l}
              </button>
            )
          })}
        </div>
        <ExportBar type={EXPORT_TYPE[tab]} days={days} />
      </div>

      {/* Tab content */}
      {tab === 'overall'       && <OverallTab report={report} />}
      {tab === 'manufacturers' && <ManufacturersTab items={report?.topSellers} />}
      {tab === 'retailers'     && <RetailersTab    items={report?.topRetailers} />}
      {tab === 'cities'        && <CitiesTab       items={report?.cities} />}
    </div>
  )
}

/* ---------------- Export bar ---------------- */

function ExportBar({ type, days }) {
  const [busy, setBusy] = useState('')
  async function download(format) {
    setBusy(format)
    try {
      const url = `/api/admin/reports/export?type=${type}&days=${days}&format=${format}`
      const res = await fetch(url, { credentials: 'include' })
      if (!res.ok) return
      const blob = await res.blob()
      const cd = res.headers.get('Content-Disposition') || ''
      const nameMatch = /filename="([^"]+)"/.exec(cd)
      const filename = nameMatch ? nameMatch[1] : `report-${type}.${format === 'excel' ? 'xlsx' : format}`
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = filename
      document.body.appendChild(link); link.click(); link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } finally { setBusy('') }
  }
  return (
    <div className="inline-flex items-center gap-1.5">
      <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mr-1">Export</span>
      <ExportBtn label="PDF"   icon={FileDown}      busy={busy === 'pdf'}   onClick={() => download('pdf')}   tone="red" />
      <ExportBtn label="CSV"   icon={FileText}      busy={busy === 'csv'}   onClick={() => download('csv')}   tone="slate" />
      <ExportBtn label="Excel" icon={FileSpreadsheet} busy={busy === 'xlsx'} onClick={() => download('xlsx')} tone="emerald" />
    </div>
  )
}
function ExportBtn({ label, icon: Icon, busy, onClick, tone }) {
  const tones = {
    red:     'text-red-700 border-red-200 hover:bg-red-50',
    slate:   'text-slate-700 border-slate-300 hover:bg-slate-50',
    emerald: 'text-emerald-700 border-emerald-200 hover:bg-emerald-50',
  }[tone]
  return (
    <button onClick={onClick} disabled={busy}
      className={cn('inline-flex items-center rounded-lg border px-2.5 h-8 text-xs font-semibold bg-white disabled:opacity-60', tones)}>
      {busy ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Icon className="h-3.5 w-3.5 mr-1.5" />} {label}
    </button>
  )
}

/* ---------------- Tabs ---------------- */

function OverallTab({ report }) {
  return (
    <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
      <h3 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2"><TrendingUp className="h-5 w-5 text-emerald-600" /> Daily GMV</h3>
      <Trend series={report?.trend || []} />
    </CardContent></Card>
  )
}

function ManufacturersTab({ items = [] }) {
  return (
    <ReportTable
      icon={Award}
      title="Manufacturer Performance"
      empty="No manufacturer sales in this window."
      columns={['#', 'Manufacturer', 'Sub-orders', 'Items', 'Revenue', 'Payout', 'Commission']}
      align={['left','left','right','right','right','right','right']}
      rows={items.map((s, i) => [
        i + 1,
        <div key="n">
          <div className="font-semibold text-slate-900">{s.name || '—'}</div>
          <div className="text-[10px] font-mono text-slate-500">{s.code}</div>
        </div>,
        s.orders,
        s.items,
        <span key="rev" className="font-bold text-slate-900">{currency(s.retailerRevenue)}</span>,
        <span key="pay" className="text-emerald-700 font-semibold">{currency(s.payout)}</span>,
        <span key="com" className="text-indigo-700 font-semibold">{currency(s.commission)}</span>,
      ])}
    />
  )
}

function RetailersTab({ items = [] }) {
  return (
    <ReportTable
      icon={Users}
      title="Retailer Performance"
      empty="No retailer orders in this window."
      columns={['#', 'Retailer', 'City', 'Orders', 'Items', 'Total Spend']}
      align={['left','left','left','right','right','right']}
      rows={items.map((r, i) => [
        i + 1,
        <div key="r">
          <div className="font-semibold text-slate-900">{r.name || '—'}</div>
          <div className="text-[11px] text-slate-500 font-mono truncate max-w-[240px]">{r.email}</div>
        </div>,
        r.city || '—',
        r.orders,
        r.items,
        <span key="sp" className="font-bold text-slate-900">{currency(r.spend)}</span>,
      ])}
    />
  )
}

function CitiesTab({ items = [] }) {
  return (
    <ReportTable
      icon={MapPin}
      title="City-wise Orders"
      empty="No city data in this window."
      columns={['#', 'City', 'State', 'Orders', 'Retailers', 'GMV']}
      align={['left','left','left','right','right','right']}
      rows={items.map((c, i) => [
        i + 1,
        <span key="c" className="font-semibold text-slate-900">{c.city}</span>,
        c.state || '—',
        c.orders,
        c.retailers,
        <span key="g" className="font-bold text-slate-900">{currency(c.gmv)}</span>,
      ])}
    />
  )
}

/* ---------------- Reusable primitives ---------------- */

function Kpi({ label, value, icon: Icon, tone }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-4">
      <div className={cn('h-10 w-10 rounded-xl bg-gradient-to-br grid place-items-center text-white shadow-sm', tone)}><Icon className="h-5 w-5" /></div>
      <div className="mt-3 text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
      <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">{value}</div>
    </div>
  )
}

function ReportTable({ title, icon: Icon, columns, align, rows, empty }) {
  return (
    <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
      <h3 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2 mb-2">
        <Icon className="h-5 w-5 text-amber-600" /> {title}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
            <tr className="border-b border-slate-200">
              {columns.map((c, i) => (
                <th key={i} className={cn('py-2', align[i] === 'right' ? 'text-right' : 'text-left')}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, ri) => (
              <tr key={ri} className="hover:bg-slate-50">
                {r.map((cell, ci) => (
                  <td key={ci} className={cn('py-3 text-sm text-slate-700', align[ci] === 'right' ? 'text-right' : 'text-left')}>{cell}</td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan={columns.length} className="py-12 text-center text-sm text-slate-500">{empty}</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </CardContent></Card>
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
            <div className="w-full rounded-t-md bg-gradient-to-t from-emerald-500 to-emerald-300 hover:from-emerald-600" style={{ height: Math.max(4, h) + '%' }} title={`${s.date}: ₹${s.gmv}`}></div>
          </div>
        )
      })}
    </div>
  )
}
