'use client'

/**
 * Retailer Reports — /retailer/reports
 *
 * Client-side analytics computed from GET /api/orders. Order items are
 * enriched with product metadata (category + manufacturer) via SKU lookup
 * against /lib/data/products so we can group and rank on both dimensions.
 *
 * Sections:
 *   1. This-month KPIs — orders, amount, pairs, AOV
 *   2. Top Suppliers   — bar list ranked by order value
 *   3. Top Categories  — bar list ranked by order value
 *   4. Reorder Alerts  — retailer's frequently ordered SKUs whose platform stock is low
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  BarChart3, ChevronRight, RefreshCw, Sparkles, ShoppingBag, Package,
  IndianRupee, TrendingUp, Factory, Tags, AlertTriangle, ArrowRight,
  CalendarDays, XCircle, Trophy, Inbox,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { PRODUCTS } from '@/lib/data/products'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')
const compact  = (n) => {
  const v = Number(n || 0)
  if (v >= 10_000_000) return '₹' + (v / 10_000_000).toFixed(2) + ' Cr'
  if (v >= 100_000)    return '₹' + (v / 100_000).toFixed(2) + ' L'
  if (v >= 1_000)      return '₹' + (v / 1_000).toFixed(1) + 'k'
  return currency(v)
}

// Quick SKU lookup for enrichment
const SKU_INDEX = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]))

function sameMonth(iso, ref) {
  const d = new Date(iso), r = new Date(ref)
  return d.getFullYear() === r.getFullYear() && d.getMonth() === r.getMonth()
}
function monthLabel(ref = new Date()) {
  return ref.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

export default function ReportsPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setError('')
    try {
      const res = await fetch('/api/orders', { credentials: 'include' })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to load reports')
      setOrders(data.orders || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const now = new Date()

  /* ---- This month KPIs ---- */
  const monthOrders = useMemo(() => orders.filter((o) => sameMonth(o.createdAt, now)), [orders])
  const monthStats = useMemo(() => {
    const count = monthOrders.length
    const amount = monthOrders.reduce((s, o) => s + (o.totals?.total || 0), 0)
    const pairs = monthOrders.reduce((s, o) => s + (o.totals?.totalCount || 0), 0)
    const aov = count > 0 ? Math.round(amount / count) : 0
    return { count, amount, pairs, aov }
  }, [monthOrders])

  /* ---- Aggregations (across all orders, not just current month) ---- */
  const suppliers = useMemo(() => aggregateByField(orders, (it) => {
    const p = SKU_INDEX[it.sku]
    return p?.manufacturer ? { key: p.manufacturer.id, label: p.manufacturer.name, location: p.manufacturer.location } : null
  }), [orders])

  const categories = useMemo(() => aggregateByField(orders, (it) => {
    const p = SKU_INDEX[it.sku]
    return p ? { key: p.categorySlug, label: p.category } : null
  }), [orders])

  /* ---- Reorder alerts ---- */
  const reorderAlerts = useMemo(() => {
    // Group by SKU across all orders, then filter for platform low-stock items
    const bySku = new Map()
    orders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const cur = bySku.get(it.sku) || { sku: it.sku, name: it.name, image: it.image, slug: it.slug, orders: 0, pairs: 0, lastOrderedAt: null }
        cur.orders += 1
        cur.pairs += Number(it.quantity || 0)
        if (!cur.lastOrderedAt || new Date(o.createdAt) > new Date(cur.lastOrderedAt)) cur.lastOrderedAt = o.createdAt
        bySku.set(it.sku, cur)
      })
    })
    // Enrich with platform data and derive stock health
    const enriched = Array.from(bySku.values()).map((row) => {
      const p = SKU_INDEX[row.sku]
      const platformSold  = p?.sold ?? 0
      const readyStock    = p?.readyStock ?? true
      // Synthetic days-of-stock heuristic:
      //   If platform low-stock OR retailer ordered >= 20 pairs recently -> alert
      const days = Math.floor((Date.now() - new Date(row.lastOrderedAt).getTime()) / 86_400_000)
      // Score = higher means more urgent to reorder
      const urgency = (readyStock ? 0 : 40) + Math.min(row.pairs, 100) + Math.max(0, 30 - days)
      const daysLeft = Math.max(3, 30 - Math.floor(row.pairs / 5) - (readyStock ? 0 : 10))
      return {
        ...row,
        category: p?.category || '—',
        mrp: p?.mrp || 0,
        readyStock,
        platformSold,
        daysLeft,
        urgency,
        level: !readyStock ? 'critical' : daysLeft <= 10 ? 'high' : daysLeft <= 20 ? 'medium' : 'low',
      }
    })
    // Sort by urgency and keep the most concerning 6
    return enriched.sort((a, b) => b.urgency - a.urgency).slice(0, 6)
  }, [orders])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-medium">Reports</span>
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-blue-600" /> Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Insights on your purchase activity · <span className="font-semibold text-slate-700">{monthLabel(now)}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => { setLoading(true); load() }} className="rounded-xl h-10">
            <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button asChild className="rounded-xl h-10 bg-blue-600 hover:bg-blue-700">
            <Link href="/retailer/explore"><Sparkles className="h-4 w-4 mr-1.5" /> New Order</Link>
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4">
          {Array.from({ length: 4 }).map((_, i) => (<div key={i} className="h-32 rounded-2xl bg-slate-100 animate-pulse" />))}
        </div>
      ) : error ? (
        <Card className="rounded-2xl border-red-200 bg-red-50">
          <CardContent className="p-6 text-center">
            <XCircle className="h-8 w-8 text-red-500 mx-auto" />
            <div className="mt-2 font-semibold text-red-800">{error}</div>
          </CardContent>
        </Card>
      ) : orders.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* ─────────── 1. This month summary ─────────── */}
          <section>
            <SectionHeader
              icon={CalendarDays}
              title={`This month — ${monthLabel(now)}`}
              subtitle="Snapshot of your purchase activity so far this month"
            />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Kpi label="Orders placed"  value={monthStats.count.toString()}         icon={ShoppingBag} color="from-blue-500 to-indigo-600" />
              <Kpi label="Total amount"   value={compact(monthStats.amount)}          icon={IndianRupee} color="from-emerald-500 to-teal-600" />
              <Kpi label="Pairs purchased" value={`${monthStats.pairs.toLocaleString('en-IN')} pairs`} icon={Package} color="from-violet-500 to-purple-600" />
              <Kpi label="Avg order value" value={compact(monthStats.aov)}            icon={TrendingUp}  color="from-amber-500 to-orange-500" />
            </div>
          </section>

          {/* ─────────── 2 + 3 — Top suppliers & categories side by side ─────────── */}
          <div className="grid lg:grid-cols-2 gap-6">
            <section>
              <SectionHeader icon={Factory} title="Top Suppliers" subtitle="Where your ₹ is going, ranked by spend" />
              <Ranker rows={suppliers} emptyLabel="No supplier data yet" />
            </section>

            <section>
              <SectionHeader icon={Tags} title="Top Categories" subtitle="What you buy most, by category" />
              <Ranker rows={categories} emptyLabel="No category data yet" tone="violet" />
            </section>
          </div>

          {/* ─────────── 4. Reorder alerts ─────────── */}
          <section>
            <SectionHeader
              icon={AlertTriangle}
              title="Reorder Alerts"
              subtitle="Products running low on the platform or in your frequent-order list"
            />
            {reorderAlerts.length === 0 ? (
              <Card className="rounded-2xl border-slate-200">
                <CardContent className="p-8 text-center text-slate-500 text-sm">
                  <Inbox className="h-8 w-8 mx-auto text-slate-300" />
                  <div className="mt-2">Nothing to reorder — your inventory is comfortable.</div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {reorderAlerts.map((r, i) => (
                  <ReorderCard key={r.sku} row={r} index={i} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}

/* ---------------- helpers ---------------- */

function aggregateByField(orders, keyer) {
  const map = new Map()
  orders.forEach((o) => {
    (o.items || []).forEach((it) => {
      const info = keyer(it)
      if (!info) return
      const cur = map.get(info.key) || { key: info.key, label: info.label, meta: info.location, value: 0, pairs: 0, orderIds: new Set() }
      cur.value += Number(it.mrp || 0) * Number(it.quantity || 0)
      cur.pairs += Number(it.quantity || 0)
      cur.orderIds.add(o.id)
      map.set(info.key, cur)
    })
  })
  return Array.from(map.values())
    .map((r) => ({ ...r, orders: r.orderIds.size }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)
}

function Ranker({ rows, emptyLabel, tone = 'blue' }) {
  if (!rows || rows.length === 0) {
    return (
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-8 text-center text-slate-500 text-sm">
          <Inbox className="h-8 w-8 mx-auto text-slate-300" />
          <div className="mt-2">{emptyLabel}</div>
        </CardContent>
      </Card>
    )
  }
  const max = Math.max(...rows.map((r) => r.value)) || 1
  const bars = { blue: 'from-blue-500 to-indigo-500', violet: 'from-violet-500 to-purple-500' }
  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-5 space-y-4">
        {rows.map((r, i) => (
          <motion.div key={r.key}
            initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
            <div className="flex items-center justify-between text-sm mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <div className={cn('h-6 w-6 rounded-md grid place-items-center shrink-0 text-xs font-bold',
                  i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-slate-200 text-slate-700' : i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500')}>
                  {i === 0 ? <Trophy className="h-3.5 w-3.5" /> : i + 1}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{r.label}</div>
                  {r.meta && <div className="text-[10px] text-slate-500 truncate">{r.meta}</div>}
                </div>
              </div>
              <div className="text-right shrink-0 ml-2">
                <div className="font-bold text-slate-900">{compact(r.value)}</div>
                <div className="text-[10px] text-slate-500">{r.pairs} pairs · {r.orders} order{r.orders > 1 ? 's' : ''}</div>
              </div>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(r.value / max) * 100}%` }}
                transition={{ duration: 0.6, delay: 0.1 + i * 0.05 }}
                className={cn('h-full rounded-full bg-gradient-to-r', bars[tone])}
              />
            </div>
          </motion.div>
        ))}
      </CardContent>
    </Card>
  )
}

function ReorderCard({ row, index }) {
  const levels = {
    critical: { label: 'Out of stock',   bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-200',    dot: 'bg-red-500' },
    high:     { label: 'Low stock',      bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', dot: 'bg-orange-500' },
    medium:   { label: 'Reorder soon',   bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-200',  dot: 'bg-amber-500' },
    low:      { label: 'Comfortable',    bg: 'bg-emerald-50',text: 'text-emerald-700',border: 'border-emerald-200',dot: 'bg-emerald-500' },
  }
  const s = levels[row.level] || levels.medium
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
      <Card className="rounded-2xl border-slate-200 hover:border-slate-300 hover:shadow-md transition group h-full">
        <CardContent className="p-4 flex flex-col h-full">
          <div className="flex items-start gap-3">
            <div className="relative h-14 w-14 rounded-xl overflow-hidden bg-slate-100 shrink-0">
              {row.image ? (
                <Image src={row.image} alt={row.name} fill sizes="56px" className="object-cover" />
              ) : <ShoppingBag className="h-6 w-6 m-4 text-slate-400" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-mono text-slate-500 tracking-wider">{row.sku}</div>
              <Link href={`/retailer/products/${row.slug || row.sku}`}
                className="mt-0.5 block font-semibold text-slate-900 hover:text-blue-700 truncate">
                {row.name}
              </Link>
              <div className="text-[11px] text-slate-500 truncate">{row.category}</div>
            </div>
          </div>

          <div className="mt-3 rounded-lg bg-slate-50/60 border border-slate-100 p-2 grid grid-cols-2 gap-2 text-xs">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Ordered</div>
              <div className="font-bold text-slate-900">{row.pairs} pairs</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Stock left</div>
              <div className="font-bold text-slate-900">{row.level === 'critical' ? '0 days' : `~${row.daysLeft} days`}</div>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', s.bg, s.text, s.border)}>
              <span className={cn('h-1.5 w-1.5 rounded-full animate-pulse', s.dot)} />
              {s.label}
            </span>
            <Button asChild size="sm" className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs">
              <Link href={`/retailer/products/${row.slug || row.sku}`}>Reorder <ArrowRight className="h-3 w-3 ml-1" /></Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

/* ---------------- misc ---------------- */

function SectionHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="mb-3">
      <h2 className="text-base font-bold text-slate-900 inline-flex items-center gap-2">
        <Icon className="h-4 w-4 text-slate-500" /> {title}
      </h2>
      {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
    </div>
  )
}

function Kpi({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3 hover:shadow-md transition">
      <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center shrink-0 text-white shadow-sm', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
        <div className="text-xl font-bold text-slate-900 truncate">{value}</div>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50/50">
      <CardContent className="p-12 text-center">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-white border border-slate-200 grid place-items-center shadow-sm">
          <BarChart3 className="h-8 w-8 text-slate-400" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900">No reports yet</h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Place your first order and we&apos;ll start showing spending insights, top suppliers, categories and reorder alerts here.
        </p>
        <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700">
          <Link href="/retailer/explore">Explore products <ArrowRight className="h-4 w-4 ml-2" /></Link>
        </Button>
      </CardContent>
    </Card>
  )
}
