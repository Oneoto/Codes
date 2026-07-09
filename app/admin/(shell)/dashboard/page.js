'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  LayoutDashboard, Users, Package, ClipboardList, Wallet, TrendingUp,
  ShoppingBag, Store, ArrowRight, RefreshCw, Landmark, Building2, Boxes,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

export default function AdminDashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/dashboard', { credentials: 'include' })
      const d = await res.json()
      if (d.ok) setData(d.stats)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  if (loading || !data) return <div className="space-y-3">{Array.from({length:6}).map((_,i)=><div key={i} className="h-24 rounded-2xl bg-slate-100 animate-pulse" />)}</div>

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <LayoutDashboard className="h-6 w-6 text-indigo-600" /> Platform Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">Live snapshot across users, catalogue, orders and finance.</p>
        </div>
        <Button variant="outline" onClick={load} className="rounded-xl h-10">
          <RefreshCw className="h-4 w-4 mr-1.5" /> Refresh
        </Button>
      </div>

      {/* Finance headline */}
      <div className="grid md:grid-cols-4 gap-3">
        <BigKpi label="GMV (all time)" value={currency(data.finance.gmv)} icon={TrendingUp} tone="from-emerald-500 to-teal-600" />
        <BigKpi label="Commission Earned" value={currency(data.finance.totalCommission)} icon={Landmark} tone="from-indigo-500 to-purple-600" />
        <BigKpi label="Pending Payouts" value={currency(data.finance.pendingPayouts)} icon={Wallet} tone="from-amber-500 to-orange-500" />
        <BigKpi label="Paid Out" value={currency(data.finance.paidPayouts)} icon={Wallet} tone="from-blue-500 to-cyan-500" />
      </div>

      {/* Users + products + orders */}
      <div className="grid md:grid-cols-3 gap-3">
        <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2"><Users className="h-4 w-4 text-indigo-600" /> Users</h3>
            <Link href="/admin/users" className="text-xs text-indigo-600 hover:underline inline-flex items-center gap-1">Manage <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="mt-4 text-3xl font-bold text-slate-900">{data.users.total}</div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[10px] uppercase tracking-widest">
            <MiniStat label="Retailers" value={data.users.retailers} icon={ShoppingBag} />
            <MiniStat label="Sellers" value={data.users.manufacturers} icon={Store} />
            <MiniStat label="Admins" value={data.users.admins} icon={Landmark} />
          </div>
        </CardContent></Card>

        <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2"><Boxes className="h-4 w-4 text-blue-600" /> Products</h3>
            <Link href="/admin/products" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1">Manage <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="mt-4 text-3xl font-bold text-slate-900">{data.products.total}</div>
          <p className="mt-2 text-xs text-slate-500">Live catalogue across all manufacturers.</p>
        </CardContent></Card>

        <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 inline-flex items-center gap-2"><ClipboardList className="h-4 w-4 text-amber-600" /> Orders</h3>
            <Link href="/admin/orders" className="text-xs text-amber-600 hover:underline inline-flex items-center gap-1">Manage <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="mt-4 text-3xl font-bold text-slate-900">{data.orders.total}</div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[10px] uppercase tracking-widest">
            <MiniStat label="Placed" value={data.orders.placed} />
            <MiniStat label="Delivered" value={data.orders.delivered} />
            <MiniStat label="Sub-orders" value={data.sellerOrders.total} />
          </div>
        </CardContent></Card>
      </div>

      {/* Trend */}
      <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
        <h3 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2"><TrendingUp className="h-5 w-5 text-emerald-600" /> Last 30 days GMV</h3>
        <TrendChart series={data.trend} />
      </CardContent></Card>

      {/* Seller order breakdown */}
      <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Sub-order lifecycle</h3>
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
          {['placed','accepted','ready_for_dispatch','dispatched','delivered','rejected'].map((k) => (
            <div key={k} className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{k.replace(/_/g,' ')}</div>
              <div className="mt-1 font-bold text-slate-900">{data.sellerOrders.byStatus[k] || 0}</div>
            </div>
          ))}
        </div>
      </CardContent></Card>
    </div>
  )
}

function BigKpi({ label, value, icon: Icon, tone }) {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 p-5 hover:shadow-md transition">
      <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center text-white shadow-sm', tone)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-3 text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
      <div className="mt-1 text-2xl font-bold text-slate-900">{value}</div>
    </div>
  )
}
function MiniStat({ label, value, icon: Icon }) {
  return (
    <div className="rounded-lg bg-slate-50 border border-slate-100 py-1.5 px-1">
      {Icon && <Icon className="h-3 w-3 text-slate-400 mx-auto mb-0.5" />}
      <div className="text-[9px] text-slate-500 font-semibold">{label}</div>
      <div className="text-sm font-bold text-slate-900">{value}</div>
    </div>
  )
}
function TrendChart({ series = [] }) {
  const max = Math.max(1, ...series.map((s) => s.gmv || 0))
  return (
    <div className="mt-4 grid gap-1" style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0,1fr))` }}>
      {series.map((s, i) => {
        const h = Math.round((s.gmv / max) * 100)
        return (
          <div key={i} className="relative h-32 flex items-end">
            <div className="w-full rounded-t-md bg-gradient-to-t from-emerald-500 to-emerald-300 hover:from-emerald-600 hover:to-emerald-400 transition-all"
              style={{ height: Math.max(4, h) + '%' }} title={`${s.date}: ₹${s.gmv}`}></div>
          </div>
        )
      })}
    </div>
  )
}
