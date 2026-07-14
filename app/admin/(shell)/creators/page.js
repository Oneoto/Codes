'use client'

/**
 * Super Admin — Creator Connect Management
 * ----------------------------------------
 * Review and moderate creator submissions coming from /creator-connect.
 *  • Status filter tabs (Pending / Approved / Rejected / On hold / All)
 *  • Search over name/email/code/city/phone
 *  • Table with quick actions
 *  • Slide-in detail drawer with full profile, portfolio, media kit, history
 *  • Approve / Reject / Hold flows with optional review note (emails creator)
 */
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Sparkles, Search, RefreshCw, Loader2, X, Mail, Phone, MapPin, Instagram,
  Youtube, Facebook, Linkedin, Link as LinkIcon, ExternalLink, CheckCircle2,
  XCircle, Clock, PauseCircle, Users, FileText, TrendingUp, Award,
  AlertCircle, Calendar, Filter,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const STATUS_TABS = [
  { k: 'all',            l: 'All',      color: 'slate'  },
  { k: 'pending_review', l: 'Pending',  color: 'amber'  },
  { k: 'approved',       l: 'Approved', color: 'emerald' },
  { k: 'on_hold',        l: 'On Hold',  color: 'blue'   },
  { k: 'rejected',       l: 'Rejected', color: 'rose'   },
]

const PLATFORM_ICON = {
  instagram: Instagram,
  youtube:   Youtube,
  facebook:  Facebook,
  linkedin:  Linkedin,
  other:     LinkIcon,
}

const STATUS_PILL = {
  pending_review: { l: 'Pending',  cls: 'bg-amber-50 text-amber-700 border-amber-200',    Icon: Clock },
  approved:       { l: 'Approved', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  rejected:       { l: 'Rejected', cls: 'bg-rose-50 text-rose-700 border-rose-200',       Icon: XCircle },
  on_hold:        { l: 'On Hold',  cls: 'bg-blue-50 text-blue-700 border-blue-200',       Icon: PauseCircle },
}

const num = (n) => Number(n || 0).toLocaleString('en-IN')
const fmtDate = (iso) => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
  } catch { return iso }
}

export default function AdminCreators() {
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({ all: 0, pending_review: 0, approved: 0, rejected: 0, on_hold: 0 })
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('pending_review')
  const [q, setQ] = useState('')
  const [openDetail, setOpenDetail] = useState(null)  // creator or null
  const [openDecision, setOpenDecision] = useState(null) // { creator, action } or null
  const [busy, setBusy] = useState('')
  const [flash, setFlash] = useState({ type: '', msg: '' })

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (status !== 'all') p.set('status', status)
      if (q) p.set('q', q)
      const res = await fetch('/api/admin/creators?' + p.toString(), { credentials: 'include' })
      const d = await res.json()
      if (d.ok) { setItems(d.items || []); setCounts(d.counts || counts) }
    } finally { setLoading(false) }
  }
  useEffect(() => { load() /* eslint-disable-next-line */ }, [status])
  // Debounced search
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
      const res = await fetch(`/api/admin/creators/${id}/status`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, note }),
      })
      const d = await res.json()
      if (d.ok) {
        setFlash({
          type: 'success',
          msg: `${d.creator?.fullName || 'Creator'} marked as ${STATUS_PILL[nextStatus]?.l || nextStatus}.`
            + (d.email?.ok === false ? ' (Email failed to send.)' : ''),
        })
        // Refresh list & counts.
        await load()
        // If drawer is open, sync it.
        setOpenDetail((prev) => (prev && prev.id === id ? d.creator : prev))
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
            <Sparkles className="h-6 w-6 text-indigo-600" /> Creator Connect
          </h1>
          <p className="text-sm text-slate-600 mt-1">Review, approve, or reject applications from the Creator Connect landing page.</p>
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
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {STATUS_TABS.map((t) => (
          <button
            key={t.k}
            onClick={() => setStatus(t.k)}
            className={cn(
              'text-left rounded-2xl border bg-white p-4 transition-all hover:shadow-md',
              status === t.k ? 'border-indigo-300 ring-2 ring-indigo-100 shadow-sm' : 'border-slate-200',
            )}
          >
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{t.l}</div>
            <div className="mt-1 text-2xl font-bold text-slate-900">{counts[t.k] || 0}</div>
          </button>
        ))}
      </div>

      {/* Search + filter */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email, code, city, phone..."
            className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus-visible:border-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-100"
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
              <Loader2 className="h-4 w-4 animate-spin" /> Loading creators...
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto h-12 w-12 rounded-full bg-slate-100 grid place-items-center mb-3">
                <Users className="h-5 w-5 text-slate-400" />
              </div>
              <div className="font-semibold text-slate-900">No creator applications</div>
              <div className="text-sm text-slate-500 mt-0.5">Nothing matches this filter yet.</div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3">Creator</th>
                    <th className="text-left px-4 py-3">Platform</th>
                    <th className="text-left px-4 py-3">Followers</th>
                    <th className="text-left px-4 py-3">Location</th>
                    <th className="text-left px-4 py-3">Submitted</th>
                    <th className="text-left px-4 py-3">Status</th>
                    <th className="text-right px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((c) => {
                    const Icon = PLATFORM_ICON[c.primaryPlatform] || LinkIcon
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
                          <div className="inline-flex items-center gap-1.5 text-slate-700">
                            <Icon className="h-4 w-4" />
                            <span className="capitalize">{c.primaryPlatform}</span>
                          </div>
                          <div className="text-xs text-slate-500 capitalize mt-0.5">{String(c.contentCategory || '').replace(/_/g, ' ')}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{num(c.followers)}</div>
                          <div className="text-xs text-slate-500">{c.engagementRate}% ER</div>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          <div>{c.city}</div>
                          <div className="text-xs text-slate-500">{c.state}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{fmtDate(c.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold', pill.cls)}>
                            <pill.Icon className="h-3 w-3" />{pill.l}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button size="sm" variant="outline" onClick={() => setOpenDetail(c)}>View</Button>
                            {c.status !== 'approved' && (
                              <Button
                                size="sm"
                                onClick={() => setOpenDecision({ creator: c, action: 'approved' })}
                                disabled={busy === c.id}
                                className="bg-emerald-600 hover:bg-emerald-700"
                              >
                                Approve
                              </Button>
                            )}
                            {c.status !== 'rejected' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setOpenDecision({ creator: c, action: 'rejected' })}
                                disabled={busy === c.id}
                                className="text-rose-700 border-rose-200 hover:bg-rose-50"
                              >
                                Reject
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
            creator={openDetail}
            busy={busy}
            onClose={() => setOpenDetail(null)}
            onAct={(action) => setOpenDecision({ creator: openDetail, action })}
          />
        )}
      </AnimatePresence>

      {/* Decision modal */}
      <AnimatePresence>
        {openDecision && (
          <DecisionModal
            creator={openDecision.creator}
            action={openDecision.action}
            busy={busy === openDecision.creator.id}
            onCancel={() => setOpenDecision(null)}
            onConfirm={(note, holdInstead) => submitDecision({
              id: openDecision.creator.id,
              nextStatus: holdInstead ? 'on_hold' : openDecision.action,
              note,
            })}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* -------------------- Detail drawer -------------------- */

function DetailDrawer({ creator, onClose, onAct, busy }) {
  const c = creator
  const pill = STATUS_PILL[c.status] || { l: c.status, cls: 'bg-slate-100 text-slate-700 border-slate-200', Icon: Clock }
  const Icon = PLATFORM_ICON[c.primaryPlatform] || LinkIcon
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
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-500">Creator Application</div>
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
              <div className="h-14 w-14 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 grid place-items-center text-white font-bold text-lg">
                {(c.fullName || 'C').charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-lg font-bold text-slate-900">{c.fullName}</div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold', pill.cls)}>
                    <pill.Icon className="h-3 w-3" />{pill.l}
                  </span>
                  <span className="text-xs text-slate-500">Applied {fmtDate(c.createdAt)}</span>
                </div>
                <div className="mt-2 space-y-1 text-sm">
                  <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 text-slate-700 hover:text-indigo-700">
                    <Mail className="h-3.5 w-3.5" /> {c.email}
                  </a>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <Phone className="h-3.5 w-3.5" /> +91 {c.phone}
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-700">
                    <MapPin className="h-3.5 w-3.5" /> {c.city}, {c.state}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Metrics grid */}
          <section className="grid grid-cols-2 gap-3">
            <MetricCard icon={Users} label="Followers" value={num(c.followers)} />
            <MetricCard icon={TrendingUp} label="Monthly Reach" value={num(c.monthlyReach)} />
            <MetricCard icon={Award} label="Engagement" value={`${c.engagementRate || 0}%`} />
            <MetricCard icon={Calendar} label="Experience" value={`${c.yearsExperience || 0} yrs`} />
          </section>

          {/* Content */}
          <section className="rounded-2xl border border-slate-200 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Content</div>
            <div className="grid grid-cols-2 gap-y-2 text-sm">
              <div className="text-slate-500">Primary platform</div>
              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900 capitalize">
                <Icon className="h-4 w-4" /> {c.primaryPlatform}
              </div>
              <div className="text-slate-500">Category</div>
              <div className="font-semibold text-slate-900 capitalize">{String(c.contentCategory || '').replace(/_/g, ' ')}</div>
              <div className="text-slate-500">Language</div>
              <div className="font-semibold text-slate-900">{c.contentLanguage}</div>
            </div>
            <a href={c.profileUrl} target="_blank" rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-900 break-all">
              <ExternalLink className="h-3.5 w-3.5" /> {c.profileUrl}
            </a>
          </section>

          {/* Portfolio */}
          {(c.portfolioWebsite || c.mediaKitUrl || (c.portfolioUrls && c.portfolioUrls.length)) && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Portfolio</div>
              <div className="space-y-1.5 text-sm">
                {c.portfolioWebsite && (
                  <a href={c.portfolioWebsite} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-indigo-700 hover:text-indigo-900 break-all">
                    <LinkIcon className="h-3.5 w-3.5" /> {c.portfolioWebsite}
                  </a>
                )}
                {c.mediaKitUrl && (
                  <a href={c.mediaKitUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-indigo-700 hover:text-indigo-900">
                    <FileText className="h-3.5 w-3.5" /> Media kit (PDF)
                  </a>
                )}
                {(c.portfolioUrls || []).map((u, i) => (
                  <a key={i} href={u} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-indigo-700 hover:text-indigo-900 break-all">
                    <ExternalLink className="h-3.5 w-3.5" /> Sample #{i + 1}
                  </a>
                ))}
              </div>
            </section>
          )}

          {c.previousBrands && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Previous Brands</div>
              <p className="text-sm text-slate-800 whitespace-pre-line">{c.previousBrands}</p>
            </section>
          )}
          {c.aboutYou && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Pitch</div>
              <p className="text-sm text-slate-800 whitespace-pre-line">{c.aboutYou}</p>
            </section>
          )}

          {/* History */}
          {c.history && c.history.length > 0 && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">Timeline</div>
              <ol className="space-y-3 text-sm">
                {c.history.slice().reverse().map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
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
            {c.status !== 'approved' && (
              <Button
                onClick={() => onAct('approved')}
                disabled={busy === c.id}
                className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"
              >
                <CheckCircle2 className="h-4 w-4" /> Approve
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
                className="text-blue-700 border-blue-200 hover:bg-blue-50 gap-1.5"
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

function DecisionModal({ creator, action, onCancel, onConfirm, busy }) {
  const [note, setNote] = useState('')
  const isApprove = action === 'approved'
  const isHold    = action === 'on_hold'
  const isReject  = action === 'rejected'
  const label = isApprove ? 'Approve' : isReject ? 'Reject' : 'Put on Hold'
  const color = isApprove ? 'emerald' : isReject ? 'rose' : 'blue'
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
          <div className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider',
            color === 'emerald' && 'bg-emerald-50 text-emerald-700',
            color === 'rose'    && 'bg-rose-50 text-rose-700',
            color === 'blue'    && 'bg-blue-50 text-blue-700',
          )}>
            {label}
          </div>
          <h3 className="mt-2 text-lg font-bold text-slate-900">{label} {creator.fullName}?</h3>
          <p className="mt-1 text-sm text-slate-600">
            {isApprove && 'The creator will be emailed a verification confirmation and Creator ID.'}
            {isReject  && 'The creator will receive a courteous rejection email with an option to re-apply.'}
            {isHold    && 'The creator will remain visible for review but won\u2019t receive any email now.'}
          </p>
        </div>
        <div className="px-6 py-4 space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
            {isApprove ? 'Optional note' : 'Reason / note'}
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={isApprove ? 'Add a personal welcome note (optional).' : 'Share a short reason (visible to creator if provided).'}
            rows={4}
            maxLength={500}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus-visible:border-indigo-400 focus-visible:ring-2 focus-visible:ring-indigo-100 resize-none"
          />
          <div className="text-[11px] text-slate-400 text-right">{note.length}/500</div>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button
            onClick={() => onConfirm(note, false)}
            disabled={busy}
            className={cn(
              'gap-1.5',
              isApprove && 'bg-emerald-600 hover:bg-emerald-700',
              isReject  && 'bg-rose-600 hover:bg-rose-700',
              isHold    && 'bg-blue-600 hover:bg-blue-700',
            )}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : (isApprove ? <CheckCircle2 className="h-4 w-4" /> : isReject ? <XCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />)}
            Confirm {label}
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}
