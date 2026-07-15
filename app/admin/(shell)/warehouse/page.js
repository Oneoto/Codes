'use client'

/**
 * Super Admin - Warehouse Inquiries
 * ---------------------------------
 * Review and manage warehousing submissions coming from /warehouse.
 *  * Status filter tabs (New / Contacted / In Review / Onboarded / On Hold / Rejected / All)
 *  * Search over name/email/code/city/gst/phone
 *  * KPI cards + total SKU capacity in pipeline
 *  * Table with quick actions
 *  * Slide-in detail drawer with full profile + history
 *  * Status transitions with an optional note (no auto-email — high-touch outreach is manual)
 */
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Warehouse, Search, RefreshCw, Loader2, X, Mail, Phone, MapPin,
  ExternalLink, CheckCircle2, XCircle, Clock, PauseCircle,
  AlertCircle, Calendar, Boxes, Building2, FileText, MessageSquare,
  PhoneCall, TrendingUp,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const STATUS_TABS = [
  { k: 'all',        l: 'All' },
  { k: 'new',        l: 'New' },
  { k: 'contacted',  l: 'Contacted' },
  { k: 'in_review',  l: 'In Review' },
  { k: 'onboarded',  l: 'Onboarded' },
  { k: 'on_hold',    l: 'On Hold' },
  { k: 'rejected',   l: 'Rejected' },
]

const STATUS_PILL = {
  new:        { l: 'New',        cls: 'bg-blue-50 text-blue-700 border-blue-200',           Icon: Clock },
  contacted:  { l: 'Contacted',  cls: 'bg-amber-50 text-amber-700 border-amber-200',        Icon: PhoneCall },
  in_review:  { l: 'In Review',  cls: 'bg-purple-50 text-purple-700 border-purple-200',     Icon: FileText },
  onboarded:  { l: 'Onboarded',  cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',  Icon: CheckCircle2 },
  rejected:   { l: 'Rejected',   cls: 'bg-rose-50 text-rose-700 border-rose-200',           Icon: XCircle },
  on_hold:    { l: 'On Hold',    cls: 'bg-slate-100 text-slate-700 border-slate-200',       Icon: PauseCircle },
}

const num = (n) => Number(n || 0).toLocaleString('en-IN')
const fmtDate = (iso) => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
  } catch { return iso }
}

export default function AdminWarehouseLeads() {
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({ all: 0, new: 0, contacted: 0, in_review: 0, onboarded: 0, rejected: 0, on_hold: 0 })
  const [totalSku, setTotalSku] = useState(0)
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('new')
  const [q, setQ] = useState('')
  const [openDetail, setOpenDetail] = useState(null)
  const [openDecision, setOpenDecision] = useState(null)
  const [busy, setBusy] = useState('')
  const [flash, setFlash] = useState({ type: '', msg: '' })

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (status !== 'all') p.set('status', status)
      if (q) p.set('q', q)
      const res = await fetch('/api/admin/warehouse-inquiries?' + p.toString(), { credentials: 'include' })
      const d = await res.json()
      if (d.ok) {
        setItems(d.items || [])
        setCounts(d.counts || counts)
        setTotalSku(d.totalSku || 0)
      }
    } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  useEffect(() => {
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
    /* eslint-disable-next-line */
  }, [q])

  useEffect(() => {
    if (!flash.msg) return
    const t = setTimeout(() => setFlash({ type: '', msg: '' }), 3500)
    return () => clearTimeout(t)
  }, [flash])

  async function submitDecision({ id, nextStatus, note }) {
    setBusy(id)
    try {
      const res = await fetch(`/api/admin/warehouse-inquiries/${id}/status`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, note }),
      })
      const d = await res.json()
      if (d.ok) {
        setFlash({ type: 'success', msg: `${d.inquiry?.fullName || 'Inquiry'} marked as ${STATUS_PILL[nextStatus]?.l || nextStatus}.` })
        await load()
        setOpenDetail((prev) => (prev && prev.id === id ? d.inquiry : prev))
      } else {
        setFlash({ type: 'error', msg: d.error || 'Failed to update.' })
      }
    } catch (e) {
      setFlash({ type: 'error', msg: e?.message || 'Network error.' })
    } finally { setBusy(''); setOpenDecision(null) }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Warehouse className="h-6 w-6 text-blue-600" /> Warehouse Leads
          </h1>
          <p className="text-sm text-slate-600 mt-1">Manage inquiries from the /warehouse landing page and move them through the onboarding pipeline.</p>
        </div>
        <Button variant="outline" onClick={load} disabled={loading} className="gap-2">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Refresh
        </Button>
      </div>

      {/* Flash */}
      <AnimatePresence>
        {flash.msg && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className={cn(
              'rounded-xl px-4 py-3 text-sm border inline-flex items-center gap-2',
              flash.type === 'success' ? 'bg-emerald-50 text-emerald-900 border-emerald-200' : 'bg-rose-50 text-rose-900 border-rose-200',
            )}
          >
            {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            {flash.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <button onClick={() => setStatus('all')} className={cn(
          'text-left rounded-2xl border bg-white p-4 transition-all hover:shadow-md',
          status === 'all' ? 'border-blue-300 ring-2 ring-blue-100 shadow-sm' : 'border-slate-200',
        )}>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total leads</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{counts.all || 0}</div>
        </button>
        <button onClick={() => setStatus('new')} className={cn(
          'text-left rounded-2xl border bg-white p-4 transition-all hover:shadow-md',
          status === 'new' ? 'border-blue-300 ring-2 ring-blue-100 shadow-sm' : 'border-slate-200',
        )}>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Awaiting outreach</div>
          <div className="mt-1 text-2xl font-bold text-blue-700">{counts.new || 0}</div>
        </button>
        <button onClick={() => setStatus('onboarded')} className={cn(
          'text-left rounded-2xl border bg-white p-4 transition-all hover:shadow-md',
          status === 'onboarded' ? 'border-emerald-300 ring-2 ring-emerald-100 shadow-sm' : 'border-slate-200',
        )}>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Onboarded</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700">{counts.onboarded || 0}</div>
        </button>
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-80 inline-flex items-center gap-1">
            <TrendingUp className="h-3 w-3" /> Pipeline SKUs
          </div>
          <div className="mt-1 text-2xl font-bold">{num(totalSku)}</div>
        </div>
      </div>

      {/* Search + tabs */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email, code, GSTIN, city, phone..."
            className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-100"
          />
        </div>
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold overflow-x-auto">
          {STATUS_TABS.map((t) => (
            <button
              key={t.k}
              onClick={() => setStatus(t.k)}
              className={cn(
                'px-3 py-1.5 rounded-lg transition whitespace-nowrap',
                status === t.k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {t.l} <span className="ml-1 text-slate-500">({counts[t.k] || 0})</span>
            </button>
          ))}
        </div>
      </div>

      {/* List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500 inline-flex items-center justify-center gap-2 w-full">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading inquiries...
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto h-12 w-12 rounded-full bg-slate-100 grid place-items-center mb-3">
                <Warehouse className="h-5 w-5 text-slate-400" />
              </div>
              <div className="font-semibold text-slate-900">No warehouse inquiries</div>
              <div className="text-sm text-slate-500 mt-0.5">Nothing matches this filter yet.</div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3">Manufacturer</th>
                    <th className="text-left px-4 py-3">SKUs</th>
                    <th className="text-left px-4 py-3">City</th>
                    <th className="text-left px-4 py-3">GSTIN</th>
                    <th className="text-left px-4 py-3">Submitted</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((c) => {
                    const pill = STATUS_PILL[c.status] || { l: c.status, cls: 'bg-slate-50 text-slate-700 border-slate-200', Icon: Clock }
                    return (
                      <tr key={c.id} className="hover:bg-slate-50/60 transition">
                        <td className="px-4 py-3">
                          <button onClick={() => setOpenDetail(c)} className="text-left">
                            <div className="font-semibold text-slate-900">{c.fullName}</div>
                            <div className="text-xs text-slate-500 font-mono">{c.code}</div>
                            <div className="text-xs text-slate-500">{c.email}</div>
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{num(c.skuCount)}</div>
                          <div className="text-xs text-slate-500">SKUs to store</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <div className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {c.city}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700 font-mono text-xs">{c.gst}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{fmtDate(c.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold', pill.cls)}>
                            <pill.Icon className="h-3 w-3" />{pill.l}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button size="sm" variant="outline" onClick={() => setOpenDetail(c)}>View</Button>
                            {c.status !== 'onboarded' && (
                              <Button
                                size="sm"
                                onClick={() => setOpenDecision({ inquiry: c, action: 'onboarded' })}
                                disabled={busy === c.id}
                                className="bg-emerald-600 hover:bg-emerald-700"
                              >
                                Onboard
                              </Button>
                            )}
                            {c.status === 'new' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setOpenDecision({ inquiry: c, action: 'contacted' })}
                                disabled={busy === c.id}
                                className="text-amber-700 border-amber-200 hover:bg-amber-50"
                              >
                                Contact
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detail drawer */}
      <AnimatePresence>
        {openDetail && (
          <DetailDrawer
            inquiry={openDetail}
            busy={busy}
            onClose={() => setOpenDetail(null)}
            onAct={(action) => setOpenDecision({ inquiry: openDetail, action })}
          />
        )}
      </AnimatePresence>

      {/* Decision modal */}
      <AnimatePresence>
        {openDecision && (
          <DecisionModal
            inquiry={openDecision.inquiry}
            action={openDecision.action}
            busy={busy === openDecision.inquiry.id}
            onCancel={() => setOpenDecision(null)}
            onConfirm={(note) => submitDecision({
              id: openDecision.inquiry.id,
              nextStatus: openDecision.action,
              note,
            })}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* -------------------- Detail drawer -------------------- */

function DetailDrawer({ inquiry, onClose, onAct, busy }) {
  const c = inquiry
  const pill = STATUS_PILL[c.status] || { l: c.status, cls: 'bg-slate-100 text-slate-700 border-slate-200', Icon: Clock }
  return (
    <>
      <motion.div
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.aside
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="fixed right-0 top-0 bottom-0 z-50 w-full sm:w-[540px] bg-white shadow-2xl overflow-y-auto"
      >
        <div className="sticky top-0 bg-white/95 backdrop-blur border-b border-slate-100 px-6 py-4 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-500">Warehouse Inquiry</div>
            <div className="mt-0.5 font-mono text-sm font-semibold text-slate-900">{c.code}</div>
          </div>
          <button onClick={onClose} className="h-9 w-9 rounded-lg grid place-items-center hover:bg-slate-100">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Identity */}
          <section>
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 grid place-items-center text-white">
                <Warehouse className="h-6 w-6" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-lg font-bold text-slate-900">{c.fullName}</div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold', pill.cls)}>
                    <pill.Icon className="h-3 w-3" />{pill.l}
                  </span>
                  <span className="text-xs text-slate-500">Submitted {fmtDate(c.createdAt)}</span>
                </div>
                <div className="mt-2 space-y-1 text-sm">
                  <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 text-slate-700 hover:text-blue-700">
                    <Mail className="h-3.5 w-3.5" /> {c.email}
                  </a>
                  <a href={`tel:+91${c.phone}`} className="flex items-center gap-1.5 text-slate-700 hover:text-blue-700">
                    <Phone className="h-3.5 w-3.5" /> +91 {c.phone}
                  </a>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <MapPin className="h-3.5 w-3.5" /> {c.city}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Metrics grid */}
          <section className="grid grid-cols-2 gap-3">
            <MetricCard icon={Boxes}      label="Approx SKUs"    value={num(c.skuCount)} />
            <MetricCard icon={Building2}  label="Business city"  value={c.city} />
          </section>

          {/* GST */}
          <section className="rounded-2xl border border-slate-200 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Compliance</div>
            <div className="text-sm">
              <div className="text-slate-500">GSTIN</div>
              <div className="font-mono font-semibold text-slate-900 tracking-wider">{c.gst}</div>
            </div>
          </section>

          {/* Review note */}
          {c.reviewNote && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 inline-flex items-center gap-1">
                <MessageSquare className="h-3 w-3" /> Latest review note
              </div>
              <p className="text-sm text-slate-800 whitespace-pre-line italic">"{c.reviewNote}"</p>
            </section>
          )}

          {/* History */}
          {c.history && c.history.length > 0 && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">Timeline</div>
              <ol className="space-y-3 text-sm">
                {c.history.slice().reverse().map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                    <div className="flex-1">
                      <div className="font-semibold text-slate-800">{h.event}</div>
                      <div className="text-xs text-slate-500">{fmtDate(h.at)}</div>
                      {h.note && <div className="mt-1 text-xs text-slate-700 italic">"{h.note}"</div>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Actions */}
          <div className="sticky bottom-0 bg-white pt-4 pb-2 border-t border-slate-100 flex flex-wrap items-center gap-2 -mx-6 px-6">
            {c.status !== 'contacted' && c.status === 'new' && (
              <Button
                onClick={() => onAct('contacted')}
                disabled={busy === c.id}
                className="bg-amber-600 hover:bg-amber-700 gap-1.5"
              >
                <PhoneCall className="h-4 w-4" /> Contacted
              </Button>
            )}
            {c.status !== 'in_review' && (
              <Button
                variant="outline"
                onClick={() => onAct('in_review')}
                disabled={busy === c.id}
                className="text-purple-700 border-purple-200 hover:bg-purple-50 gap-1.5"
              >
                <FileText className="h-4 w-4" /> In Review
              </Button>
            )}
            {c.status !== 'onboarded' && (
              <Button
                onClick={() => onAct('onboarded')}
                disabled={busy === c.id}
                className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
              >
                <CheckCircle2 className="h-4 w-4" /> Onboard
              </Button>
            )}
            {c.status !== 'rejected' && (
              <Button
                variant="outline"
                onClick={() => onAct('rejected')}
                disabled={busy === c.id}
                className="text-rose-700 border-rose-200 hover:bg-rose-50 gap-1.5"
              >
                <XCircle className="h-4 w-4" /> Reject
              </Button>
            )}
            {c.status !== 'on_hold' && (
              <Button
                variant="outline"
                onClick={() => onAct('on_hold')}
                disabled={busy === c.id}
                className="text-slate-700 border-slate-200 gap-1.5"
              >
                <PauseCircle className="h-4 w-4" /> Hold
              </Button>
            )}
            <Button variant="ghost" onClick={onClose} className="ml-auto">Close</Button>
          </div>
        </div>
      </motion.aside>
    </>
  )
}

function MetricCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-slate-200 p-3">
      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <div className="mt-1 text-lg font-bold text-slate-900">{value}</div>
    </div>
  )
}

/* -------------------- Decision modal -------------------- */

function DecisionModal({ inquiry, action, onCancel, onConfirm, busy }) {
  const [note, setNote] = useState('')
  const meta = {
    contacted:  { title: 'Mark as Contacted',    color: 'amber',    desc: 'Record that outreach has been made — no email sent to applicant.' },
    in_review:  { title: 'Move to In Review',    color: 'purple',   desc: 'Slot proposal is being prepared. No applicant email sent.' },
    onboarded:  { title: 'Mark as Onboarded',    color: 'emerald',  desc: 'The manufacturer is live on Procur Warehouse. Contract signed.' },
    rejected:   { title: 'Reject inquiry',       color: 'rose',     desc: 'Move to rejected. No auto-email — reach out manually if needed.' },
    on_hold:    { title: 'Put on Hold',          color: 'slate',    desc: 'Freeze the lead for future follow-up.' },
  }[action] || { title: 'Update status', color: 'blue', desc: '' }

  const colorCls = {
    amber:   'bg-amber-600 hover:bg-amber-700',
    purple:  'bg-purple-600 hover:bg-purple-700',
    emerald: 'bg-emerald-600 hover:bg-emerald-700',
    rose:    'bg-rose-600 hover:bg-rose-700',
    slate:   'bg-slate-700 hover:bg-slate-800',
    blue:    'bg-blue-600 hover:bg-blue-700',
  }[meta.color]

  const tagCls = {
    amber:   'bg-amber-50 text-amber-700',
    purple:  'bg-purple-50 text-purple-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    rose:    'bg-rose-50 text-rose-700',
    slate:   'bg-slate-100 text-slate-700',
    blue:    'bg-blue-50 text-blue-700',
  }[meta.color]

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] grid place-items-center bg-slate-900/50 backdrop-blur-sm p-4"
      onClick={onCancel}
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.18 }}
        className="bg-white rounded-2xl w-full max-w-md shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-100">
          <div className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider', tagCls)}>
            {meta.title}
          </div>
          <h3 className="mt-2 text-lg font-bold text-slate-900">{meta.title} — {inquiry.fullName}</h3>
          <p className="mt-1 text-sm text-slate-600">{meta.desc}</p>
        </div>
        <div className="px-6 py-4 space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Optional note (visible in timeline)</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Called on 14 Jun — proposal shared. Awaiting response by Fri."
            rows={4}
            maxLength={500}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus-visible:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-100 resize-none"
          />
          <div className="text-[11px] text-slate-400 text-right">{note.length}/500</div>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button
            onClick={() => onConfirm(note)}
            disabled={busy}
            className={cn('gap-1.5', colorCls)}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Confirm
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}
