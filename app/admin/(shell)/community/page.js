'use client'
/**
 * Super Admin — Community Members
 * ------------------------------
 * List + search + filter (member type, primary interest, city, state, date range)
 * + status transitions for submissions coming from /community.
 *
 * Follows the same UX and code pattern as the Warehouse Leads dashboard.
 */
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users2, Search, RefreshCw, Loader2, X, Mail, Phone, MapPin, Globe,
  CheckCircle2, XCircle, Clock, PauseCircle, AlertCircle, MessageSquare,
  PhoneCall, Send, Archive, Ban, FileText, Building2, Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const STATUS_TABS = [
  { k: 'all',       l: 'All' },
  { k: 'new',       l: 'New' },
  { k: 'contacted', l: 'Contacted' },
  { k: 'engaged',   l: 'Engaged' },
  { k: 'invited',   l: 'Invited' },
  { k: 'archived',  l: 'Archived' },
  { k: 'spam',      l: 'Spam' },
]

const STATUS_PILL = {
  new:       { l: 'New',       cls: 'bg-blue-50 text-blue-700 border-blue-200',        Icon: Clock },
  contacted: { l: 'Contacted', cls: 'bg-amber-50 text-amber-700 border-amber-200',     Icon: PhoneCall },
  engaged:   { l: 'Engaged',   cls: 'bg-emerald-50 text-emerald-700 border-emerald-200', Icon: CheckCircle2 },
  invited:   { l: 'Invited',   cls: 'bg-purple-50 text-purple-700 border-purple-200',  Icon: Send },
  archived:  { l: 'Archived',  cls: 'bg-slate-100 text-slate-700 border-slate-200',    Icon: Archive },
  spam:      { l: 'Spam',      cls: 'bg-rose-50 text-rose-700 border-rose-200',        Icon: Ban },
}

const fmtDate = (iso) => {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) }
  catch { return iso }
}

const emptyCounts = { all: 0, new: 0, contacted: 0, engaged: 0, invited: 0, archived: 0, spam: 0 }

export default function AdminCommunityMembers() {
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState(emptyCounts)
  const [facets, setFacets] = useState({ memberTypes: [], primaryInterests: [], cities: [], states: [] })
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('new')
  const [q, setQ] = useState('')
  const [memberType, setMemberType] = useState('')
  const [primaryInterest, setPrimaryInterest] = useState('')
  const [city, setCity] = useState('')
  const [state, setState] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [openDetail, setOpenDetail] = useState(null)
  const [openDecision, setOpenDecision] = useState(null)
  const [busy, setBusy] = useState('')
  const [flash, setFlash] = useState({ type: '', msg: '' })

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (status !== 'all')  p.set('status', status)
      if (q)                 p.set('q', q)
      if (memberType)        p.set('memberType', memberType)
      if (primaryInterest)   p.set('primaryInterest', primaryInterest)
      if (city)              p.set('city', city)
      if (state)             p.set('state', state)
      if (from)              p.set('from', new Date(from).toISOString())
      if (to)                p.set('to',   new Date(to + 'T23:59:59').toISOString())
      const res = await fetch('/api/admin/community-members?' + p.toString(), { credentials: 'include' })
      const d = await res.json()
      if (d.ok) {
        setItems(d.items || [])
        setCounts({ ...emptyCounts, ...(d.counts || {}) })
        setFacets(d.facets || { memberTypes: [], primaryInterests: [], cities: [], states: [] })
      }
    } finally { setLoading(false) }
  }

  useEffect(() => { load() /* eslint-disable-next-line */ }, [status, memberType, primaryInterest, city, state, from, to])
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

  const filtersActive = useMemo(
    () => Boolean(memberType || primaryInterest || city || state || from || to),
    [memberType, primaryInterest, city, state, from, to],
  )

  function resetFilters() {
    setMemberType(''); setPrimaryInterest(''); setCity(''); setState(''); setFrom(''); setTo('')
  }

  function exportCsv() {
    if (!items.length) return
    const cols = ['id','fullName','email','phone','organisation','city','state','website','memberType','primaryInterest','experienceStage','status','createdAt','consentAt','message']
    const rows = [cols.join(',')]
    for (const r of items) {
      rows.push(cols.map((c) => csvCell(r[c])).join(','))
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `procur-community-${new Date().toISOString().slice(0,10)}.csv`
    document.body.appendChild(a); a.click(); a.remove()
    URL.revokeObjectURL(url)
  }

  async function submitDecision({ id, nextStatus, note }) {
    setBusy(id)
    try {
      const res = await fetch(`/api/admin/community-members/${id}/status`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, note }),
      })
      const d = await res.json()
      if (d.ok) {
        setFlash({ type: 'success', msg: `${d.member?.fullName || 'Member'} marked as ${STATUS_PILL[nextStatus]?.l || nextStatus}.` })
        await load()
        setOpenDetail((prev) => (prev && prev.id === id ? d.member : prev))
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
            <Users2 className="h-6 w-6 text-cyan-600" /> Community Members
          </h1>
          <p className="text-sm text-slate-600 mt-1">Registrations coming from the /community landing page. Manual outreach only — no auto-emails on status changes.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={exportCsv} disabled={!items.length || loading} className="gap-2">
            <FileText className="h-4 w-4" /> Export CSV
          </Button>
          <Button variant="outline" onClick={load} disabled={loading} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Refresh
          </Button>
        </div>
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
        <Kpi active={status==='all'}       label="Total members" value={counts.all}       tint="slate"   onClick={() => setStatus('all')} />
        <Kpi active={status==='new'}       label="Awaiting outreach" value={counts.new}   tint="blue"    onClick={() => setStatus('new')} />
        <Kpi active={status==='engaged'}   label="Engaged"       value={counts.engaged}   tint="emerald" onClick={() => setStatus('engaged')} />
        <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-cyan-600 to-indigo-700 text-white p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-80 inline-flex items-center gap-1">
            <Sparkles className="h-3 w-3" /> Interest signals
          </div>
          <div className="mt-1 text-2xl font-bold">{facets.primaryInterests.slice(0,1)[0]?.value || '—'}</div>
          <div className="text-[11px] opacity-80">{facets.primaryInterests.slice(0,1)[0]?.count || 0} members</div>
        </div>
      </div>

      {/* Search + tabs */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, email, phone, organisation, city, state, website..."
            className="w-full h-11 rounded-xl border border-slate-200 bg-white pl-10 pr-3 text-sm outline-none focus-visible:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-100"
          />
        </div>
        <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold overflow-x-auto">
          {STATUS_TABS.map((t) => (
            <button key={t.k} onClick={() => setStatus(t.k)} className={cn(
              'px-3 py-1.5 rounded-lg transition whitespace-nowrap',
              status === t.k ? 'bg-white shadow-sm text-slate-900' : 'text-slate-600 hover:text-slate-900',
            )}>
              {t.l} <span className="ml-1 text-slate-500">({counts[t.k] || 0})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Filter row */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
        <FilterSelect label="Member Type"       value={memberType}      onChange={setMemberType}      options={facets.memberTypes} />
        <FilterSelect label="Primary Interest"  value={primaryInterest} onChange={setPrimaryInterest} options={facets.primaryInterests} />
        <FilterSelect label="City"              value={city}            onChange={setCity}            options={facets.cities} />
        <FilterSelect label="State"             value={state}           onChange={setState}           options={facets.states} />
        <DateField    label="From"              value={from}            onChange={setFrom} />
        <DateField    label="To"                value={to}              onChange={setTo} />
      </div>
      {filtersActive && (
        <div className="-mt-3">
          <button onClick={resetFilters} className="text-xs font-semibold text-cyan-700 hover:text-cyan-900 inline-flex items-center gap-1">
            <X className="h-3 w-3" /> Reset filters
          </button>
        </div>
      )}

      {/* List */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500 inline-flex items-center justify-center gap-2 w-full">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading members...
            </div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <div className="mx-auto h-12 w-12 rounded-full bg-slate-100 grid place-items-center mb-3">
                <Users2 className="h-5 w-5 text-slate-400" />
              </div>
              <div className="font-semibold text-slate-900">No community members</div>
              <div className="text-sm text-slate-500 mt-0.5">Nothing matches this filter yet.</div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider">
                  <tr>
                    <th className="text-left px-4 py-3">Member</th>
                    <th className="text-left px-4 py-3">Type</th>
                    <th className="text-left px-4 py-3">Interest</th>
                    <th className="text-left px-4 py-3">Location</th>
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
                            <div className="text-xs text-slate-500">{c.email}</div>
                            {c.organisation && <div className="text-xs text-slate-500">{c.organisation}</div>}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{c.memberType}</td>
                        <td className="px-4 py-3 text-slate-700">{c.primaryInterest}</td>
                        <td className="px-4 py-3 text-slate-700">
                          <div className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" /> {c.city}, {c.state}</div>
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
                            {c.status === 'new' && (
                              <Button size="sm" variant="outline" onClick={() => setOpenDecision({ member: c, action: 'contacted' })} disabled={busy === c.id} className="text-amber-700 border-amber-200 hover:bg-amber-50">Contact</Button>
                            )}
                            {c.status !== 'engaged' && (
                              <Button size="sm" onClick={() => setOpenDecision({ member: c, action: 'engaged' })} disabled={busy === c.id} className="bg-emerald-600 hover:bg-emerald-700">Engage</Button>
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
            member={openDetail}
            busy={busy}
            onClose={() => setOpenDetail(null)}
            onAct={(action) => setOpenDecision({ member: openDetail, action })}
          />
        )}
      </AnimatePresence>

      {/* Decision modal */}
      <AnimatePresence>
        {openDecision && (
          <DecisionModal
            member={openDecision.member}
            action={openDecision.action}
            busy={busy === openDecision.member.id}
            onCancel={() => setOpenDecision(null)}
            onConfirm={(note) => submitDecision({ id: openDecision.member.id, nextStatus: openDecision.action, note })}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* -------------------- helpers -------------------- */

function csvCell(v) {
  if (v == null) return ''
  const s = String(v).replace(/"/g, '""')
  return /[",\n]/.test(s) ? `"${s}"` : s
}

function Kpi({ active, label, value, tint, onClick }) {
  const tones = {
    slate:   { border: 'border-blue-300 ring-blue-100',       text: 'text-slate-900'   },
    blue:    { border: 'border-blue-300 ring-blue-100',       text: 'text-blue-700'    },
    emerald: { border: 'border-emerald-300 ring-emerald-100', text: 'text-emerald-700' },
  }
  const t = tones[tint] || tones.slate
  return (
    <button onClick={onClick} className={cn(
      'text-left rounded-2xl border bg-white p-4 transition-all hover:shadow-md',
      active ? `${t.border} ring-2 shadow-sm` : 'border-slate-200',
    )}>
      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</div>
      <div className={cn('mt-1 text-2xl font-bold', t.text)}>{value || 0}</div>
    </button>
  )
}

function FilterSelect({ label, value, onChange, options }) {
  return (
    <div>
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full h-10 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus-visible:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-100"
      >
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.value} ({o.count})</option>
        ))}
      </select>
    </div>
  )
}

function DateField({ label, value, onChange }) {
  return (
    <div>
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</label>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full h-10 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus-visible:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-100"
      />
    </div>
  )
}

/* -------------------- Detail drawer -------------------- */

function DetailDrawer({ member, onClose, onAct, busy }) {
  const c = member
  const pill = STATUS_PILL[c.status] || { l: c.status, cls: 'bg-slate-100 text-slate-700 border-slate-200', Icon: Clock }
  const websiteHref = c.website ? (c.website.startsWith('http') ? c.website : `https://${c.website}`) : null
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
            <div className="text-[11px] font-bold tracking-wider uppercase text-slate-500">Community Member</div>
            <div className="mt-0.5 text-sm font-semibold text-slate-900">{c.fullName}</div>
          </div>
          <button onClick={onClose} className="h-9 w-9 rounded-lg grid place-items-center hover:bg-slate-100" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <section className="flex items-start gap-4">
            <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 grid place-items-center text-white shrink-0">
              <Users2 className="h-6 w-6" />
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
                <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1.5 text-slate-700 hover:text-cyan-700"><Mail className="h-3.5 w-3.5" /> {c.email}</a>
                <a href={`tel:+91${c.phone}`} className="flex items-center gap-1.5 text-slate-700 hover:text-cyan-700"><Phone className="h-3.5 w-3.5" /> +91 {c.phone}</a>
                <div className="flex items-center gap-1.5 text-slate-700"><MapPin className="h-3.5 w-3.5" /> {c.city}, {c.state}</div>
                {websiteHref && (
                  <a href={websiteHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-slate-700 hover:text-cyan-700 break-all">
                    <Globe className="h-3.5 w-3.5" /> {c.website}
                  </a>
                )}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3">
            <MetricCard icon={Users2}    label="Member type"       value={c.memberType} />
            <MetricCard icon={Sparkles}  label="Primary interest"  value={c.primaryInterest} />
            <MetricCard icon={Building2} label="Organisation"      value={c.organisation || '—'} />
            <MetricCard icon={FileText}  label="Experience stage"  value={c.experienceStage || '—'} />
          </section>

          {c.message && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Message</div>
              <p className="text-sm text-slate-800 whitespace-pre-line italic">"{c.message}"</p>
            </section>
          )}

          <section className="rounded-2xl border border-slate-200 p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Consent</div>
            <div className="text-sm text-slate-800">Agreed to Privacy Policy on <span className="font-semibold">{fmtDate(c.consentAt)}</span></div>
          </section>

          {c.reviewNote && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 inline-flex items-center gap-1">
                <MessageSquare className="h-3 w-3" /> Latest review note
              </div>
              <p className="text-sm text-slate-800 whitespace-pre-line italic">"{c.reviewNote}"</p>
            </section>
          )}

          {c.history && c.history.length > 0 && (
            <section className="rounded-2xl border border-slate-200 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-3">Timeline</div>
              <ol className="space-y-3 text-sm">
                {c.history.slice().reverse().map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cyan-500 shrink-0" />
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

          <div className="sticky bottom-0 bg-white pt-4 pb-2 border-t border-slate-100 flex flex-wrap items-center gap-2 -mx-6 px-6">
            {c.status !== 'contacted' && c.status === 'new' && (
              <Button onClick={() => onAct('contacted')} disabled={busy === c.id} className="bg-amber-600 hover:bg-amber-700 gap-1.5"><PhoneCall className="h-4 w-4" /> Contacted</Button>
            )}
            {c.status !== 'engaged' && (
              <Button onClick={() => onAct('engaged')} disabled={busy === c.id} className="bg-emerald-600 hover:bg-emerald-700 gap-1.5"><CheckCircle2 className="h-4 w-4" /> Engaged</Button>
            )}
            {c.status !== 'invited' && (
              <Button variant="outline" onClick={() => onAct('invited')} disabled={busy === c.id} className="text-purple-700 border-purple-200 hover:bg-purple-50 gap-1.5"><Send className="h-4 w-4" /> Invite</Button>
            )}
            {c.status !== 'archived' && (
              <Button variant="outline" onClick={() => onAct('archived')} disabled={busy === c.id} className="text-slate-700 border-slate-200 gap-1.5"><Archive className="h-4 w-4" /> Archive</Button>
            )}
            {c.status !== 'spam' && (
              <Button variant="outline" onClick={() => onAct('spam')} disabled={busy === c.id} className="text-rose-700 border-rose-200 hover:bg-rose-50 gap-1.5"><Ban className="h-4 w-4" /> Spam</Button>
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
      <div className="mt-1 text-sm font-semibold text-slate-900 break-words">{value}</div>
    </div>
  )
}

/* -------------------- Decision modal -------------------- */

function DecisionModal({ member, action, onCancel, onConfirm, busy }) {
  const [note, setNote] = useState('')
  const meta = {
    contacted: { title: 'Mark as Contacted', color: 'amber',   desc: 'Record that manual outreach has been made. No email sent to the member.' },
    engaged:   { title: 'Mark as Engaged',   color: 'emerald', desc: 'The member is actively participating in community programmes or discussions.' },
    invited:   { title: 'Mark as Invited',   color: 'purple',  desc: 'A specific event, cohort or programme invitation has been shared with the member.' },
    archived:  { title: 'Archive member',    color: 'slate',   desc: 'Move to archive. Data is retained but the row will be hidden from active queues.' },
    spam:      { title: 'Flag as Spam',      color: 'rose',    desc: 'Mark this submission as spam / low-quality. No email sent to the applicant.' },
  }[action] || { title: 'Update status', color: 'blue', desc: '' }

  const colorCls = {
    amber:   'bg-amber-600 hover:bg-amber-700',
    emerald: 'bg-emerald-600 hover:bg-emerald-700',
    purple:  'bg-purple-600 hover:bg-purple-700',
    slate:   'bg-slate-700 hover:bg-slate-800',
    rose:    'bg-rose-600 hover:bg-rose-700',
    blue:    'bg-blue-600 hover:bg-blue-700',
  }[meta.color]

  const tagCls = {
    amber:   'bg-amber-50 text-amber-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    purple:  'bg-purple-50 text-purple-700',
    slate:   'bg-slate-100 text-slate-700',
    rose:    'bg-rose-50 text-rose-700',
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
          <h3 className="mt-2 text-lg font-bold text-slate-900">{meta.title} — {member.fullName}</h3>
          <p className="mt-1 text-sm text-slate-600">{meta.desc}</p>
        </div>
        <div className="px-6 py-4 space-y-3">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Optional note (visible in timeline)</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Introduced on WhatsApp — will invite to next Retail Growth session."
            rows={4}
            maxLength={500}
            className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus-visible:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-100 resize-none"
          />
          <div className="text-[11px] text-slate-400 text-right">{note.length}/500</div>
        </div>
        <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={busy}>Cancel</Button>
          <Button onClick={() => onConfirm(note)} disabled={busy} className={cn('gap-1.5', colorCls)}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Confirm
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}
