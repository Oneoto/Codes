'use client'

/**
 * Retailer Order History — /retailer/orders
 *
 * Lists all orders placed by the logged-in retailer with search + status
 * filters. Each row: order number (clickable → snapshot), placed date,
 * items, total value, payment method, status pill, and download invoice.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShoppingBag, Search, RefreshCw, Filter, ChevronRight, ArrowRight,
  Download, Package, Truck, CheckCircle2, XCircle, Banknote, Sparkles,
  Inbox, Clock, FileText,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

const STATUS = {
  placed:            { label: 'Order Placed',    bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-100',    dot: 'bg-blue-500',    icon: CheckCircle2 },
  confirmed:         { label: 'Confirmed',       bg: 'bg-indigo-50',  text: 'text-indigo-700',  border: 'border-indigo-100',  dot: 'bg-indigo-500',  icon: CheckCircle2 },
  shipped:           { label: 'Shipped',         bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-100',   dot: 'bg-amber-500',   icon: Package },
  out_for_delivery:  { label: 'Out for Delivery',bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-100',  dot: 'bg-violet-500',  icon: Truck },
  delivered:         { label: 'Delivered',       bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100', dot: 'bg-emerald-500', icon: CheckCircle2 },
  cancelled:         { label: 'Cancelled',       bg: 'bg-red-50',     text: 'text-red-700',     border: 'border-red-100',     dot: 'bg-red-500',     icon: XCircle },
}

function timeAgo(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60); if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60); if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24); if (d < 30) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function OrderHistoryPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')

  async function load() {
    setError('')
    try {
      const res = await fetch('/api/orders', { credentials: 'include' })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to load orders')
      setOrders(data.orders || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false
      if (!query) return true
      return (
        o.orderNumber?.toLowerCase().includes(query) ||
        o.items?.some((it) => it.name?.toLowerCase().includes(query) || it.sku?.toLowerCase().includes(query))
      )
    })
  }, [orders, q, status])

  const kpis = useMemo(() => ({
    total: orders.length,
    active: orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length,
    delivered: orders.filter((o) => o.status === 'delivered').length,
    spend: orders.reduce((s, o) => s + (o.totals?.total || 0), 0),
  }), [orders])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-medium">Order History</span>
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-blue-600" /> Order History
          </h1>
          <p className="mt-1 text-sm text-slate-500">Every order you&apos;ve placed on Procur.</p>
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

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="Total Orders"   value={kpis.total}     icon={ShoppingBag}    color="from-blue-500 to-indigo-600" />
        <Kpi label="Active"         value={kpis.active}    icon={Clock}          color="from-amber-500 to-orange-500" />
        <Kpi label="Delivered"      value={kpis.delivered} icon={CheckCircle2}   color="from-emerald-500 to-teal-600" />
        <Kpi label="Total Spend"    value={currency(kpis.spend)} icon={Banknote} color="from-violet-500 to-purple-600" small />
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { k: 'all',              l: 'All',              n: orders.length },
            { k: 'placed',           l: 'Placed',           n: orders.filter((o) => o.status === 'placed').length },
            { k: 'shipped',          l: 'Shipped',          n: orders.filter((o) => o.status === 'shipped').length },
            { k: 'out_for_delivery', l: 'Out for Delivery', n: orders.filter((o) => o.status === 'out_for_delivery').length },
            { k: 'delivered',        l: 'Delivered',        n: orders.filter((o) => o.status === 'delivered').length },
          ].map((f) => (
            <button key={f.k} onClick={() => setStatus(f.k)}
              className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                status === f.k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
              {f.l} <span className="ml-1 opacity-70">({f.n})</span>
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order #, SKU or product…"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <Card className="rounded-2xl border-red-200 bg-red-50">
          <CardContent className="p-6 text-center">
            <XCircle className="h-8 w-8 text-red-500 mx-auto" />
            <div className="mt-2 font-semibold text-red-800">{error}</div>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState hasAny={orders.length > 0} clear={() => { setStatus('all'); setQ('') }} />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {filtered.map((o, i) => (
              <motion.div key={o.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18, delay: i * 0.02 }}>
                <OrderCard order={o} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

function OrderCard({ order }) {
  const s = STATUS[order.status] || STATUS.placed
  const StatusIcon = s.icon
  const itemsCount = order.items?.length || 0
  const firstItem = order.items?.[0]
  return (
    <Card className="rounded-2xl border-slate-200 hover:border-slate-300 hover:shadow-md transition group">
      <CardContent className="p-5">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Item preview */}
          <div className="flex items-center gap-3 md:min-w-[240px] shrink-0">
            <div className="relative h-14 w-14 rounded-xl overflow-hidden bg-slate-100 shrink-0 grid place-items-center">
              {firstItem?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={firstItem.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <ShoppingBag className="h-6 w-6 text-slate-400" />
              )}
              {itemsCount > 1 && (
                <span className="absolute -top-1 -right-1 h-5 min-w-[20px] px-1 rounded-full bg-slate-900 text-white text-[10px] font-bold grid place-items-center">
                  +{itemsCount - 1}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <Link href={`/retailer/orders/${order.id}`}
                className="block font-mono font-bold text-blue-700 hover:underline text-sm">
                {order.orderNumber}
              </Link>
              <div className="text-xs text-slate-500">{timeAgo(order.createdAt)}</div>
              <div className="mt-1 text-xs text-slate-700 truncate">{firstItem?.name || '—'}{itemsCount > 1 ? ` + ${itemsCount - 1} more` : ''}</div>
            </div>
          </div>

          {/* Middle info */}
          <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
            <Detail label="Items" value={`${order.totals?.totalCount || 0} pairs`} />
            <Detail label="Value" value={currency(order.totals?.total || 0)} highlight />
            <Detail label="Payment" value="COD" icon={Banknote} />
            <Detail label="Placed" value={new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })} />
          </div>

          {/* Status + actions */}
          <div className="flex items-center justify-between md:flex-col md:items-end md:justify-center gap-2 md:min-w-[190px]">
            <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider', s.bg, s.text, s.border)}>
              <StatusIcon className="h-3 w-3" />
              {s.label}
            </span>
            <div className="flex items-center gap-2">
              <a
                href={`/api/orders/${order.id}/invoice`}
                download
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 h-8 text-xs font-semibold text-slate-700 hover:border-slate-400 hover:bg-slate-50 transition"
                title="Download invoice PDF"
              >
                <Download className="h-3.5 w-3.5" /> Invoice
              </a>
              <Button asChild size="sm" className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700">
                <Link href={`/retailer/orders/${order.id}`}>View <ArrowRight className="h-3 w-3 ml-1" /></Link>
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/* ---------------- small components ---------------- */

function Detail({ label, value, highlight, icon: Icon }) {
  return (
    <div className="rounded-lg bg-slate-50/60 border border-slate-100 p-2">
      <div className="text-[9px] uppercase tracking-wider text-slate-500 font-bold">{label}</div>
      <div className={cn('mt-0.5 text-sm font-bold truncate inline-flex items-center gap-1', highlight ? 'text-slate-900' : 'text-slate-800')}>
        {Icon && <Icon className="h-3 w-3 text-slate-500" />} {value}
      </div>
    </div>
  )
}

function Kpi({ label, value, icon: Icon, color, small }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3 hover:shadow-md transition">
      <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center shrink-0 text-white shadow-sm', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
        <div className={cn('font-bold text-slate-900 truncate', small ? 'text-base' : 'text-xl')}>{value}</div>
      </div>
    </div>
  )
}

function EmptyState({ hasAny, clear }) {
  if (hasAny) {
    return (
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-10 text-center">
          <Filter className="mx-auto h-8 w-8 text-slate-300" />
          <div className="mt-3 font-semibold text-slate-900">No orders match your filter</div>
          <Button onClick={clear} variant="outline" className="mt-5 rounded-xl">Clear filters</Button>
        </CardContent>
      </Card>
    )
  }
  return (
    <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50/50">
      <CardContent className="p-12 text-center">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-white border border-slate-200 grid place-items-center shadow-sm">
          <Inbox className="h-8 w-8 text-slate-400" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900">No orders yet</h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">Place your first wholesale order and it will appear here with invoice.</p>
        <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700">
          <Link href="/retailer/explore">Explore products <ArrowRight className="h-4 w-4 ml-2" /></Link>
        </Button>
      </CardContent>
    </Card>
  )
}
