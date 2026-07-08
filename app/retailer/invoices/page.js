'use client'

/**
 * Retailer Invoices — /retailer/invoices
 *
 * Every order generates one GST tax invoice. This page lists all invoices
 * with month filter, search, KPIs, and a one-click PDF download per row.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Receipt, Search, RefreshCw, ChevronRight, ArrowRight, Filter, Download,
  CheckCircle2, Clock, XCircle, Banknote, FileText, Sparkles, Inbox,
  CalendarDays, IndianRupee,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

function invoiceNumberFor(orderNumber) {
  return `INV-${String(orderNumber || '').replace(/^ORD-/, '')}`
}

function monthKey(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}
function monthLabel(key) {
  if (!key) return ''
  const [y, m] = key.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
}

const PAYMENT_STATUS = {
  pending: { label: 'Payment Due', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100', icon: Clock },
  paid:    { label: 'Paid',        bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100', icon: CheckCircle2 },
  refunded:{ label: 'Refunded',    bg: 'bg-slate-100', text: 'text-slate-700', border: 'border-slate-200', icon: XCircle },
}

export default function InvoicesPage() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [month, setMonth] = useState('all')

  async function load() {
    setError('')
    try {
      const res = await fetch('/api/orders', { credentials: 'include' })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to load invoices')
      setOrders(data.orders || [])
    } catch (e) { setError(e.message) } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const months = useMemo(() => {
    const set = new Set(orders.map((o) => monthKey(o.createdAt)))
    return Array.from(set).sort().reverse()
  }, [orders])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return orders.filter((o) => {
      if (month !== 'all' && monthKey(o.createdAt) !== month) return false
      if (!query) return true
      const inv = invoiceNumberFor(o.orderNumber).toLowerCase()
      return (
        inv.includes(query) ||
        o.orderNumber?.toLowerCase().includes(query) ||
        o.items?.some((it) => it.name?.toLowerCase().includes(query) || it.sku?.toLowerCase().includes(query))
      )
    })
  }, [orders, q, month])

  const kpis = useMemo(() => {
    const subtotal = orders.reduce((s, o) => s + (o.totals?.subtotal || 0), 0)
    const tax = orders.reduce((s, o) => s + (o.totals?.gst || 0), 0)
    const total = orders.reduce((s, o) => s + (o.totals?.total || 0), 0)
    const paid = orders.filter((o) => o.paymentStatus === 'paid').length
    const pending = orders.filter((o) => o.paymentStatus === 'pending').length
    return { total, tax, subtotal, count: orders.length, paid, pending }
  }, [orders])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-medium">Invoices</span>
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Receipt className="h-6 w-6 text-blue-600" /> Invoices
          </h1>
          <p className="mt-1 text-sm text-slate-500">Every GST tax invoice for orders placed on Procur.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => { setLoading(true); load() }} className="rounded-xl h-10">
            <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="Total Invoices" value={kpis.count}          icon={FileText}       color="from-blue-500 to-indigo-600" />
        <Kpi label="Total Value"    value={currency(kpis.total)} icon={IndianRupee}   color="from-violet-500 to-purple-600" small />
        <Kpi label="GST Paid"       value={currency(kpis.tax)}   icon={Banknote}      color="from-emerald-500 to-teal-600" small />
        <Kpi label="Payment Due"    value={kpis.pending}         icon={Clock}         color="from-amber-500 to-orange-500" />
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button onClick={() => setMonth('all')}
            className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
              month === 'all' ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
            All months <span className="ml-1 opacity-70">({orders.length})</span>
          </button>
          {months.map((m) => (
            <button key={m} onClick={() => setMonth(m)}
              className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition inline-flex items-center gap-1',
                month === m ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
              <CalendarDays className="h-3 w-3 opacity-70" /> {monthLabel(m)}
              <span className="opacity-70">({orders.filter((o) => monthKey(o.createdAt) === m).length})</span>
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search invoice #, order #, product…"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-20 border-b border-slate-100 bg-slate-50/40 animate-pulse" />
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
        <EmptyState hasAny={orders.length > 0} clear={() => { setMonth('all'); setQ('') }} />
      ) : (
        <Card className="rounded-2xl border-slate-200 overflow-hidden">
          {/* Table header */}
          <div className="hidden md:grid grid-cols-[1.4fr,1.4fr,1fr,1fr,1fr,1fr,1.2fr] gap-3 px-5 py-3 bg-slate-50 border-b border-slate-100 text-[10px] uppercase tracking-widest text-slate-500 font-bold">
            <div>Invoice #</div>
            <div>Order</div>
            <div>Date</div>
            <div className="text-right">Subtotal</div>
            <div className="text-right">GST</div>
            <div className="text-right">Total</div>
            <div className="text-right">Action</div>
          </div>

          <div className="divide-y divide-slate-100">
            <AnimatePresence initial={false}>
              {filtered.map((o, i) => {
                const ps = PAYMENT_STATUS[o.paymentStatus] || PAYMENT_STATUS.pending
                const PsIcon = ps.icon
                return (
                  <motion.div key={o.id}
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }} transition={{ duration: 0.15, delay: i * 0.02 }}
                    className="group"
                  >
                    <div className="md:grid md:grid-cols-[1.4fr,1.4fr,1fr,1fr,1fr,1fr,1.2fr] md:gap-3 px-5 py-4 hover:bg-slate-50/60 transition items-center">
                      {/* Invoice */}
                      <div className="min-w-0">
                        <a
                          href={`/api/orders/${o.id}/invoice`}
                          download
                          className="font-mono font-bold text-blue-700 hover:underline text-sm inline-flex items-center gap-1"
                          title="Download PDF"
                        >
                          {invoiceNumberFor(o.orderNumber)}
                          <Download className="h-3 w-3 opacity-60 group-hover:opacity-100" />
                        </a>
                        <div className="mt-0.5">
                          <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', ps.bg, ps.text, ps.border)}>
                            <PsIcon className="h-2.5 w-2.5" />
                            {ps.label}
                          </span>
                        </div>
                      </div>

                      {/* Order */}
                      <div className="mt-2 md:mt-0 min-w-0">
                        <Link href={`/retailer/orders/${o.id}`}
                          className="font-mono text-xs text-slate-700 hover:text-blue-700 hover:underline">
                          {o.orderNumber}
                        </Link>
                        <div className="text-xs text-slate-500 truncate">
                          {o.items?.[0]?.name}{o.items?.length > 1 ? ` + ${o.items.length - 1} more` : ''}
                        </div>
                      </div>

                      {/* Date */}
                      <div className="mt-2 md:mt-0 text-xs text-slate-700">
                        <div className="md:hidden text-[10px] uppercase tracking-wider text-slate-500 font-bold">Date</div>
                        <div>{new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}</div>
                        <div className="text-[10px] text-slate-400">{new Date(o.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>
                      </div>

                      {/* Subtotal */}
                      <div className="mt-2 md:mt-0 md:text-right text-sm">
                        <div className="md:hidden text-[10px] uppercase tracking-wider text-slate-500 font-bold">Subtotal</div>
                        <div className="font-semibold text-slate-700">{currency(o.totals?.subtotal)}</div>
                      </div>

                      {/* GST */}
                      <div className="mt-2 md:mt-0 md:text-right text-sm">
                        <div className="md:hidden text-[10px] uppercase tracking-wider text-slate-500 font-bold">GST 18%</div>
                        <div className="font-semibold text-slate-700">{currency(o.totals?.gst)}</div>
                      </div>

                      {/* Total */}
                      <div className="mt-2 md:mt-0 md:text-right">
                        <div className="md:hidden text-[10px] uppercase tracking-wider text-slate-500 font-bold">Total</div>
                        <div className="font-bold text-slate-900 text-base">{currency(o.totals?.total)}</div>
                      </div>

                      {/* Actions */}
                      <div className="mt-3 md:mt-0 md:text-right flex md:justify-end items-center gap-2">
                        <a
                          href={`/api/orders/${o.id}/invoice`}
                          download
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 h-8 text-xs font-semibold text-slate-700 hover:border-slate-400 hover:bg-white transition"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF
                        </a>
                        <Button asChild size="sm" className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700">
                          <Link href={`/retailer/orders/${o.id}`}>View <ArrowRight className="h-3 w-3 ml-1" /></Link>
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </Card>
      )}

      {/* Footer note */}
      {filtered.length > 0 && (
        <div className="text-[11px] text-slate-500 text-center">
          All invoices are GST compliant · Tax invoices generated instantly on order placement · GSTIN 29AAACP1234R1ZP
        </div>
      )}
    </div>
  )
}

/* ---------------- small components ---------------- */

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
          <div className="mt-3 font-semibold text-slate-900">No invoices match your filter</div>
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
        <h3 className="mt-4 text-lg font-bold text-slate-900">No invoices yet</h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">Every order you place generates a GST tax invoice that you can download here.</p>
        <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700">
          <Link href="/retailer/explore"><Sparkles className="h-4 w-4 mr-2" /> Place your first order</Link>
        </Button>
      </CardContent>
    </Card>
  )
}
