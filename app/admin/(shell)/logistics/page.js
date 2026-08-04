'use client'

/**
 * Admin — Logistics & Dispatch
 * ----------------------------
 * Ops console for the Procur logistics team. Shows every seller order the
 * manufacturer has marked as "Ready for Dispatch" and lets the ops team:
 *   • Assign a logistics provider + AWB/tracking number.
 *   • Upload a shipping label (PDF / JPG / PNG) that is stored on R2 and
 *     shown to the seller inside their /seller/orders page.
 *   • Move the sub-order forward to `dispatched` and later to `delivered`.
 *
 * Sellers themselves can no longer transition to dispatched/delivered — that
 * lives with admin/logistics (server-side enforcement in seller-orders-service).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Truck, PackageCheck, Search, RefreshCw, Loader2, CheckCircle2, XCircle, AlertCircle,
  MapPin, Package, ClipboardList, Upload, File, X, ExternalLink, ArrowRight,
  Building2, User as UserIcon, FileText,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

const STATUS_META = {
  ready_for_dispatch: { label: 'Awaiting Dispatch', bg: 'bg-amber-50',   text: 'text-amber-700',   ring: 'ring-amber-200',   icon: PackageCheck },
  dispatched:         { label: 'In Transit',        bg: 'bg-violet-50',  text: 'text-violet-700',  ring: 'ring-violet-200',  icon: Truck },
  delivered:          { label: 'Delivered',         bg: 'bg-emerald-50', text: 'text-emerald-700', ring: 'ring-emerald-200', icon: CheckCircle2 },
  placed:             { label: 'Placed',            bg: 'bg-blue-50',    text: 'text-blue-700',    ring: 'ring-blue-200',    icon: ClipboardList },
  accepted:           { label: 'Accepted',          bg: 'bg-indigo-50',  text: 'text-indigo-700',  ring: 'ring-indigo-200',  icon: ClipboardList },
  rejected:           { label: 'Rejected',          bg: 'bg-red-50',     text: 'text-red-700',     ring: 'ring-red-200',     icon: XCircle },
}

const TABS = [
  { key: 'ready_for_dispatch', label: 'Awaiting Dispatch' },
  { key: 'dispatched',         label: 'In Transit' },
  { key: 'delivered',          label: 'Delivered' },
  { key: 'all',                label: 'All' },
]

function timeAgo(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const s = Math.floor(diff / 1000); if (s < 60) return 'just now'
  const m = Math.floor(s / 60);      if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60);      if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24);      if (d < 30) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function AdminLogisticsPage() {
  const [orders, setOrders] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('ready_for_dispatch')
  const [q, setQ] = useState('')
  const [dispatching, setDispatching] = useState(null) // { order }
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams()
      if (tab !== 'all') params.set('status', tab)
      if (q.trim())      params.set('q', q.trim())
      const r = await fetch(`/api/admin/seller-orders?${params}`, { credentials: 'include' })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Failed to load orders')
      setOrders(d.orders || [])
      setCounts(d.counts || {})
    } catch (e) {
      toast.error(e.message || 'Failed to load orders')
    } finally { setLoading(false) }
  }, [tab, q])

  useEffect(() => { setLoading(true); load() }, [load])

  async function markDelivered(order) {
    setBusyId(order.id)
    try {
      const r = await fetch(`/api/admin/seller-orders/${order.id}/deliver`, {
        method: 'POST', credentials: 'include',
      })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Could not mark delivered')
      toast.success(`${order.sellerOrderNumber} marked delivered`)
      setOrders((prev) => prev.map((o) => (o.id === order.id ? d.order : o)))
      // Refresh counts silently.
      load()
    } catch (e) { toast.error(e.message) }
    finally { setBusyId('') }
  }

  const filtered = useMemo(() => {
    // Server already applies status + q, but keep local safety net.
    return orders
  }, [orders])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Truck className="h-7 w-7 text-violet-600" /> Logistics &amp; Dispatch
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Assign a courier, upload the shipping label, and progress each seller sub-order
            from <b>Ready</b> → <b>Dispatched</b> → <b>Delivered</b>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Order #, retailer, manufacturer, AWB…"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100" />
          </div>
          <Button variant="outline" onClick={() => { setLoading(true); load() }} className="rounded-xl h-10">
            <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Kpi label="Awaiting Dispatch" value={counts.ready_for_dispatch || 0} icon={PackageCheck} color="from-amber-500 to-orange-500" />
        <Kpi label="In Transit"        value={counts.dispatched || 0}         icon={Truck}         color="from-violet-500 to-purple-600" />
        <Kpi label="Delivered"         value={counts.delivered  || 0}         icon={CheckCircle2}  color="from-emerald-500 to-teal-600" />
        <Kpi label="Total Sub-Orders"  value={counts.total || 0}              icon={ClipboardList} color="from-blue-500 to-indigo-600" />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((t) => {
          const n = t.key === 'all' ? (counts.total || 0) : (counts[t.key] || 0)
          return (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={cn('rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                tab === t.key ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
              )}>
              {t.label} <span className="ml-1 opacity-70">({n})</span>
            </button>
          )
        })}
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-40 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {filtered.map((o, i) => (
              <motion.div key={o.id}
                initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, delay: i * 0.02 }}>
                <OrderCard order={o} busy={busyId === o.id}
                  onDispatchClick={() => setDispatching({ order: o })}
                  onDeliver={() => markDelivered(o)}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {dispatching?.order && (
          <DispatchDialog
            order={dispatching.order}
            onClose={() => setDispatching(null)}
            onDone={(updated) => {
              toast.success(`${updated.sellerOrderNumber} dispatched via ${updated.logistics?.provider}`)
              setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)))
              setDispatching(null)
              load()
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------ Order card ------------------------ */

function OrderCard({ order, busy, onDispatchClick, onDeliver }) {
  const meta = STATUS_META[order.status] || STATUS_META.placed
  const Icon = meta.icon
  const a = order.address || {}
  const items = order.items || []
  return (
    <Card className="rounded-2xl border-slate-200 hover:border-slate-300 hover:shadow-md transition">
      <CardContent className="p-5">
        {/* Top row: manufacturer + retailer + status */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs bg-violet-50 text-violet-800 rounded-md px-2 py-0.5 border border-violet-100">
                {order.sellerOrderNumber}
              </span>
              <span className={cn('inline-flex items-center gap-1.5 rounded-full ring-1 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider', meta.bg, meta.text, meta.ring)}>
                <Icon className="h-3 w-3" /> {meta.label}
              </span>
              <span className="text-xs text-slate-500">· {timeAgo(order.updatedAt || order.createdAt)}</span>
            </div>
            <div className="text-xs text-slate-500 font-mono">
              Parent {order.parentOrderNumber}
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-800">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-slate-400" />
                <span className="font-semibold">{order.manufacturerName || 'Manufacturer'}</span>
                <span className="font-mono text-[10px] text-slate-500">{order.manufacturerCode}</span>
              </span>
              <span className="text-slate-300">→</span>
              <span className="inline-flex items-center gap-1.5">
                <UserIcon className="h-4 w-4 text-slate-400" />
                <span className="font-semibold">{order.retailerName || 'Retailer'}</span>
                <span className="font-mono text-[10px] text-slate-500">{order.retailerCode}</span>
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Sub-order value</div>
            <div className="text-lg font-bold text-slate-900">{currency(order.retailerSubtotal ?? order.subtotal)}</div>
            <div className="text-[11px] text-slate-500">{order.itemCount} pairs</div>
          </div>
        </div>

        {/* Item preview + address */}
        <div className="mt-4 grid md:grid-cols-[minmax(0,1.5fr),260px] gap-4">
          <div className="rounded-xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
            {items.slice(0, 3).map((it, i) => (
              <div key={i} className="p-3 flex items-center gap-3">
                <div className="relative h-12 w-12 rounded-lg overflow-hidden bg-slate-100 shrink-0 grid place-items-center">
                  {it.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={it.image} alt="" className="h-full w-full object-cover" />
                    : <Package className="h-5 w-5 text-slate-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-900 text-sm truncate">{it.name}</div>
                  <div className="text-[11px] font-mono text-slate-500">
                    {it.sku} · Qty {it.quantity}{it.color ? ` · ${it.color}` : ''}{it.size ? ` · ${it.size}` : ''}
                  </div>
                </div>
              </div>
            ))}
            {items.length > 3 && (
              <div className="px-3 py-2 bg-slate-50/60 text-center text-[11px] text-slate-500">+ {items.length - 3} more items</div>
            )}
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-700 space-y-1.5">
            <div className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" /> Ship to
            </div>
            <div className="text-slate-700">{a.fullName || order.retailerName}</div>
            <div className="text-slate-600 leading-relaxed">
              {a.address}{a.city ? `, ${a.city}` : ''}<br />
              {a.state} — {a.pincode}
            </div>
            {a.mobile && <div className="text-[11px] text-slate-500">📞 {a.mobile}</div>}
          </div>
        </div>

        {/* Logistics info if already dispatched */}
        {order.logistics && (
          <div className="mt-3 rounded-xl border border-violet-100 bg-violet-50/60 p-3 text-sm">
            <div className="flex items-center gap-2 text-violet-900 font-semibold">
              <Truck className="h-4 w-4" /> Logistics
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
                    <FileText className="h-3.5 w-3.5" /> {order.logistics.docName || 'Open'} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
            {order.logistics.notes && (
              <div className="mt-2 text-[11px] text-slate-600 italic">Note: {order.logistics.notes}</div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {order.status === 'ready_for_dispatch' && (
            <Button onClick={onDispatchClick} className="rounded-xl bg-violet-600 hover:bg-violet-700 h-10">
              <Truck className="h-4 w-4 mr-2" /> Assign Logistics &amp; Dispatch
            </Button>
          )}
          {order.status === 'dispatched' && (
            <Button onClick={onDeliver} disabled={busy} className="rounded-xl bg-emerald-600 hover:bg-emerald-700 h-10">
              {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
              Mark Delivered
            </Button>
          )}
          {order.status === 'delivered' && (
            <div className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4" /> Delivered on {new Date(order.deliveredAt || order.updatedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
            </div>
          )}
          {(order.status === 'placed' || order.status === 'accepted' || order.status === 'rejected') && (
            <div className="text-xs text-slate-500 inline-flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4" /> Waiting for manufacturer to mark this ready.
            </div>
          )}
          <Link href={`/admin/orders/${order.parentOrderId}`} className="ml-auto text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1">
            View parent order <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

/* ------------------------ Dispatch dialog ------------------------ */

function DispatchDialog({ order, onClose, onDone }) {
  const [provider, setProvider]     = useState('')
  const [tracking, setTracking]     = useState('')
  const [notes, setNotes]           = useState('')
  const [file, setFile]             = useState(null)
  const [uploading, setUploading]   = useState(false)
  const [uploaded, setUploaded]     = useState(null) // { url, name }
  const [submitting, setSubmitting] = useState(false)
  const inputRef = useRef(null)

  const PRESETS = ['Delhivery', 'Blue Dart', 'DTDC', 'Ecom Express', 'XpressBees', 'Shadowfax', 'India Post', 'Procur Express']

  async function uploadLabel(chosen) {
    if (!chosen) return
    const okTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
    if (!okTypes.includes(chosen.type)) {
      toast.error('Only PDF, JPG, PNG or WEBP files are allowed.')
      return
    }
    if (chosen.size > 16 * 1024 * 1024) {
      toast.error('File too large (max 16 MB).')
      return
    }
    setFile(chosen); setUploading(true)
    try {
      const fd = new FormData()
      fd.append('files', chosen)
      fd.append('kind', 'logistics')
      fd.append('prefix', `logistics/${order.sellerOrderNumber}`)
      const r = await fetch('/api/uploads', { method: 'POST', credentials: 'include', body: fd })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Upload failed')
      const [u] = d.files
      setUploaded({ url: u.url, name: chosen.name })
      toast.success('Shipping label uploaded')
    } catch (e) {
      toast.error(e.message || 'Upload failed')
      setFile(null)
    } finally { setUploading(false) }
  }

  async function submit(e) {
    e.preventDefault()
    if (!provider.trim() || !tracking.trim()) {
      toast.error('Provider and tracking number are required.')
      return
    }
    setSubmitting(true)
    try {
      const r = await fetch(`/api/admin/seller-orders/${order.id}/dispatch`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: provider.trim(),
          trackingNumber: tracking.trim(),
          docUrl: uploaded?.url || null,
          docName: uploaded?.name || null,
          notes: notes.trim() || null,
        }),
      })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Dispatch failed')
      onDone(d.order)
    } catch (e) { toast.error(e.message) }
    finally { setSubmitting(false) }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto"
      onClick={onClose}>
      <motion.form onSubmit={submit}
        initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 my-8">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-2 font-bold text-slate-900">
                <div className="h-9 w-9 rounded-xl bg-violet-100 grid place-items-center"><Truck className="h-5 w-5 text-violet-700" /></div>
                Assign Logistics
              </div>
              <div className="text-xs text-slate-500 mt-1 font-mono">
                {order.sellerOrderNumber} · {order.manufacturerName} → {order.retailerName}
              </div>
            </div>
            <button type="button" onClick={onClose} className="h-8 w-8 rounded-full grid place-items-center hover:bg-slate-100 text-slate-500">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          {/* Provider */}
          <label className="block">
            <div className="text-xs uppercase tracking-widest font-bold text-slate-600">Logistics Provider <span className="text-red-500">*</span></div>
            <input required value={provider} onChange={(e) => setProvider(e.target.value)}
              placeholder="e.g. Delhivery" list="provider-list"
              className="mt-1.5 w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100" />
            <datalist id="provider-list">
              {PRESETS.map((p) => <option key={p} value={p} />)}
            </datalist>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {PRESETS.map((p) => (
                <button key={p} type="button" onClick={() => setProvider(p)}
                  className={cn('text-[10px] px-2 py-0.5 rounded-full border',
                    provider === p ? 'bg-violet-600 text-white border-violet-600' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400')}>
                  {p}
                </button>
              ))}
            </div>
          </label>

          {/* Tracking */}
          <label className="block">
            <div className="text-xs uppercase tracking-widest font-bold text-slate-600">Tracking / AWB Number <span className="text-red-500">*</span></div>
            <input required value={tracking} onChange={(e) => setTracking(e.target.value)}
              placeholder="e.g. 5217XXXXXXXX"
              className="mt-1.5 w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100" />
          </label>

          {/* File upload */}
          <div>
            <div className="text-xs uppercase tracking-widest font-bold text-slate-600">Shipping Label (optional)</div>
            <div className="text-[11px] text-slate-500 mt-0.5">PDF / JPG / PNG / WEBP — up to 16 MB. Shown to the seller in their portal.</div>
            <div className="mt-1.5">
              <input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" className="hidden"
                onChange={(e) => uploadLabel(e.target.files?.[0])} />
              {uploaded ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-emerald-100 grid place-items-center"><File className="h-5 w-5 text-emerald-700" /></div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-emerald-900 truncate">{uploaded.name}</div>
                    <div className="text-[11px] text-emerald-700">Uploaded to Procur R2</div>
                  </div>
                  <button type="button" onClick={() => { setUploaded(null); setFile(null); if (inputRef.current) inputRef.current.value = '' }}
                    className="h-7 w-7 rounded-md grid place-items-center hover:bg-emerald-100 text-emerald-800">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
                  className="w-full rounded-xl border-2 border-dashed border-slate-300 hover:border-violet-400 hover:bg-violet-50/40 transition p-5 text-center">
                  {uploading ? (
                    <div className="inline-flex items-center gap-2 text-violet-700 text-sm font-semibold">
                      <Loader2 className="h-4 w-4 animate-spin" /> Uploading {file?.name}…
                    </div>
                  ) : (
                    <>
                      <Upload className="h-6 w-6 mx-auto text-slate-400" />
                      <div className="mt-2 text-sm font-semibold text-slate-700">Click to upload shipping label</div>
                      <div className="text-[11px] text-slate-500">PDF / JPG / PNG / WEBP · max 16 MB</div>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Notes */}
          <label className="block">
            <div className="text-xs uppercase tracking-widest font-bold text-slate-600">Internal notes (optional)</div>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Fragile — handle with care. Pickup scheduled for 6 PM."
              className="mt-1.5 w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-100" />
          </label>
        </div>

        <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50 rounded-b-3xl">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
          <Button type="submit" disabled={submitting || uploading || !provider.trim() || !tracking.trim()}
            className="rounded-xl bg-violet-600 hover:bg-violet-700 min-w-[180px]">
            {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Truck className="h-4 w-4 mr-2" />}
            Dispatch Order
          </Button>
        </div>
      </motion.form>
    </motion.div>
  )
}

/* ------------------------ helpers ------------------------ */

function Kpi({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3 hover:shadow-md transition">
      <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center shrink-0 text-white shadow-sm', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
        <div className="font-bold text-slate-900 text-xl truncate">{value}</div>
      </div>
    </div>
  )
}

function EmptyState() {
  return (
    <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50/60">
      <CardContent className="p-12 text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-white border border-slate-200 grid place-items-center shadow-sm">
          <Truck className="h-7 w-7 text-slate-400" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900">Nothing to dispatch right now</h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          When a manufacturer marks a sub-order as <b>Ready for Dispatch</b>, it will appear here for the ops team to assign a courier.
        </p>
      </CardContent>
    </Card>
  )
}
