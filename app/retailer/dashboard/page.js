'use client'

import { useEffect, useState } from 'react'
import { Compass, Package, Sparkles, Clock, Truck, CircleDollarSign, RefreshCw, Handshake } from 'lucide-react'
import KPIWidget, { KPIWidgetSkeleton } from '@/components/dashboard/KPIWidget'
import WelcomeCard from '@/components/dashboard/WelcomeCard'
import QuickAction from '@/components/dashboard/QuickAction'
import { Button } from '@/components/ui/button'
import { useAuthUser } from '@/hooks/use-auth-user'

function greeting(name, hourOfDay) {
  // hourOfDay is undefined until the client has mounted — we deliberately
  // return the same neutral text on the server so hydration doesn't
  // mismatch when the server (UTC) and browser (e.g. IST) fall in
  // different parts of the day.
  const safeName = name || 'there'
  if (typeof hourOfDay !== 'number') return `Welcome, ${safeName}`
  const g = hourOfDay < 12 ? 'Good Morning' : hourOfDay < 17 ? 'Good Afternoon' : 'Good Evening'
  return `${g}👋 ${safeName}`
}

export default function RetailerDashboardPage() {
  const { user } = useAuthUser()
  const [now, setNow] = useState(null)  // set on client to avoid SSR/IST date drift near midnight
  const [refreshing, setRefreshing] = useState(false)
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ newProducts: 0, inTransit: 0, totalPaid: 0 })
  const [hourOfDay, setHourOfDay] = useState(null)  // set on client after mount

  useEffect(() => { setHourOfDay(new Date().getHours()); setNow(new Date()) }, [])

  async function loadStats() {
    try {
      const [ordersRes, productsRes] = await Promise.all([
        fetch('/api/orders', { credentials: 'include' }).then((r) => r.json()).catch(() => ({})),
        fetch('/api/products').then((r) => r.json()).catch(() => ({})),
      ])
      const orders = Array.isArray(ordersRes?.orders) ? ordersRes.orders : []
      const products = Array.isArray(productsRes?.products) ? productsRes.products : []

      const inTransitStatuses = new Set(['shipped', 'dispatched', 'in_transit', 'out_for_delivery'])
      const paidStatuses      = new Set(['delivered', 'completed', 'paid'])

      const inTransit = orders.filter((o) => inTransitStatuses.has(String(o.status || '').toLowerCase())).length
      const totalPaid = orders
        .filter((o) => paidStatuses.has(String(o.status || '').toLowerCase()))
        .reduce((sum, o) => sum + Number(o.total || 0), 0)

      // Count products added in the last 30 days (falls back to total count).
      const now = Date.now()
      const THIRTY = 30 * 24 * 60 * 60 * 1000
      const recent = products.filter((p) => {
        const ts = p.createdAt ? Date.parse(p.createdAt) : NaN
        return !isNaN(ts) && (now - ts) <= THIRTY
      }).length

      setStats({ newProducts: recent || products.length, inTransit, totalPaid })
    } catch {}
    setLoading(false)
  }

  useEffect(() => { loadStats() }, [])

  function formatInr(n) {
    const v = Number(n) || 0
    if (v >= 1e7)  return '₹' + (v / 1e7).toFixed(v % 1e7 === 0 ? 0 : 1) + ' Cr'
    if (v >= 1e5)  return '₹' + (v / 1e5).toFixed(v % 1e5 === 0 ? 0 : 1) + ' L'
    if (v >= 1000) return '₹' + (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1) + 'K'
    return '₹' + v.toLocaleString('en-IN')
  }

  const kpis = [
    { label: 'Products in Catalogue',          value: String(stats.newProducts), icon: Sparkles,          tone: 'blue'   },
    { label: 'Orders in Transit',              value: String(stats.inTransit),   icon: Truck,             tone: 'violet' },
    { label: 'Total Amount Paid',              value: formatInr(stats.totalPaid), icon: CircleDollarSign, tone: 'green'  },
  ]

  const actions = [
    { title: 'Products',       description: 'Browse verified footwear catalogs', icon: Compass,   href: '/retailer/explore', tone: 'blue'   },
    { title: 'Track Orders',   description: 'Live shipment & delivery status',   icon: Package,   href: '/retailer/orders',  tone: 'violet' },
    { title: 'Create Bargain', description: 'Negotiate wholesale pricing',       icon: Handshake, href: '/retailer/bargain', tone: 'amber'  },
  ]

  async function refresh() {
    setRefreshing(true)
    await loadStats()
    setNow(new Date())
    setRefreshing(false)
  }

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">{greeting(user?.name, hourOfDay)}</h1>
          <p className="mt-1 text-sm text-slate-500">Welcome back to Procur.</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-600">
            <Clock className="h-3.5 w-3.5" />
            {now ? now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
          </div>
          <Button variant="outline" size="sm" onClick={refresh} disabled={refreshing} className="rounded-xl">
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${refreshing ? 'animate-spin' : ''}`} /> {refreshing ? 'Refreshing' : 'Refresh'}
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 3 }).map((_, i) => <KPIWidgetSkeleton key={i} />)
          : kpis.map((k, i) => <KPIWidget key={k.label} {...k} index={i} />)}
      </div>

      {/* Welcome */}
      <WelcomeCard />

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {actions.map((a, i) => <QuickAction key={a.title} {...a} index={i} />)}
        </div>
      </div>
    </div>
  )
}
