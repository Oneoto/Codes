'use client'

import { useEffect, useState } from 'react'
import { Compass, Package, Sparkles, Clock, Truck, CircleDollarSign, RefreshCw, Handshake } from 'lucide-react'
import KPIWidget, { KPIWidgetSkeleton } from '@/components/dashboard/KPIWidget'
import WelcomeCard from '@/components/dashboard/WelcomeCard'
import QuickAction from '@/components/dashboard/QuickAction'
import { Button } from '@/components/ui/button'
import { useAuthUser } from '@/hooks/use-auth-user'

function greeting(name) {
  const h = new Date().getHours()
  const g = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'
  return `${g}👋 ${name || 'there'}`
}

export default function RetailerDashboardPage() {
  const { user } = useAuthUser()
  const [now, setNow] = useState(new Date())
  const [refreshing, setRefreshing] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => { const t = setTimeout(() => setLoading(false), 500); return () => clearTimeout(t) }, [])

  const kpis = [
    { label: 'New Products Added by Platform', value: '128', delta: '+18%',  icon: Sparkles,          tone: 'blue'   },
    { label: 'Orders in Transit',              value: '7',   delta: '-2',    icon: Truck,             tone: 'violet' },
    { label: 'Total Amount Paid',              value: '₹ 4.8L', delta: '+9.2%', icon: CircleDollarSign, tone: 'green'  },
  ]

  const actions = [
    { title: 'Products',       description: 'Browse verified footwear catalogs', icon: Compass,   href: '/retailer/explore', tone: 'blue'   },
    { title: 'Track Orders',   description: 'Live shipment & delivery status',   icon: Package,   href: '/retailer/orders',  tone: 'violet' },
    { title: 'Create Bargain', description: 'Negotiate wholesale pricing',       icon: Handshake, href: '/retailer/bargain', tone: 'amber'  },
  ]

  async function refresh() {
    setRefreshing(true)
    await new Promise((r) => setTimeout(r, 700))
    setNow(new Date())
    setRefreshing(false)
  }

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">{greeting(user?.name)}</h1>
          <p className="mt-1 text-sm text-slate-500">Welcome back to Procur.</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-600">
            <Clock className="h-3.5 w-3.5" />
            {now.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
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
