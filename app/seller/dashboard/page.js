'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import {
  Package, Upload, ClipboardList, Sparkles, TrendingUp, IndianRupee,
  ShoppingBag, Layers, ArrowRight, Factory, Store, Copy, CheckCircle2, ExternalLink, Loader2, QrCode,
  Eye, ScanLine, Download,
} from 'lucide-react'
import WhatsAppShareButton from '@/components/share/WhatsAppShareButton'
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

      {/* Your Public Storefront — shareable link card */}
      <StorefrontCard />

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

/**
 * Your Public Storefront card
 * ---------------------------
 * Fetches the current seller's slug from /api/seller/storefront (lazily
 * generated on first hit) and renders a shareable URL block with Copy +
 * Preview actions.
 */
function StorefrontCard() {
  const [slug, setSlug] = useState(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [analytics, setAnalytics] = useState(null) // { totals, byDay }
  const [range, setRange] = useState(30)            // 7 | 30
  const [hoverIdx, setHoverIdx] = useState(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const r = await fetch('/api/seller/storefront', { credentials: 'include' })
        const d = await r.json()
        if (!alive) return
        if (r.ok && d.ok) setSlug(d.slug)
      } catch {}
      finally { if (alive) setLoading(false) }
    })()
    return () => { alive = false }
  }, [])

  // Analytics fetch — re-runs when the user toggles range and refreshes every 30 s.
  useEffect(() => {
    let alive = true
    let timer
    async function load() {
      try {
        const r = await fetch(`/api/seller/storefront/analytics?days=${range}`, { credentials: 'include' })
        const d = await r.json()
        if (!alive) return
        if (r.ok && d.ok) setAnalytics({ totals: d.totals, byDay: d.byDay, posters: d.posters || [] })
      } catch {}
    }
    load()
    timer = setInterval(load, 30_000)
    return () => { alive = false; clearInterval(timer) }
  }, [range])

  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const url = slug ? `${origin}/store/${slug}` : ''

  async function copy() {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  const totals = analytics?.totals || { views: 0, scans: 0 }
  const byDay = analytics?.byDay || []
  const peak = Math.max(1, ...byDay.map((d) => d.views + d.scans))

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-sm">
      {/* Share row */}
      <div className="relative p-5 md:p-6 bg-gradient-to-br from-emerald-50 via-white to-blue-50">
        <div className="absolute inset-0 pointer-events-none opacity-40"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 0%, rgba(16,185,129,0.15), transparent 40%), radial-gradient(circle at 80% 100%, rgba(37,99,235,0.10), transparent 40%)' }} />
        <div className="relative flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white grid place-items-center shrink-0 shadow-sm">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-widest font-bold text-emerald-700 leading-none">Your Public Storefront</div>
                <div className="text-xs text-slate-600 mt-1">Share with retailers — only YOUR products are visible</div>
              </div>
            </div>
            {url && (
              <div className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                <CheckCircle2 className="h-3.5 w-3.5" /> Live
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-stretch gap-2">
            <div className="flex-1 min-w-0 flex items-center gap-2 rounded-xl bg-white border border-slate-200 pl-3 pr-1.5 py-1.5 shadow-sm">
              {loading ? (
                <div className="inline-flex items-center gap-2 text-xs text-slate-500 flex-1 h-9">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Preparing your storefront URL…
                </div>
              ) : url ? (
                <>
                  <span className="text-xs md:text-sm font-mono text-slate-700 truncate flex-1">{url}</span>
                  <Button size="sm" onClick={copy} variant="ghost"
                    className="rounded-lg h-9 px-3 text-xs shrink-0 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800">
                    {copied ? <><CheckCircle2 className="h-3.5 w-3.5 mr-1.5" /> Copied!</> : <><Copy className="h-3.5 w-3.5 mr-1.5" /> Copy</>}
                  </Button>
                </>
              ) : (
                <span className="text-xs text-slate-500 flex-1 h-9 inline-flex items-center">Add your first product to activate your storefront.</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <WhatsAppShareButton
                url={url}
                message="Check out our full catalogue on Procur — verified B2B pricing, GST-invoiced delivery."
                label="Share on WhatsApp"
                size="default"
                disabled={!url}
                className="rounded-xl h-12 flex-1 lg:flex-none"
              />
              <Button asChild variant="outline" disabled={!url} className="rounded-xl h-12 border-slate-200 bg-white">
                <Link href="/seller/storefront/poster" target="_blank" rel="noopener noreferrer">
                  <QrCode className="h-4 w-4 mr-2" /> QR Poster
                </Link>
              </Button>
              <Button asChild variant="outline" disabled={!url} className="rounded-xl h-12 border-slate-200 bg-white hidden md:inline-flex">
                <Link href={url || '#'} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" /> Preview
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics row */}
      {url && (
        <div className="p-5 md:p-6 border-t border-slate-100">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-bold text-slate-900 inline-flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-600" /> Storefront Analytics
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Refreshes every 30 seconds</div>
            </div>
            <div className="flex items-center gap-2">
              <Button asChild variant="outline" size="sm" className="rounded-lg h-8 text-xs border-slate-200 hover:bg-slate-50">
                <Link
                  href={`/api/seller/storefront/analytics/export.csv?days=${range}`}
                  prefetch={false}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`Download the last ${range} days as CSV`}
                >
                  <Download className="h-3.5 w-3.5 mr-1.5" /> CSV
                </Link>
              </Button>
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                {[7, 30].map((n) => (
                  <button key={n} onClick={() => setRange(n)}
                    className={cn(
                      'px-3 py-1 text-xs font-semibold rounded-md transition-colors',
                      range === n ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
                    )}>{n === 7 ? '7 days' : '30 days'}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-[220px,1fr] gap-4 md:gap-5">
            <div className="grid grid-cols-2 md:grid-cols-1 gap-3">
              <div className="rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 text-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-lg bg-white/20 grid place-items-center">
                    <Eye className="h-4 w-4" />
                  </div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-blue-100">Views</div>
                </div>
                <div className="mt-3 text-3xl font-bold font-mono leading-none">
                  {totals.views.toLocaleString('en-IN')}
                </div>
                <div className="mt-1 text-[11px] text-blue-100">Organic · last {range}d</div>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-lg bg-white/20 grid place-items-center">
                    <ScanLine className="h-4 w-4" />
                  </div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-emerald-100">QR Scans</div>
                </div>
                <div className="mt-3 text-3xl font-bold font-mono leading-none">
                  {totals.scans.toLocaleString('en-IN')}
                </div>
                <div className="mt-1 text-[11px] text-emerald-100">From poster · last {range}d</div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="text-xs font-semibold text-slate-700">Daily Traffic</div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-slate-600"><span className="h-2 w-2.5 rounded-sm bg-blue-500" /> Views</span>
                  <span className="inline-flex items-center gap-1.5 text-slate-600"><span className="h-2 w-2.5 rounded-sm bg-emerald-500" /> Scans</span>
                </div>
              </div>
              <div
                className="relative flex items-end gap-[3px] rounded-lg bg-slate-50 px-2 py-2"
                style={{ height: '128px' }}
                onMouseLeave={() => setHoverIdx(null)}
              >
                {byDay.map((d, i) => {
                  const total = d.views + d.scans
                  const CHART_H = 112 // container is 128px, minus py-2 padding (16px total)
                  const viewsPx = d.views > 0 ? Math.max(4, (d.views / peak) * CHART_H) : 0
                  const scansPx = d.scans > 0 ? Math.max(4, (d.scans / peak) * CHART_H) : 0
                  const active = hoverIdx === i
                  return (
                    <div key={d.day}
                      className="flex-1 min-w-0 h-full flex flex-col justify-end relative cursor-pointer"
                      onMouseEnter={() => setHoverIdx(i)}
                    >
                      <div className={cn('w-full flex flex-col justify-end transition-opacity duration-150',
                        hoverIdx !== null && !active ? 'opacity-40' : 'opacity-100')}>
                        {total === 0 ? (
                          <div className="w-full rounded-sm bg-slate-200" style={{ height: '4px' }} />
                        ) : (
                          <div className="w-full flex flex-col justify-end rounded-md overflow-hidden shadow-sm">
                            {d.views > 0 && (
                              <div className={cn('w-full transition-colors', active ? 'bg-blue-700' : 'bg-blue-500')}
                                style={{ height: `${viewsPx}px` }} />
                            )}
                            {d.scans > 0 && (
                              <div className={cn('w-full transition-colors', active ? 'bg-emerald-700' : 'bg-emerald-500')}
                                style={{ height: `${scansPx}px` }} />
                            )}
                          </div>
                        )}
                      </div>

                      {active && (
                        <div className={cn(
                          'absolute z-30 bottom-full mb-2 whitespace-nowrap rounded-xl shadow-2xl border border-slate-200 bg-white px-3.5 py-2.5 pointer-events-none',
                          i >= byDay.length - 3 ? 'right-0' : i <= 2 ? 'left-0' : 'left-1/2 -translate-x-1/2',
                        )}>
                          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">
                            {new Date(d.day).toLocaleDateString('en-IN', {
                              weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
                            })}
                          </div>
                          <div className="mt-1.5 flex items-center gap-3 text-xs">
                            <div className="inline-flex items-center gap-1.5">
                              <span className="h-2 w-2.5 rounded-sm bg-blue-500" />
                              <span className="font-bold text-slate-800">{d.views}</span>
                              <span className="text-slate-500">view{d.views === 1 ? '' : 's'}</span>
                            </div>
                            <div className="inline-flex items-center gap-1.5">
                              <span className="h-2 w-2.5 rounded-sm bg-emerald-500" />
                              <span className="font-bold text-slate-800">{d.scans}</span>
                              <span className="text-slate-500">scan{d.scans === 1 ? '' : 's'}</span>
                            </div>
                          </div>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px">
                            <div className="border-4 border-transparent border-t-white" />
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="mt-2 flex justify-between text-[10px] text-slate-400 font-semibold">
                <span>{byDay[0] ? new Date(byDay[0].day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}</span>
                {byDay.length > 4 && (
                  <span className="hidden sm:inline">
                    {new Date(byDay[Math.floor(byDay.length / 2)].day).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                )}
                <span>Today</span>
              </div>
            </div>
          </div>

          {/* Per-poster leaderboard — surfaces which physical posters drive traffic. */}
          {analytics && Array.isArray(analytics.posters) && analytics.posters.length > 0 && (
            <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-baseline justify-between mb-3">
                <div>
                  <div className="text-sm font-bold text-slate-900">Poster performance</div>
                  <div className="text-[11px] text-slate-500">Scans grouped by the poster ID baked into each printed QR code.</div>
                </div>
                <a href="/seller/storefront/poster" className="text-[11px] font-semibold text-blue-700 hover:text-blue-900">
                  Generate new →
                </a>
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-100">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-widest font-bold text-slate-500 bg-slate-50">
                      <th className="text-left px-3 py-2">Poster ID</th>
                      <th className="text-right px-3 py-2">Scans</th>
                      <th className="text-right px-3 py-2 hidden sm:table-cell">Views</th>
                      <th className="text-right px-3 py-2 hidden md:table-cell">First seen</th>
                      <th className="text-right px-3 py-2">Last scan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.posters.slice(0, 10).map((p) => {
                      const tag = p.tag
                      return (
                        <tr key={tag || '__none__'} className="border-t border-slate-100 hover:bg-slate-50/60">
                          <td className="px-3 py-2">
                            {tag ? (
                              <span className="font-mono text-xs bg-blue-50 text-blue-800 border border-blue-200 rounded px-1.5 py-0.5">{tag}</span>
                            ) : (
                              <span className="text-xs text-slate-500 italic">No poster ID</span>
                            )}
                          </td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-emerald-700">{p.scans}</td>
                          <td className="px-3 py-2 text-right font-mono text-slate-600 hidden sm:table-cell">{p.views}</td>
                          <td className="px-3 py-2 text-right text-[11px] text-slate-500 hidden md:table-cell">
                            {p.firstAt ? new Date(p.firstAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
                          </td>
                          <td className="px-3 py-2 text-right text-[11px] text-slate-500">
                            {p.lastAt ? new Date(p.lastAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              {analytics.posters.length > 10 && (
                <div className="mt-2 text-[11px] text-slate-500 text-right">
                  Showing top 10 · {analytics.posters.length} total posters tracked
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}

