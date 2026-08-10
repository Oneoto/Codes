'use client'

/**
 * Super Admin — Retailer Requirements Dashboard
 * ---------------------------------------------
 * Lists every requirement submitted via the public /submit-requirement page.
 * Admin can filter by status, search across name/phone/product, view images,
 * change status (new -> in_review -> quoted / closed / spam), and see the
 * email delivery outcome for the notification that went to d@procur.in +
 * kunal@procur.in.
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Inbox, Search, RefreshCw, Loader2, CheckCircle2, AlertCircle, X, Phone,
  Mail, Building2, User, Calendar, IndianRupee, ChevronRight, ExternalLink,
  ImageIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const STATUS_META = {
  new:        { label: 'New',        cls: 'bg-blue-100 text-blue-800 border-blue-200' },
  in_review:  { label: 'In review',  cls: 'bg-amber-100 text-amber-800 border-amber-200' },
  quoted:     { label: 'Quoted',     cls: 'bg-purple-100 text-purple-800 border-purple-200' },
  closed:     { label: 'Closed',     cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  spam:       { label: 'Spam',       cls: 'bg-slate-200 text-slate-700 border-slate-300' },
}
const ALL_STATUSES = ['new', 'in_review', 'quoted', 'closed', 'spam']

const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

export default function AdminRequirementsPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('all')
  const [flash, setFlash] = useState({ type: '', msg: '' })
  const [detail, setDetail] = useState(null)
  const [busy, setBusy] = useState('')

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (q) p.set('q', q)
      if (status && status !== 'all') p.set('status', status)
      const res = await fetch('/api/admin/requirements?' + p.toString(), { credentials: 'include' })
      const d = await res.json()
      if (d.ok) setRows(d.requirements || [])
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [status])
  useEffect(() => {
    // Debounced search
    const t = setTimeout(() => load(), 300)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  async function changeStatus(id, newStatus) {
    setBusy(id)
    try {
      const res = await fetch(`/api/admin/requirements/${id}/status`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      const d = await res.json()
      if (!d.ok) { setFlash({ type: 'error', msg: d.error || 'Failed to update status.' }); return }
      setRows((prev) => prev.map((r) => (r.id === id ? d.requirement : r)))
      if (detail?.id === id) setDetail(d.requirement)
      setFlash({ type: 'success', msg: `Requirement ${d.requirement.code} → ${STATUS_META[newStatus]?.label || newStatus}.` })
    } finally { setBusy('') }
  }

  const counts = useMemo(() => {
    const out = { all: rows.length }
    for (const st of ALL_STATUSES) out[st] = 0
    for (const r of rows) if (out[r.status] != null) out[r.status]++
    return out
  }, [rows])

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Inbox className="h-6 w-6 text-blue-600" /> Retailer Requirements
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Leads submitted via <Link href="/submit-requirement" className="text-blue-700 underline">/submit-requirement</Link>. Also emailed to d@procur.in &amp; kunal@procur.in.
          </p>
        </div>
        <Button variant="outline" onClick={load} className="rounded-xl h-10">
          <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh
        </Button>
      </div>

      {flash.msg && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
          className={cn('inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
            flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800')}>
          {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
          <span className="flex-1">{flash.msg}</span>
          <button onClick={() => setFlash({ type: '', msg: '' })} className="opacity-50 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
        </motion.div>
      )}

      {/* Filter chips */}
      <div className="flex items-center gap-2 flex-wrap">
        <StatusChip active={status === 'all'} onClick={() => setStatus('all')} label={`All (${counts.all || 0})`} />
        {ALL_STATUSES.map((st) => (
          <StatusChip key={st} active={status === st} onClick={() => setStatus(st)}
            label={`${STATUS_META[st].label} (${counts[st] || 0})`} tone={st} />
        ))}
        <form onSubmit={(e) => e.preventDefault()} className="relative ml-auto w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, product\u2026"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
        </form>
      </div>

      {/* Table */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm min-w-[720px]">
            <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left pl-4 py-3">Code</th>
                <th className="text-left py-3">Retailer</th>
                <th className="text-left py-3">Product</th>
                <th className="text-right py-3">Target</th>
                <th className="text-left py-3">Contact</th>
                <th className="text-center py-3">Status</th>
                <th className="text-right pr-4 py-3">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => setDetail(r)}>
                  <td className="pl-4 py-3 font-mono text-xs font-bold text-slate-900">{r.code}</td>
                  <td className="py-3">
                    <div className="font-semibold text-slate-900 truncate max-w-[180px]">{r.retailerName}</div>
                    <div className="text-[11px] text-slate-500 truncate max-w-[180px]">by {r.uploadedByName}</div>
                  </td>
                  <td className="py-3">
                    <div className="text-slate-800 line-clamp-2 max-w-[240px]">{r.productWanted}</div>
                    {(r.images || []).length > 0 && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                        <ImageIcon className="h-3 w-3" /> {r.images.length} image(s)
                      </div>
                    )}
                  </td>
                  <td className="py-3 text-right font-bold text-slate-900 whitespace-nowrap">{currency(r.targetMrp)}</td>
                  <td className="py-3">
                    <div className="text-[12px] text-slate-800 truncate max-w-[140px]">{r.phone}</div>
                    {r.email && <div className="text-[11px] text-slate-500 truncate max-w-[140px]">{r.email}</div>}
                  </td>
                  <td className="py-3 text-center">
                    <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border',
                      STATUS_META[r.status]?.cls || STATUS_META.new.cls)}>
                      {STATUS_META[r.status]?.label || r.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-right text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(r.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && !loading && (
                <tr><td colSpan={7} className="py-16 text-center text-sm text-slate-500">
                  <Inbox className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                  No requirements {status !== 'all' ? `with status "${STATUS_META[status]?.label || status}"` : 'yet'}.
                </td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Detail drawer */}
      <AnimatePresence>
        {detail && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm" onClick={() => setDetail(null)}>
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-0 bottom-0 w-full max-w-2xl bg-white shadow-2xl overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Requirement</div>
                  <div className="font-mono font-bold text-slate-900">{detail.code}</div>
                </div>
                <button onClick={() => setDetail(null)} className="h-9 w-9 rounded-lg hover:bg-slate-100 grid place-items-center text-slate-500">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="p-6 space-y-6">
                {/* Status pill + change */}
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-2">Current status</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {ALL_STATUSES.map((st) => (
                      <button key={st} onClick={() => changeStatus(detail.id, st)} disabled={busy === detail.id || detail.status === st}
                        className={cn('inline-block rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider border transition',
                          detail.status === st
                            ? STATUS_META[st].cls + ' ring-2 ring-offset-1 ring-blue-400'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50')}>
                        {busy === detail.id && detail.status !== st ? <Loader2 className="h-3 w-3 inline animate-spin mr-1" /> : null}
                        {STATUS_META[st].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Info grid */}
                <div className="grid sm:grid-cols-2 gap-3">
                  <InfoRow icon={Building2} label="Retailer" value={detail.retailerName} />
                  <InfoRow icon={User}      label="Uploaded by" value={detail.uploadedByName} />
                  <InfoRow icon={Phone}     label="Phone" value={<a className="text-blue-700 hover:underline" href={`tel:${detail.phone}`}>{detail.phone}</a>} />
                  <InfoRow icon={Mail}      label="Email" value={detail.email ? <a className="text-blue-700 hover:underline" href={`mailto:${detail.email}`}>{detail.email}</a> : '—'} />
                  <InfoRow icon={ChevronRight} label="GSTIN"   value={detail.gstin || '—'} mono />
                  <InfoRow icon={Calendar}  label="Submitted" value={new Date(detail.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} />
                </div>

                {/* Product */}
                <div>
                  <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-2 inline-flex items-center gap-1">
                    Product wanted
                  </div>
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-800 whitespace-pre-wrap">{detail.productWanted}</div>
                  <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1 text-xs font-bold">
                    <IndianRupee className="h-3 w-3" /> Target: {currency(detail.targetMrp)}
                  </div>
                </div>

                {/* Images */}
                {(detail.images || []).length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-2">Images</div>
                    <div className="grid grid-cols-3 gap-2">
                      {detail.images.map((u, i) => (
                        <a key={i} href={u} target="_blank" rel="noopener noreferrer"
                          className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={u} alt="" className="h-full w-full object-cover group-hover:scale-105 transition" />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition grid place-items-center opacity-0 group-hover:opacity-100">
                            <ExternalLink className="h-5 w-5 text-white" />
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Email delivery */}
                <div className={cn('rounded-2xl border p-4', detail.emailSent ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200')}>
                  <div className="text-xs font-bold text-slate-900 inline-flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5" /> Notification email
                  </div>
                  <div className="mt-1 text-[11px] text-slate-700">
                    {detail.emailSent
                      ? <>Delivered to d@procur.in &amp; kunal@procur.in{detail.emailId ? <> (id: <code className="font-mono">{detail.emailId.slice(0, 12)}\u2026</code>)</> : null}.</>
                      : <>Not sent{detail.emailError ? ` — ${detail.emailError}` : '.'}</>}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function StatusChip({ label, active, onClick, tone }) {
  const activeCls = tone ? STATUS_META[tone]?.cls : 'bg-slate-900 text-white border-slate-900'
  return (
    <button onClick={onClick}
      className={cn(
        'inline-flex items-center rounded-full border px-3 h-8 text-xs font-semibold transition',
        active ? activeCls : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400',
      )}>
      {label}
    </button>
  )
}

function InfoRow({ icon: Icon, label, value, mono }) {
  return (
    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
      <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold inline-flex items-center gap-1">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className={cn('mt-1 text-sm font-semibold text-slate-900 break-words', mono && 'font-mono')}>
        {value}
      </div>
    </div>
  )
}
