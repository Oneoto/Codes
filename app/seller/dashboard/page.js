'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Package, Upload, ClipboardList, Sparkles, TrendingUp, IndianRupee,
  ShoppingBag, Layers, ArrowRight, Factory,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAuthUser } from '@/hooks/use-auth-user'
import { cn } from '@/lib/utils'

function greeting(name, hourOfDay) {
  const safeName = name || 'Manufacturer'
  if (typeof hourOfDay !== 'number') return `Welcome, ${safeName}`
  const g = hourOfDay < 12 ? 'Good Morning' : hourOfDay < 17 ? 'Good Afternoon' : 'Good Evening'
  return `${g}, ${safeName}`
}

export default function SellerDashboardPage() {
  const { user } = useAuthUser()
  const [hourOfDay, setHourOfDay] = useState(null)
  const [stats, setStats] = useState({
    totalProducts:   0,
    liveProducts:    0,
    outOfStock:      0,
    ordersThisMonth: 0,
    revenue:         0,
    growth:          null,
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => { setHourOfDay(new Date().getHours()) }, [])

  useEffect(() => {
    let alive = true
    async function load() {
      try {
        const [prodRes, orderRes] = await Promise.all([
          fetch('/api/products/mine', { credentials: 'include' }).then((r) => r.json()).catch(() => ({})),
          fetch('/api/seller/orders',  { credentials: 'include' }).then((r) => r.json()).catch(() => ({})),
        ])
        if (!alive) return
        const products = Array.isArray(prodRes?.products) ? prodRes.products : []
        const orders   = Array.isArray(orderRes?.orders)  ? orderRes.orders  : []

        const now  = new Date()
        const yr   = now.getFullYear()
        const mn   = now.getMonth()
        const inMonth = (iso, y, m) => {
          if (!iso) return false
          const d = new Date(iso)
          return d.getFullYear() === y && d.getMonth() === m
        }

        // Only earn revenue on successful (delivered) orders — everything
        // else is pending / rejected.
        const earnedStatuses = new Set(['delivered', 'completed', 'paid'])

        const thisMonthOrders = orders.filter((o) => inMonth(o.createdAt, yr, mn))
        // Previous month for growth calc
        const prevYear  = mn === 0 ? yr - 1 : yr
        const prevMonth = mn === 0 ? 11     : mn - 1
        const prevOrders = orders.filter((o) => inMonth(o.createdAt, prevYear, prevMonth))

        const monthRevenue = thisMonthOrders
          .filter((o) => earnedStatuses.has(String(o.status || '').toLowerCase()))
          .reduce((s, o) => s + Number(o.subtotal || 0), 0)
        const prevRevenue  = prevOrders
          .filter((o) => earnedStatuses.has(String(o.status || '').toLowerCase()))
          .reduce((s, o) => s + Number(o.subtotal || 0), 0)

        let growth = null
        if (prevRevenue > 0) {
          growth = ((monthRevenue - prevRevenue) / prevRevenue) * 100
        } else if (monthRevenue > 0) {
          growth = 100
        }

        setStats({
          totalProducts:   products.length,
          liveProducts:    products.filter((p) => p.readyStock !== false).length,
          outOfStock:      products.filter((p) => p.readyStock === false).length,
          ordersThisMonth: thisMonthOrders.length,
          revenue:         monthRevenue,
          growth,
        })
      } catch {}
      setLoading(false)
    }
    load()
    return () => { alive = false }
  }, [])

  function formatInr(n) {
    const v = Number(n) || 0
    if (v >= 1e7)  return '₹' + (v / 1e7).toFixed(v % 1e7 === 0 ? 0 : 1) + ' Cr'
    if (v >= 1e5)  return '₹' + (v / 1e5).toFixed(v % 1e5 === 0 ? 0 : 1) + ' L'
    if (v >= 1000) return '₹' + (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1) + 'K'
    return '₹' + v.toLocaleString('en-IN')
  }

  const kpis = [
    { label: 'Total Products',    value: String(stats.totalProducts),   icon: Layers,      color: 'from-blue-500 to-indigo-600',
      href: '/seller/products',
      subtitle: `${stats.liveProducts} live · ${stats.outOfStock} out of stock` },
    { label: 'Orders This Month', value: String(stats.ordersThisMonth), icon: ShoppingBag, color: 'from-emerald-500 to-teal-600' },
    { label: 'Revenue',           value: formatInr(stats.revenue),      icon: IndianRupee, color: 'from-violet-500 to-purple-600' },
    { label: 'Growth',
      value: stats.growth === null ? '—' : `${stats.growth > 0 ? '+' : ''}${stats.growth.toFixed(1)}%`,
      icon: TrendingUp, color: 'from-amber-500 to-orange-500' },
  ]

  const actions = [
    { title: 'My Products',        description: 'View & manage your listed inventory', icon: Layers,       href: '/seller/products',           tone: 'blue' },
    { title: 'Add Single Product', description: 'List a new SKU on the marketplace',   icon: Package,      href: '/seller/products/new-single', tone: 'violet' },
    { title: 'Order Details',      description: 'Manage incoming purchase orders',     icon: ClipboardList,href: '/seller/orders',              tone: 'amber' },
  ]

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 text-blue-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
          <Factory className="h-3 w-3" /> Manufacturer Panel
        </div>
        <h1 className="mt-2 text-2xl md:text-3xl font-bold tracking-tight text-slate-900">{greeting(user?.name, hourOfDay)}</h1>
        <p className="mt-1 text-sm text-slate-500">Welcome to your Procur seller workspace.</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, i) => {
          const CardWrapper = k.href ? Link : 'div'
          const wrapperProps = k.href ? { href: k.href } : {}
          return (
            <motion.div key={k.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <CardWrapper {...wrapperProps} className={cn('block', k.href && 'group')}>
                <Card className={cn('rounded-2xl border-slate-200 h-full', k.href && 'hover:border-slate-300 hover:shadow-sm transition')}>
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center shrink-0 text-white shadow-sm', k.color)}>
                      <k.icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{k.label}</div>
                      <div className="text-xl font-bold text-slate-900 truncate">{k.value}</div>
                      {k.subtitle && <div className="mt-0.5 text-[10px] text-slate-500 truncate">{k.subtitle}</div>}
                    </div>
                  </CardContent>
                </Card>
              </CardWrapper>
            </motion.div>
          )
        })}
      </div>

      {/* Welcome banner */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 text-white p-6 md:p-8 shadow-xl">
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="text-[10px] uppercase tracking-widest opacity-80 font-bold">Welcome to Procur Sellers</div>
            <h2 className="mt-1 text-xl md:text-2xl font-bold tracking-tight">Start selling to verified retailers across India</h2>
            <p className="mt-1 text-sm opacity-90 max-w-md">List your products, receive orders, ship & get paid — all in one place.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="lg" className="rounded-xl bg-white hover:bg-blue-50 text-blue-700 font-semibold h-11 px-5">
              <Link href="/seller/products/new-single"><Package className="h-4 w-4 mr-2" /> Add Product <ArrowRight className="h-4 w-4 ml-2" /></Link>
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Quick actions */}
      <div>
        <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {actions.map((a, i) => (
            <motion.div key={a.title} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i }}>
              <Link href={a.href}
                className="block rounded-2xl border border-slate-200 bg-white p-5 hover:border-slate-300 hover:shadow-md transition group h-full">
                <div className={cn('h-11 w-11 rounded-xl grid place-items-center text-white shadow-sm',
                  a.tone === 'blue' && 'bg-gradient-to-br from-blue-500 to-indigo-600',
                  a.tone === 'violet' && 'bg-gradient-to-br from-violet-500 to-purple-600',
                  a.tone === 'amber' && 'bg-gradient-to-br from-amber-500 to-orange-500',
                )}>
                  <a.icon className="h-5 w-5" />
                </div>
                <div className="mt-4 font-bold text-slate-900">{a.title}</div>
                <p className="mt-1 text-xs text-slate-500">{a.description}</p>
                <div className="mt-3 text-xs font-semibold text-blue-700 inline-flex items-center gap-1 group-hover:gap-2 transition-all">
                  Open <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
