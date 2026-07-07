'use client'

/**
 * Retailer RFQ Inbox — /retailer/rfqs
 *
 * Lists every RFQ the currently signed-in retailer has submitted, with quick
 * status filters, KPI counters and a manufacturer response placeholder. All
 * data is loaded from /api/rfqs and hydrated with the shared session middleware.
 */
import { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  FileText, Search, RefreshCw, Clock, CheckCircle2, XCircle, MessageSquare,
  Factory, Package, ArrowRight, Sparkles, Filter, ChevronRight, Inbox,
  IndianRupee, CalendarDays, MapPin
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

/* ---------------- helpers ---------------- */
const STATUS_STYLES = {
  submitted: { label: 'Awaiting Quote', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100', dot: 'bg-amber-500', icon: Clock },
  quoted:    { label: 'Quote Received', bg: 'bg-blue-50',  text: 'text-blue-700',  border: 'border-blue-100',  dot: 'bg-blue-500',  icon: FileText },
  accepted:  { label: 'Accepted',       bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100', dot: 'bg-emerald-500', icon: CheckCircle2 },
  declined:  { label: 'Declined',       bg: 'bg-red-50',   text: 'text-red-700',   border: 'border-red-100',   dot: 'bg-red-500',   icon: XCircle },
  closed:    { label: 'Closed',         bg: 'bg-slate-100',text: 'text-slate-700', border: 'border-slate-200', dot: 'bg-slate-400', icon: XCircle },
}

function timeAgo(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  const s = Math.floor(diff / 1000)
  if (s < 60) return `${s}s ago`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

function currency(n) { return `₹${Number(n || 0).toLocaleString('en-IN')}` }

/* ---------------- Page ---------------- */
export default function RfqInboxPage() {
  const [rfqs, setRfqs] = useState([])
  const [counts, setCounts] = useState({ total: 0, pending: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [q, setQ] = useState('')

  async function load() {
    setError('')
    try {
      const res = await fetch('/api/rfqs', { credentials: 'include' })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to load RFQs')
      setRfqs(data.rfqs || [])
      setCounts(data.counts || { total: 0, pending: 0 })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase()
    return rfqs.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (!query) return true
      return (
        r.rfqNumber?.toLowerCase().includes(query) ||
        r.product?.name?.toLowerCase().includes(query) ||
        r.manufacturer?.name?.toLowerCase().includes(query)
      )
    })
  }, [rfqs, statusFilter, q])

  const kpis = useMemo(() => ({
    total: rfqs.length,
    pending: rfqs.filter((r) => r.status === 'submitted').length,
    quoted: rfqs.filter((r) => r.status === 'quoted').length,
    accepted: rfqs.filter((r) => r.status === 'accepted').length,
  }), [rfqs])

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Link href="/retailer/dashboard" className="hover:text-slate-900">Dashboard</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-slate-900 font-medium">RFQs</span>
          </div>
          <h1 className="mt-1 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <FileText className="h-6 w-6 text-blue-600" /> Request for Quotes
          </h1>
          <p className="mt-1 text-sm text-slate-500">Track quotes from manufacturers and negotiate wholesale deals.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => { setLoading(true); load() }} className="rounded-xl h-10">
            <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button asChild className="rounded-xl h-10 bg-blue-600 hover:bg-blue-700">
            <Link href="/retailer/explore"><Sparkles className="h-4 w-4 mr-1.5" /> New RFQ from Explore</Link>
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="Total RFQs"     value={kpis.total}    icon={FileText}      color="from-blue-500 to-indigo-600" />
        <Kpi label="Awaiting Quote" value={kpis.pending}  icon={Clock}         color="from-amber-500 to-orange-500" />
        <Kpi label="Quotes Received" value={kpis.quoted}  icon={MessageSquare} color="from-violet-500 to-purple-600" />
        <Kpi label="Accepted"       value={kpis.accepted} icon={CheckCircle2}  color="from-emerald-500 to-teal-600" />
      </div>

      {/* Filter bar */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { k: 'all',       l: 'All',            n: rfqs.length },
            { k: 'submitted', l: 'Awaiting Quote', n: kpis.pending },
            { k: 'quoted',    l: 'Quote Received', n: kpis.quoted },
            { k: 'accepted',  l: 'Accepted',       n: kpis.accepted },
            { k: 'declined',  l: 'Declined',       n: rfqs.filter((r) => r.status === 'declined').length },
          ].map((f) => (
            <button key={f.k} onClick={() => setStatusFilter(f.k)}
              className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                statusFilter === f.k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
              {f.l} <span className="ml-1 opacity-70">({f.n})</span>
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search RFQ #, product or supplier…"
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
            <Button onClick={load} variant="outline" className="mt-4 rounded-xl">Try again</Button>
          </CardContent>
        </Card>
      ) : filtered.length === 0 ? (
        <EmptyState hasAny={rfqs.length > 0} clearFilters={() => { setStatusFilter('all'); setQ('') }} />
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {filtered.map((rfq, idx) => (
              <motion.div key={rfq.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18, delay: idx * 0.02 }}>
                <RfqCard rfq={rfq} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}

/* ---------------- RFQ Card ---------------- */
function RfqCard({ rfq }) {
  const s = STATUS_STYLES[rfq.status] || STATUS_STYLES.submitted
  const StatusIcon = s.icon
  const requiredBy = rfq.requiredBy ? new Date(rfq.requiredBy).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'
  const productValue = (rfq.targetPrice || 0) * (rfq.quantity || 0)

  return (
    <Card className="rounded-2xl border-slate-200 hover:border-slate-300 hover:shadow-md transition group overflow-hidden">
      <CardContent className="p-5">
        <div className="flex flex-col md:flex-row gap-5">
          {/* Product image */}
          {rfq.product?.image && (
            <Link href={`/retailer/products/${rfq.product.slug || rfq.product.id}`} className="relative h-24 w-24 md:h-28 md:w-28 rounded-xl overflow-hidden bg-slate-100 shrink-0 group/img">
              <Image src={rfq.product.image} alt={rfq.product.name} fill sizes="112px" className="object-cover transition-transform group-hover/img:scale-105" />
            </Link>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-[11px] font-bold text-slate-500 tracking-wider">{rfq.rfqNumber}</span>
                  <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', s.bg, s.text, s.border)}>
                    <span className={cn('h-1.5 w-1.5 rounded-full animate-pulse', s.dot)} />
                    {s.label}
                  </span>
                  <span className="text-[11px] text-slate-400">{timeAgo(rfq.createdAt)}</span>
                </div>
                <Link href={`/retailer/products/${rfq.product?.slug || rfq.product?.id}`} className="mt-1 block font-semibold text-slate-900 hover:text-blue-700 truncate">
                  {rfq.product?.name || 'Product'}
                </Link>
                <div className="mt-1 flex items-center gap-2 flex-wrap text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><Factory className="h-3 w-3" /> {rfq.manufacturer?.name || '—'}</span>
                  {rfq.manufacturer?.location && (<><span>·</span><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" /> {rfq.manufacturer.location}</span></>)}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Value</div>
                <div className="text-lg font-bold text-slate-900">{productValue > 0 ? currency(productValue) : '—'}</div>
              </div>
            </div>

            {/* Details grid */}
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2">
              <Detail icon={Package}      label="Quantity"     value={`${rfq.quantity?.toLocaleString('en-IN') || 0} pairs`} />
              <Detail icon={IndianRupee}  label="Target price" value={rfq.targetPrice ? `₹${rfq.targetPrice}/pair` : 'Best market'} />
              <Detail icon={CalendarDays} label="Required by"  value={requiredBy} />
              <Detail icon={StatusIcon}   label="Variant"      value={rfq.variant ? `${rfq.variant.color || ''} ${rfq.variant.size ? '· ' + rfq.variant.size : ''}`.trim() || '—' : '—'} />
            </div>

            {rfq.notes && (
              <div className="mt-3 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-600">
                <span className="font-semibold text-slate-900">Notes: </span>{rfq.notes}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button asChild size="sm" variant="outline" className="rounded-lg h-9">
                <Link href={`/retailer/products/${rfq.product?.slug || rfq.product?.id}`}>View Product <ArrowRight className="h-3 w-3 ml-1" /></Link>
              </Button>
              <Button size="sm" variant="outline" className="rounded-lg h-9" title="Message supplier (soon)">
                <MessageSquare className="h-3 w-3 mr-1" /> Message
              </Button>
              {rfq.status === 'submitted' && (
                <span className="text-[11px] text-slate-500 ml-auto">Manufacturer typically responds within 24h</span>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function Detail({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl bg-slate-50/60 border border-slate-100 p-2.5">
      <div className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold inline-flex items-center gap-1"><Icon className="h-2.5 w-2.5" /> {label}</div>
      <div className="mt-0.5 text-xs font-bold text-slate-900 truncate">{value}</div>
    </div>
  )
}

/* ---------------- KPIs & Empty ---------------- */
function Kpi({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3 hover:shadow-md transition">
      <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center shrink-0 text-white shadow-sm', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
        <div className="text-xl font-bold text-slate-900">{value}</div>
      </div>
    </div>
  )
}

function EmptyState({ hasAny, clearFilters }) {
  if (hasAny) {
    return (
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-10 text-center">
          <Filter className="mx-auto h-8 w-8 text-slate-300" />
          <div className="mt-3 font-semibold text-slate-900">No RFQs match your filter</div>
          <p className="mt-1 text-sm text-slate-500">Try clearing the filter or searching for a different keyword.</p>
          <Button onClick={clearFilters} variant="outline" className="mt-5 rounded-xl">Clear filters</Button>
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
        <h3 className="mt-4 text-lg font-bold text-slate-900">No RFQs yet</h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">Send a Request for Quote to verified manufacturers and get personalised wholesale pricing within 24 hours.</p>
        <Button asChild className="mt-5 rounded-xl bg-blue-600 hover:bg-blue-700">
          <Link href="/retailer/explore">Explore Products <ArrowRight className="h-4 w-4 ml-2" /></Link>
        </Button>
      </CardContent>
    </Card>
  )
}
