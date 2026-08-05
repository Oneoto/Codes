'use client'

/**
 * Manufacturer / Seller — Order Details page
 * ------------------------------------------
 * Shows all incoming purchase-orders addressed to the logged-in manufacturer,
 * split from the parent retailer order. Manufacturer can accept, reject, mark
 * ready-for-dispatch, dispatched, and delivered — each action moves the order
 * along the lifecycle. Retailer sees status updates instantly on their dashboard.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ClipboardList, Inbox, ChevronRight, Search, RefreshCw, Filter, XCircle,
  CheckCircle2, Package, Truck, ThumbsUp, ThumbsDown, PackageCheck, MapPin,
  Loader2, AlertCircle, Sparkles, ArrowRight, Store, Banknote, Printer,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

/* Status pill palette + labels */
const STATUS = {
  placed:             { label: 'New Order',           bg: 'bg-blue-50',    text: 'text-blue-700',    border: 'border-blue-100',    icon: ClipboardList },
  accepted:           { label: 'Accepted',            bg: 'bg-indigo-50',  text: 'text-indigo-700',  border: 'border-indigo-100',  icon: ThumbsUp },
  ready_for_dispatch: { label: 'Ready for Dispatch',  bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-100',   icon: PackageCheck },
  dispatched:         { label: 'Dispatched',          bg: 'bg-violet-50',  text: 'text-violet-700',  border: 'border-violet-100',  icon: Truck },
  delivered:          { label: 'Delivered',           bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100', icon: CheckCircle2 },
  rejected:           { label: 'Rejected',            bg: 'bg-red-50',     text: 'text-red-700',     border: 'border-red-100',     icon: XCircle },
}

const FILTERS = [
  { k: 'all',                l: 'All' },
  { k: 'placed',             l: 'New' },
  { k: 'accepted',           l: 'Accepted' },
  { k: 'ready_for_dispatch', l: 'Ready' },
  { k: 'dispatched',         l: 'Dispatched' },
  { k: 'delivered',          l: 'Delivered' },
  { k: 'rejected',           l: 'Rejected' },
]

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

export default function SellerOrdersPage() {
  const [orders, setOrders] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [rejecting, setRejecting] = useState(null) // { id, reason }
  const [busyId, setBusyId] = useState('')
  const [flash, setFlash] = useState({ type: '', msg: '' })

  async function load() {
    setError('')
    try {
      const res = await fetch('/api/seller/orders', { credentials: 'include' })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to load orders')
      setOrders(data.orders || [])
      setCounts(data.counts || {})
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function updateStatus(id, newStatus, reason) {
    setBusyId(id); setFlash({ type: '', msg: '' })
    try {
      const res = await fetch(`/api/seller/orders/${encodeURIComponent(id)}/status`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, reason }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) { setFlash({ type: 'error', msg: data.error || 'Update failed' }); return }
      // Optimistically replace the row
      setOrders((prev) => prev.map((o) => (o.id === id ? data.order : o)))
      setFlash({ type: 'success', msg: `Order marked ${STATUS[newStatus]?.label || newStatus}.` })
      setRejecting(null)
      // Re-fetch counts silently
      fetch('/api/seller/orders', { credentials: 'include' })
        .then((r) => r.json()).then((d) => d?.ok && setCounts(d.counts || {})).catch(() => {})
    } catch { setFlash({ type: 'error', msg: 'Network error.' }) }
    finally { setBusyId('') }
  }

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (status !== 'all' && o.status !== status) return false
      if (!query) return true
      return (
        o.sellerOrderNumber?.toLowerCase().includes(query) ||
        o.parentOrderNumber?.toLowerCase().includes(query) ||
        o.retailerCode?.toLowerCase().includes(query) ||
        o.retailerName?.toLowerCase().includes(query) ||
        o.items?.some((it) => it.name?.toLowerCase().includes(query) || it.sku?.toLowerCase().includes(query))
      )
    })
  }, [orders, q, status])

  const kpis = useMemo(() => ({
    total:     orders.length,
    pending:   orders.filter((o) => o.status === 'placed').length,
    inFlight:  orders.filter((o) => ['accepted', 'ready_for_dispatch', 'dispatched'].includes(o.status)).length,
    delivered: orders.filter((o) => o.status === 'delivered').length,
    revenue:   orders
                 .filter((o) => ['accepted', 'ready_for_dispatch', 'dispatched', 'delivered'].includes(o.status))
                 .reduce((s, o) => s + Number(o.subtotal || 0), 0),
  }), [orders])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Link href="/seller/dashboard" className="hover:text-slate-900">Dashboard</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-medium">Order Details</span>
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-amber-600" /> Order Details
          </h1>
          <p className="mt-1 text-sm text-slate-500">Incoming purchase orders from retailers on Procur.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => { setLoading(true); load() }} className="rounded-xl h-10">
            <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Kpi label="Total Orders" value={kpis.total}     icon={ClipboardList} color="from-blue-500 to-indigo-600" />
        <Kpi label="New / Pending" value={kpis.pending}  icon={AlertCircle}   color="from-amber-500 to-orange-500" />
        <Kpi label="In Progress"   value={kpis.inFlight} icon={Truck}         color="from-violet-500 to-purple-600" />
        <Kpi label="Delivered"     value={kpis.delivered} icon={CheckCircle2} color="from-emerald-500 to-teal-600" />
        <Kpi label="Revenue"       value={currency(kpis.revenue)} icon={Banknote} color="from-cyan-500 to-blue-600" small />
      </div>

      {/* Flash */}
      <AnimatePresence>
        {flash.msg && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={cn('inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
              flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
            )}>
            {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
            {flash.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {FILTERS.map((f) => {
            const n = f.k === 'all' ? orders.length : orders.filter((o) => o.status === f.k).length
            return (
              <button key={f.k} onClick={() => setStatus(f.k)}
                className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                  status === f.k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
                {f.l} <span className="ml-1 opacity-70">({n})</span>
              </button>
            )
          })}
        </div>
        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order #, retailer, product or SKU…"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-40 rounded-2xl bg-slate-100 animate-pulse" />)}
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
                <OrderCard order={o} busy={busyId === o.id}
                  onAccept={() => updateStatus(o.id, 'accepted')}
                  onReject={() => setRejecting({ id: o.id, reason: '' })}
                  onReady={() => updateStatus(o.id, 'ready_for_dispatch')}
                  onDispatch={() => updateStatus(o.id, 'dispatched')}
                  onDeliver={() => updateStatus(o.id, 'delivered')}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Reject modal */}
      <AnimatePresence>
        {rejecting && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm grid place-items-center p-4"
            onClick={() => setRejecting(null)}>
            <motion.div initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 8 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6">
              <div className="inline-flex items-center gap-2">
                <div className="h-10 w-10 rounded-xl bg-red-50 grid place-items-center"><ThumbsDown className="h-5 w-5 text-red-600" /></div>
                <div>
                  <div className="font-bold text-slate-900">Reject this order?</div>
                  <div className="text-xs text-slate-500">The retailer will see this reason on their dashboard.</div>
                </div>
              </div>
              <textarea value={rejecting.reason} onChange={(e) => setRejecting({ ...rejecting, reason: e.target.value })}
                placeholder="e.g. Out of stock for size UK 8" rows={3}
                className="mt-4 w-full rounded-xl border border-slate-200 p-3 text-sm focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-100" />
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="outline" className="rounded-xl" onClick={() => setRejecting(null)}>Cancel</Button>
                <Button disabled={!rejecting.reason.trim() || busyId === rejecting.id}
                  onClick={() => updateStatus(rejecting.id, 'rejected', rejecting.reason.trim())}
                  className="rounded-xl bg-red-600 hover:bg-red-700">
                  {busyId === rejecting.id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ThumbsDown className="h-4 w-4 mr-2" />}
                  Reject Order
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------------- OrderCard ---------------- */

function OrderCard({ order, busy, onAccept, onReject, onReady, onDispatch, onDeliver }) {
  const s = STATUS[order.status] || STATUS.placed
  const StatusIcon = s.icon
  const firstItem = order.items?.[0]
  const moreCount = (order.items?.length || 0) - 1
  const a = order.address || {}

  return (
    <Card className="rounded-2xl border-slate-200 hover:border-slate-300 hover:shadow-md transition">
      <CardContent className="p-5">
        {/* Top row: retailer + status */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs bg-slate-100 text-slate-900 rounded-md px-2 py-0.5 border border-slate-200">
                {order.retailerCode}
              </span>
              <span className="text-sm font-semibold text-slate-900 truncate">{order.retailerName || 'Retailer'}</span>
              <span className="text-xs text-slate-500">· {timeAgo(order.createdAt)}</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-500 font-mono">
              {order.sellerOrderNumber} <span className="text-slate-300">·</span> Parent {order.parentOrderNumber}
            </div>
          </div>
          <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shrink-0', s.bg, s.text, s.border)}>
            <StatusIcon className="h-3 w-3" /> {s.label}
          </span>
        </div>

        {/* Middle: items + summary */}
        <div className="mt-4 grid md:grid-cols-[minmax(0,1.4fr),260px] gap-4">
          <div className="rounded-xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
            {(order.items || []).slice(0, 3).map((it, i) => (
              <div key={i} className="p-3 flex items-center gap-3">
                <div className="relative h-14 w-14 rounded-lg overflow-hidden bg-slate-100 shrink-0 grid place-items-center">
                  {it.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Package className="h-5 w-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 text-sm truncate">{it.name}</div>
                  <div className="text-[11px] font-mono text-slate-500">{it.sku}</div>
                  <div className="mt-0.5 text-[11px] text-slate-500">
                    {it.color && `${it.color} · `}
                    {!it.sizeBreakdown && it.size && `${it.size} · `}
                    Qty {it.quantity}
                    {it.pairsPerCarton ? ` (${(it.quantity / it.pairsPerCarton)}${(it.quantity % it.pairsPerCarton) === 0 ? '' : '~'} carton${it.quantity === it.pairsPerCarton ? '' : 's'})` : ''}
                  </div>
                  {/* Per-size demand — critical for the manufacturer to know
                      exactly which sizes to pack. */}
                  {it.sizeBreakdown && Object.keys(it.sizeBreakdown).length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {Object.entries(it.sizeBreakdown).map(([s, n]) => (
                        <span key={s}
                          className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">
                          {s} <span className="opacity-70">×</span> {n}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[10px] text-slate-400">Base {currency(it.basePrice ?? it.mrp)} × {it.quantity}</div>
                  <div className="text-[10px] text-red-500">−{currency(it.commission ?? 0)} × {it.quantity} commission</div>
                  <div className="font-bold text-emerald-700 text-sm">{currency((it.payoutPrice ?? it.mrp) * it.quantity)}</div>
                </div>
              </div>
            ))}
            {order.items?.length > 3 && (
              <div className="px-3 py-2 bg-slate-50/60 text-center text-[11px] text-slate-500">
                + {order.items.length - 3} more items
              </div>
            )}
          </div>

          <div className="rounded-xl bg-emerald-50/50 border border-emerald-100 p-4 space-y-2 text-sm">
            <div className="flex items-baseline justify-between">
              <span className="text-slate-600 text-xs">Item Count</span>
              <span className="font-semibold text-slate-900">{order.itemCount} pairs</span>
            </div>
            <div className="flex items-baseline justify-between text-[11px] text-slate-500">
              <span>Retailer paid</span>
              <span>{currency(order.retailerSubtotal ?? order.subtotal)}</span>
            </div>
            <div className="flex items-baseline justify-between text-[11px] text-red-600">
              <span>Platform commission ({order.commissionPct || 10}%)</span>
              <span>−{currency(order.commissionTotal ?? 0)}</span>
            </div>
            <div className="pt-2 border-t border-emerald-200/70 flex items-baseline justify-between">
              <span className="text-slate-700 text-xs font-semibold">Your Payout</span>
              <span className="font-bold text-emerald-700 text-lg">{currency(order.subtotal)}</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-slate-600 text-xs">Payment Mode</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><Banknote className="h-3 w-3" /> COD</span>
            </div>
            <div className="pt-2 border-t border-emerald-200/70 text-[11px] text-slate-600 space-y-0.5">
              <div className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {a.city}, {a.state} — {a.pincode}</div>
              <div className="text-[10px] text-slate-500 mt-1">
                Buyer contact details are kept private by Procur. Our logistics partner will reach the buyer directly at pickup / delivery.
              </div>
            </div>
          </div>
        </div>

        {/* Rejection reason */}
        {order.status === 'rejected' && order.rejectionReason && (
          <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <span className="font-semibold">Rejection reason:</span> {order.rejectionReason}
          </div>
        )}

        {/* Logistics info (populated by admin at dispatch time) */}
        {order.logistics && (order.status === 'dispatched' || order.status === 'delivered') && (
          <div className="mt-3 rounded-xl border border-violet-200 bg-violet-50/70 p-3">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-violet-900">
              <Truck className="h-4 w-4" /> Logistics assigned by Procur
            </div>
            <div className="mt-1 grid sm:grid-cols-3 gap-2 text-xs">
              <div>
                <div className="text-slate-500">Provider</div>
                <div className="font-semibold text-slate-900">{order.logistics.provider}</div>
              </div>
              <div>
                <div className="text-slate-500">Tracking / AWB</div>
                <div className="font-mono font-semibold text-slate-900">{order.logistics.trackingNumber}</div>
              </div>
              {order.logistics.docUrl && (
                <div>
                  <div className="text-slate-500">Shipping label</div>
                  <a href={order.logistics.docUrl} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-violet-700 hover:text-violet-900">
                    View / Download →
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {/* Packing slip — available from the moment the manufacturer has
              accepted the order so the warehouse team can start packing
              even before the courier has been assigned. */}
          {['accepted', 'ready_for_dispatch', 'dispatched', 'delivered'].includes(order.status) && (
            <a href={`/api/seller/orders/${order.id}/packing-slip`} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 px-3 h-10 text-xs font-semibold text-slate-700 transition">
              <Printer className="h-4 w-4" /> Print Packing Slip
            </a>
          )}
          {order.status === 'placed' && (
            <>
              <Button disabled={busy} onClick={onAccept} className="rounded-xl bg-emerald-600 hover:bg-emerald-700 h-10">
                {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ThumbsUp className="h-4 w-4 mr-2" />} Accept Order
              </Button>
              <Button disabled={busy} onClick={onReject} variant="outline" className="rounded-xl h-10 text-red-700 border-red-200 hover:bg-red-50 hover:border-red-300">
                <ThumbsDown className="h-4 w-4 mr-2" /> Reject
              </Button>
            </>
          )}
          {order.status === 'accepted' && (
            <Button disabled={busy} onClick={onReady} className="rounded-xl bg-amber-600 hover:bg-amber-700 h-10">
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <PackageCheck className="h-4 w-4 mr-2" />} Mark Ready for Dispatch
            </Button>
          )}
          {order.status === 'ready_for_dispatch' && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 border border-violet-100 px-3 py-2 text-xs font-semibold text-violet-800">
              <Truck className="h-4 w-4" /> Waiting for Procur logistics pickup
            </div>
          )}
          {order.status === 'dispatched' && (
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-violet-50 border border-violet-100 px-3 py-2 text-xs font-semibold text-violet-800">
              <Truck className="h-4 w-4" /> Dispatched by logistics
            </div>
          )}
          {order.status === 'delivered' && (
            <div className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Delivered on {new Date(order.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/* ---------------- small helpers ---------------- */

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
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Once a retailer places an order on your listed SKUs, it will appear here with retailer ID, product images, quantities and total value.
        </p>
        <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700">
          <Link href="/seller/products/new-single"><Sparkles className="h-4 w-4 mr-2" /> Add your first product <ArrowRight className="h-4 w-4 ml-2" /></Link>
        </Button>
      </CardContent>
    </Card>
  )
}
