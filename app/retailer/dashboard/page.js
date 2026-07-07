'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Compass, FileText, Store, Package, Sparkles, Clock, Truck, CircleDollarSign, RefreshCw, MessageCircle } from 'lucide-react'
import KPIWidget, { KPIWidgetSkeleton } from '@/components/dashboard/KPIWidget'
import WelcomeCard from '@/components/dashboard/WelcomeCard'
import QuickAction from '@/components/dashboard/QuickAction'
import ActivityTimeline from '@/components/dashboard/ActivityTimeline'
import NotificationWidget from '@/components/dashboard/NotificationWidget'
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
    { label: "Today's Opportunities", value: '12',  delta: '+18%', icon: Sparkles,          tone: 'blue' },
    { label: 'Pending RFQs',          value: '3',    delta: '+1',   icon: FileText,          tone: 'amber' },
    { label: 'Orders in Transit',     value: '7',    delta: '-2',   icon: Truck,             tone: 'violet' },
    { label: 'Monthly Spend',         value: '₹ 4.8L', delta: '+9.2%', icon: CircleDollarSign, tone: 'green' },
  ]

  const actions = [
    { title: 'Explore Products',  description: 'Browse verified footwear catalogs', icon: Compass,  href: '/retailer/explore',       tone: 'blue' },
    { title: 'Create RFQ',        description: 'Send a bulk request for quotation', icon: FileText, href: '/retailer/rfqs?new=1',   tone: 'amber' },
    { title: 'Saved Suppliers',   description: 'Your favourite manufacturer list',  icon: Store,    href: '/retailer/wishlist',      tone: 'violet' },
    { title: 'Track Orders',      description: 'Live shipment & delivery status',   icon: Package,  href: '/retailer/orders',        tone: 'green' },
  ]

  const activity = [
    { id: 1, title: 'RFQ #RFQ-2841 created', description: 'Sent to 6 manufacturers for Sports Runners', status: 'created',  ts: new Date(Date.now() - 12 * 60 * 1000).toISOString(), icon: FileText },
    { id: 2, title: 'Order #ORD-28492 confirmed', description: 'Sharma Shoe Palace · 500 pairs',       status: 'success',  ts: new Date(Date.now() - 55 * 60 * 1000).toISOString(), icon: Package  },
    { id: 3, title: 'Shipment update',       description: 'ORD-28491 in transit · Mumbai',            status: 'updated',  ts: new Date(Date.now() - 3 * 3600 * 1000).toISOString(), icon: Truck },
    { id: 4, title: 'Supplier replied',      description: 'Agarwal Footwear · Quotation attached',    status: 'reply',    ts: new Date(Date.now() - 8 * 3600 * 1000).toISOString(), icon: MessageCircle },
  ]

  const notifications = [
    { id: 1, title: 'New quotation received', body: 'Agarwal Footwear has quoted ₹689/pair for RFQ-2841.', time: '5m',  read: false },
    { id: 2, title: 'Shipment out for delivery', body: 'ORD-28489 will be delivered today by 6 PM.',        time: '1h',  read: false },
    { id: 3, title: 'KYC reminder', body: 'Upload your GST certificate to unlock featured suppliers.',    time: '3h',  read: false },
    { id: 4, title: 'Invoice paid', body: 'INV-4482 marked as paid via NEFT.',                             time: '1d',  read: true  },
    { id: 5, title: 'New supplier match', body: '3 new manufacturers match your preferred categories.',   time: '2d',  read: true  },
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
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <KPIWidgetSkeleton key={i} />)
          : kpis.map((k, i) => <KPIWidget key={k.label} {...k} index={i} />)}
      </div>

      {/* Welcome */}
      <WelcomeCard />

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {actions.map((a, i) => <QuickAction key={a.title} {...a} index={i} />)}
        </div>
      </div>

      {/* Activity + Notifications */}
      <div className="grid grid-cols-1 xl:grid-cols-[2fr,1fr] gap-4">
        <ActivityTimeline items={activity} />
        <NotificationWidget initial={notifications} />
      </div>
    </div>
  )
}
