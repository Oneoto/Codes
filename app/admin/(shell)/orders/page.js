'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  ClipboardList, Search, RefreshCw, Package, Truck, Store, Factory,
  CheckCircle2, XCircle, Clock, ArrowRight, Loader2, Mail, AlertTriangle, X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

/* -------------------- Status metadata --------------------------------- */

const PARENT_STATUS = {
  placed:    { label: 'Placed',    tone: 'bg-blue-50 text-blue-700 border-blue-100' },
  shipped:   { label: 'Shipped',   tone: 'bg-violet-50 text-violet-700 border-violet-100' },
  delivered: { label: 'Delivered', tone: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  cancelled: { label: 'Cancelled', tone: 'bg-red-50 text-red-700 border-red-100' },
}

const SUB_STATUS = {
  placed:              { label: 'Placed',              tone: 'bg-blue-50 text-blue-700 border-blue-100',        icon: Clock },
  accepted:            { label: 'Accepted',            tone: 'bg-amber-50 text-amber-700 border-amber-100',     icon: CheckCircle2 },
  ready_for_dispatch:  { label: 'Ready · Logistics',   tone: 'bg-cyan-50 text-cyan-700 border-cyan-100',        icon: Truck },
  dispatched:          { label: 'Dispatched',          tone: 'bg-violet-50 text-violet-700 border-violet-100',  icon: Truck },
  delivered:           { label: 'Delivered',           tone: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: CheckCircle2 },
  rejected:            { label: 'Rejected',            tone: 'bg-red-50 text-red-700 border-red-100',           icon: XCircle },
}

const PARENT_FILTERS = ['all', 'placed', 'shipped', 'delivered', 'cancelled']
const SUB_FILTERS    = ['all', 'placed', 'accepted', 'ready_for_dispatch', 'dispatched', 'delivered', 'rejected']

/* -------------------- Component --------------------------------------- */

export default function AdminOrders() {
  const [tab, setTab] = useState('sub')  // 'parent' | 'sub'

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-amber-600" /> Order Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Every parent retailer order and every manufacturer sub-order across the marketplace. Assign a courier as soon as a manufacturer accepts.
          </p>
        </div>
      </div>

      <div className="inline-flex bg-slate-100 rounded-xl p-1">
        <TabButton active={tab === 'sub'}    onClick={() => setTab('sub')}    icon={Factory} label="Sub-Orders (per manufacturer)" />
        <TabButton active={tab === 'parent'} onClick={() => setTab('parent')} icon={Store}   label="Parent Orders (retailer)" />
      </div>

      {tab === 'parent' ? <ParentOrders /> : <SubOrders />}
    </div>
  )
}

function TabButton({ active, onClick, icon: Icon, label }) {
  return (
    <button onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition',
        active ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900',
      )}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  )
}

/* -------------------- Parent Orders view ------------------------------ */

function ParentOrders() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (status !== 'all') p.set('status', status)
      if (q) p.set('q', q)
      const res = await fetch('/api/admin/orders?' + p.toString(), { credentials: 'include' })
      const d = await res.json(); if (d.ok) setRows(d.orders || [])
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [status])

  const totals = useMemo(() => ({
    gmv: rows.reduce((s, o) => s + Number(o.total || 0), 0),
    orders: rows.length,
  }), [rows])

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat label="Total Orders" value={totals.orders} />
        <MiniStat label="GMV in view" value={currency(totals.gmv)} />
        <MiniStat label="Avg. Order" value={currency(totals.orders ? totals.gmv / totals.orders : 0)} />
        <MiniStat label="Filter" value={status.toUpperCase()} />
      </div>

      <FiltersBar
        filters={PARENT_FILTERS}
        status={status}
        setStatus={setStatus}
        q={q}
        setQ={setQ}
        onSearch={load}
        loading={loading}
        placeholder="Order #, retailer email/name…"
      />

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3">Order #</th>
              <th className="text-left py-3">Retailer</th>
              <th className="text-left py-3">Items</th>
              <th className="text-right py-3">Total</th>
              <th className="text-center py-3">Status</th>
              <th className="text-left py-3 pr-4">Placed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((o) => {
              const st = PARENT_STATUS[o.status] || { label: o.status, tone: 'bg-slate-100 text-slate-700 border-slate-200' }
              return (
                <tr key={o.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs text-slate-900">{o.orderNumber}</td>
                  <td className="py-3">
                    <div className="text-xs font-semibold text-slate-900 truncate max-w-[180px]">{o.retailerName || '—'}</div>
                    <div className="text-[11px] text-slate-500">{o.retailerEmail}</div>
                  </td>
                  <td className="py-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1"><Package className="h-3 w-3" /> {o.items?.reduce((s, it) => s + Number(it.quantity || 0), 0)} pcs</span>
                  </td>
                  <td className="py-3 text-right font-bold text-slate-900">{currency(o.total)}</td>
                  <td className="py-3 text-center">
                    <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border', st.tone)}>{st.label}</span>
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-500">{o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                </tr>
              )
            })}
            {rows.length === 0 && !loading && (<tr><td colSpan={6} className="py-12 text-center text-sm text-slate-500">No orders match.</td></tr>)}
            {loading && rows.length === 0 && (<tr><td colSpan={6} className="py-12 text-center text-sm text-slate-500"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Loading…</td></tr>)}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}

/* -------------------- Sub Orders view --------------------------------- */

function SubOrders() {
  const [rows, setRows] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('accepted')  // default to actionable bucket
  const [assignFor, setAssignFor] = useState(null)  // sub-order object being assigned

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (status !== 'all') p.set('status', status)
      if (q) p.set('q', q)
      const res = await fetch('/api/admin/seller-orders?' + p.toString(), { credentials: 'include' })
      const d = await res.json()
      if (d.ok) { setRows(d.orders || []); setCounts(d.counts || {}) }
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [status])

  const acceptedCount   = counts.accepted || 0
  const readyCount      = counts.ready_for_dispatch || 0
  const dispatchedCount = counts.dispatched || 0
  const deliveredCount  = counts.delivered || 0

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <MiniStat label="Awaiting Logistics"  value={acceptedCount}   accent="amber"  onClick={() => setStatus('accepted')} />
        <MiniStat label="Ready · Dispatching" value={readyCount}      accent="cyan"   onClick={() => setStatus('ready_for_dispatch')} />
        <MiniStat label="In Transit"          value={dispatchedCount} accent="violet" onClick={() => setStatus('dispatched')} />
        <MiniStat label="Delivered"           value={deliveredCount}  accent="emerald" onClick={() => setStatus('delivered')} />
        <MiniStat label="Total Sub-Orders"    value={counts.total || 0} onClick={() => setStatus('all')} />
      </div>

      {status === 'accepted' && acceptedCount > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
          <div className="text-sm text-amber-900">
            <div className="font-semibold">{acceptedCount} sub-order{acceptedCount === 1 ? '' : 's'} waiting for logistics</div>
            <div className="text-amber-800/80">Assign a courier. Two emails will be triggered — one to the manufacturer (pack in 48h) and one to the retailer (ships in 48h).</div>
          </div>
        </div>
      )}

      <FiltersBar
        filters={SUB_FILTERS}
        status={status}
        setStatus={setStatus}
        q={q}
        setQ={setQ}
        onSearch={load}
        loading={loading}
        placeholder="SORD-#, ORD-#, manufacturer, retailer email…"
      />

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="text-left px-4 py-3">Sub-Order #</th>
              <th className="text-left py-3">Manufacturer</th>
              <th className="text-left py-3">Retailer</th>
              <th className="text-left py-3">Items</th>
              <th className="text-right py-3">Payout</th>
              <th className="text-center py-3">Status</th>
              <th className="text-left py-3">Logistics</th>
              <th className="text-right py-3 pr-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((o) => {
              const meta = SUB_STATUS[o.status] || { label: o.status, tone: 'bg-slate-100 text-slate-700 border-slate-200', icon: Clock }
              const Icon = meta.icon
              return (
                <tr key={o.id} className="hover:bg-slate-50 align-top">
                  <td className="px-4 py-3">
                    <div className="font-mono text-xs font-semibold text-slate-900">{o.sellerOrderNumber}</div>
                    <div className="text-[11px] text-slate-500 font-mono">↳ {o.parentOrderNumber}</div>
                  </td>
                  <td className="py-3">
                    <div className="text-xs font-semibold text-slate-900 truncate max-w-[180px]">{o.manufacturerName || '—'}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{o.manufacturerCode}</div>
                  </td>
                  <td className="py-3">
                    <div className="text-xs font-semibold text-slate-900 truncate max-w-[180px]">{o.retailerName || '—'}</div>
                    <div className="text-[11px] text-slate-500">{o.retailerEmail}</div>
                  </td>
                  <td className="py-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1"><Package className="h-3 w-3" /> {o.itemCount || 0} pcs</span>
                  </td>
                  <td className="py-3 text-right">
                    <div className="font-bold text-slate-900">{currency(o.subtotal)}</div>
                    <div className="text-[11px] text-slate-500">retail {currency(o.retailerSubtotal)}</div>
                  </td>
                  <td className="py-3 text-center">
                    <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border', meta.tone)}>
                      <Icon className="h-3 w-3" /> {meta.label}
                    </span>
                  </td>
                  <td className="py-3">
                    {o.logistics?.courierName ? (
                      <div>
                        <div className="text-xs font-semibold text-slate-900 inline-flex items-center gap-1"><Truck className="h-3 w-3 text-cyan-600" /> {o.logistics.courierName}</div>
                        <div className="text-[11px] text-slate-500">Assigned {new Date(o.logistics.assignedAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                      </div>
                    ) : (<span className="text-[11px] text-slate-400 italic">Not assigned</span>)}
                  </td>
                  <td className="py-3 pr-4 text-right">
                    {o.status === 'accepted' ? (
                      <Button
                        size="sm"
                        onClick={() => setAssignFor(o)}
                        className="rounded-lg bg-amber-600 hover:bg-amber-700 text-white h-8 px-3 text-xs font-bold"
                      >
                        <Truck className="h-3.5 w-3.5 mr-1" /> Assign Logistics
                      </Button>
                    ) : (
                      <span className="text-[11px] text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && !loading && (<tr><td colSpan={8} className="py-12 text-center text-sm text-slate-500">No sub-orders in this bucket.</td></tr>)}
            {loading && rows.length === 0 && (<tr><td colSpan={8} className="py-12 text-center text-sm text-slate-500"><Loader2 className="inline h-4 w-4 animate-spin mr-2" />Loading…</td></tr>)}
          </tbody>
        </table>
      </CardContent></Card>

      {assignFor && (
        <AssignLogisticsModal
          order={assignFor}
          onClose={() => setAssignFor(null)}
          onDone={() => { setAssignFor(null); load() }}
        />
      )}
    </div>
  )
}

/* -------------------- Reusable filter bar ----------------------------- */

function FiltersBar({ filters, status, setStatus, q, setQ, onSearch, loading, placeholder }) {
  return (
    <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button key={f} onClick={() => setStatus(f)}
            className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
              status === f ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
            {String(f).replaceAll('_', ' ').toUpperCase()}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <form onSubmit={(e) => { e.preventDefault(); onSearch() }} className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder}
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100" />
        </form>
        <Button variant="outline" onClick={onSearch} className="rounded-xl h-10">
          <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh
        </Button>
      </div>
    </div>
  )
}

/* -------------------- Mini-stat card ---------------------------------- */

function MiniStat({ label, value, accent, onClick }) {
  const tones = {
    amber:   'ring-amber-200/60 bg-amber-50/40',
    cyan:    'ring-cyan-200/60 bg-cyan-50/40',
    violet:  'ring-violet-200/60 bg-violet-50/40',
    emerald: 'ring-emerald-200/60 bg-emerald-50/40',
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'text-left rounded-2xl bg-white border border-slate-200 p-4 transition',
        onClick && 'hover:border-slate-300 hover:shadow-sm',
        accent && `ring-1 ${tones[accent] || ''}`,
      )}
    >
      <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
      <div className="mt-1 text-lg font-bold text-slate-900 truncate">{value}</div>
    </button>
  )
}

/* -------------------- Assign Logistics Modal -------------------------- */

const COURIER_SUGGESTIONS = ['Delhivery', 'Blue Dart', 'DTDC', 'Xpressbees', 'Ecom Express', 'Shadowfax', 'India Post']

function AssignLogisticsModal({ order, onClose, onDone }) {
  const [courier, setCourier] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e?.preventDefault?.()
    if (!courier.trim()) { toast.error('Courier / logistics partner name is required.'); return }
    setBusy(true)
    try {
      const res = await fetch(`/api/admin/seller-orders/${order.id}/assign-logistics`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courierName: courier.trim(), notes: notes.trim() }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok || !d.ok) {
        toast.error(d.error || 'Failed to assign logistics.')
        return
      }
      const mfrEmail = d.emails?.manufacturer
      const retEmail = d.emails?.retailer
      const parts = []
      if (mfrEmail?.ok) parts.push('manufacturer notified')
      if (retEmail?.ok) parts.push('retailer notified')
      const suffix = parts.length ? ` (${parts.join(', ')})` : ''
      toast.success(`Logistics assigned to ${courier.trim()}${suffix}.`)
      if (mfrEmail && !mfrEmail.ok) toast.warning('Manufacturer email failed: ' + mfrEmail.error)
      if (retEmail && !retEmail.ok) toast.warning('Retailer email failed: ' + retEmail.error)
      onDone?.()
    } catch (err) {
      toast.error(err.message || 'Assign logistics failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="p-5 border-b border-slate-200 flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 grid place-items-center shrink-0">
            <Truck className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="text-base font-bold text-slate-900">Assign Logistics Partner</div>
            <div className="text-xs text-slate-500 mt-0.5 font-mono">{order.sellerOrderNumber} · {order.parentOrderNumber}</div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"><X className="h-4 w-4" /></button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Manufacturer</div>
              <div className="mt-1 text-sm font-semibold text-slate-900 truncate">{order.manufacturerName || '—'}</div>
              <div className="text-[11px] text-slate-500 font-mono">{order.manufacturerCode}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Retailer</div>
              <div className="mt-1 text-sm font-semibold text-slate-900 truncate">{order.retailerName || '—'}</div>
              <div className="text-[11px] text-slate-500 truncate">{order.retailerEmail}</div>
            </div>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-100 p-3 text-xs text-amber-900">
            <div className="font-semibold inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" /> On submit, we&apos;ll email:</div>
            <ul className="mt-1.5 ml-4 list-disc space-y-0.5 text-amber-900/85">
              <li>Manufacturer — <em>Pack the order, pickup in 48 hours</em>.</li>
              <li>Retailer — <em>Your product ships in 48 hours, tracking to follow</em>.</li>
            </ul>
          </div>

          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Courier / Logistics Partner *</label>
              <input
                autoFocus
                value={courier}
                onChange={(e) => setCourier(e.target.value)}
                placeholder="e.g. Delhivery, Blue Dart…"
                className="mt-1 w-full h-10 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COURIER_SUGGESTIONS.map((s) => (
                  <button
                    type="button"
                    key={s}
                    onClick={() => setCourier(s)}
                    className={cn(
                      'text-[11px] px-2 py-0.5 rounded-full border font-semibold',
                      courier === s
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-400',
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-widest text-slate-600">Internal Notes (optional)</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                placeholder="e.g. handle with care, fragile carton…"
                className="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100 resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={busy} className="rounded-xl h-10">Cancel</Button>
              <Button
                type="submit"
                disabled={busy || !courier.trim()}
                className="rounded-xl h-10 bg-amber-600 hover:bg-amber-700 text-white font-bold"
              >
                {busy ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <ArrowRight className="h-4 w-4 mr-1.5" />}
                {busy ? 'Assigning…' : 'Assign & Notify'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
