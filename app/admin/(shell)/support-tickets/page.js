'use client'

/**
 * Admin — Support Tickets triage.
 */
import { useCallback, useEffect, useState } from 'react'
import {
  LifeBuoy, Search, Loader2, Mail, User, ChevronDown, ChevronRight, Save, Trash2, Clock,
  MessageSquare, Send, AlertTriangle,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const STATUSES = [
  { slug: 'open',        label: 'Open',        tone: 'bg-red-100 text-red-700 ring-red-200' },
  { slug: 'in_progress', label: 'In progress', tone: 'bg-amber-100 text-amber-800 ring-amber-200' },
  { slug: 'resolved',    label: 'Resolved',    tone: 'bg-emerald-100 text-emerald-700 ring-emerald-200' },
  { slug: 'closed',      label: 'Closed',      tone: 'bg-slate-100 text-slate-700 ring-slate-200' },
]

export default function AdminSupportTicketsPage() {
  const [data, setData]   = useState({ items: [], total: 0, counts: { open: 0, in_progress: 0, resolved: 0, closed: 0 } })
  const [loading, setLoading] = useState(true)
  const [status, setStatus]   = useState('')
  const [q, setQ]             = useState('')
  const [expanded, setExpanded] = useState({})
  const [drafts, setDrafts]     = useState({})
  const [saving, setSaving]     = useState({})
  const [replyDraft, setReplyDraft] = useState({}) // ticketId -> string
  const [replying, setReplying]     = useState({}) // ticketId -> bool

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (status) params.set('status', status)
      if (q.trim()) params.set('q', q.trim())
      const r = await fetch(`/api/admin/support-tickets?${params}`, { credentials: 'include' })
      const d = await r.json()
      if (r.ok && d.ok) setData({ items: d.items, total: d.total, counts: d.counts })
    } catch {} finally { setLoading(false) }
  }, [status, q])

  useEffect(() => { load() }, [load])

  async function save(id, next) {
    setSaving((m) => ({ ...m, [id]: true }))
    try {
      const r = await fetch(`/api/admin/support-tickets/${id}`, {
        method: 'PATCH', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      })
      const d = await r.json()
      if (r.ok && d.ok) {
        toast.success('Ticket updated')
        setData((s) => ({ ...s, items: s.items.map((t) => t.id === id ? d.ticket : t) }))
      } else toast.error(d.error || 'Update failed')
    } catch { toast.error('Network error') } finally { setSaving((m) => ({ ...m, [id]: false })) }
  }

  async function remove(id) {
    if (!confirm('Delete this ticket permanently?')) return
    setSaving((m) => ({ ...m, [id]: true }))
    try {
      const r = await fetch(`/api/admin/support-tickets/${id}`, { method: 'DELETE', credentials: 'include' })
      const d = await r.json()
      if (r.ok && d.ok) { toast.success('Deleted'); setData((s) => ({ ...s, items: s.items.filter((t) => t.id !== id) })) }
      else toast.error(d.error || 'Delete failed')
    } catch { toast.error('Network error') } finally { setSaving((m) => ({ ...m, [id]: false })) }
  }

  async function sendReply(id) {
    const message = (replyDraft[id] || '').trim()
    if (message.length < 5) { toast.error('Reply must be at least 5 characters'); return }
    setReplying((m) => ({ ...m, [id]: true }))
    try {
      const r = await fetch(`/api/admin/support-tickets/${id}/reply`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      const d = await r.json()
      if (r.ok && d.ok) {
        // Refresh this row + counts.
        setData((s) => ({ ...s, items: s.items.map((t) => t.id === id ? d.ticket : t) }))
        setReplyDraft((m) => ({ ...m, [id]: '' }))
        if (d.reply.emailed) toast.success('Reply sent — email delivered')
        else toast.warning('Reply saved, but email delivery failed. Check RESEND logs.')
      } else {
        toast.error(d.error || 'Reply failed')
      }
    } catch { toast.error('Network error') } finally { setReplying((m) => ({ ...m, [id]: false })) }
  }

  function fmtDate(iso) {
    try { return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) } catch { return '—' }
  }

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <LifeBuoy className="h-6 w-6 text-orange-500" /> Support Tickets
          </h1>
          <p className="text-sm text-slate-500 mt-1">Every message submitted via <a className="text-blue-700 hover:underline" href="/support" target="_blank">/support</a>.</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Total</div>
          <div className="text-2xl font-bold font-mono text-slate-900">{data.total.toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Status pills */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        <StatusPill active={status === ''} label="All" count={data.total} onClick={() => setStatus('')} tone="bg-slate-100 text-slate-700 ring-slate-200" />
        {STATUSES.map((st) => (
          <StatusPill key={st.slug} active={status === st.slug} label={st.label}
            count={data.counts[st.slug] || 0} tone={st.tone} onClick={() => setStatus(st.slug)} />
        ))}
      </div>

      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-3 md:p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search subject, message, name, email…"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-slate-500 inline-flex items-center gap-2 justify-center w-full">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading tickets…
            </div>
          ) : data.items.length === 0 ? (
            <div className="p-12 text-center">
              <LifeBuoy className="h-10 w-10 mx-auto text-slate-300" />
              <div className="mt-3 text-lg font-bold text-slate-900">No tickets</div>
              <div className="text-sm text-slate-500 mt-1">Everything is quiet. New tickets from /support will appear here.</div>
            </div>
          ) : (
            <ol className="divide-y divide-slate-100">
              {data.items.map((t) => {
                const st = STATUSES.find((s) => s.slug === t.status) || STATUSES[0]
                const isOpen = !!expanded[t.id]
                const draft = drafts[t.id] || { status: t.status, adminNote: t.adminNote || '' }
                const dirty = draft.status !== t.status || (draft.adminNote || '') !== (t.adminNote || '')
                return (
                  <li key={t.id} className="px-4 md:px-5 py-4">
                    <button onClick={() => setExpanded((m) => ({ ...m, [t.id]: !isOpen }))}
                      className="w-full text-left flex items-start gap-3">
                      {isOpen ? <ChevronDown className="h-4 w-4 mt-1 text-slate-500" /> : <ChevronRight className="h-4 w-4 mt-1 text-slate-500" />}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={cn('text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ring-1', st.tone)}>{st.label}</span>
                          <span className="font-semibold text-slate-900 truncate">{t.subject}</span>
                          <span className="text-[11px] text-slate-500 font-mono">#{t.id.slice(0, 8)}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                          <span className="inline-flex items-center gap-1"><User className="h-3 w-3" /> {t.name || 'Anonymous'}</span>
                          <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {t.email}</span>
                          <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {fmtDate(t.createdAt)}</span>
                          <span className="uppercase text-[10px] font-bold tracking-widest bg-slate-100 rounded-full px-2 py-0.5">{t.category}</span>
                        </div>
                      </div>
                    </button>
                    {isOpen && (
                      <div className="mt-3 ml-7 space-y-3">
                        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-700 whitespace-pre-wrap">{t.message}</div>

                        {/* Reply thread */}
                        {Array.isArray(t.replies) && t.replies.length > 0 && (
                          <div className="space-y-2">
                            <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest inline-flex items-center gap-1.5">
                              <MessageSquare className="h-3 w-3" /> Reply thread &middot; {t.replies.length}
                            </div>
                            {t.replies.map((rp) => (
                              <div key={rp.id} className="rounded-xl bg-orange-50/60 border border-orange-200 p-3">
                                <div className="flex items-center justify-between text-[11px] text-slate-500">
                                  <div className="inline-flex items-center gap-1.5 font-semibold text-orange-900">
                                    <div className="h-5 w-5 rounded-md bg-gradient-to-br from-orange-500 to-pink-500 text-white grid place-items-center text-[9px] font-bold">
                                      {(rp.adminName || 'P').charAt(0).toUpperCase()}
                                    </div>
                                    {rp.adminName || 'Procur Support'}
                                  </div>
                                  <div className="inline-flex items-center gap-2">
                                    <span>{fmtDate(rp.at)}</span>
                                    {rp.emailed ? (
                                      <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold">
                                        <Mail className="h-3 w-3" /> emailed
                                      </span>
                                    ) : (
                                      <span title={rp.emailError || 'Email not delivered'}
                                        className="inline-flex items-center gap-0.5 text-red-700 font-bold">
                                        <AlertTriangle className="h-3 w-3" /> not sent
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="mt-2 text-sm text-slate-800 whitespace-pre-wrap">{rp.message}</div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Compose reply */}
                        <div className="rounded-xl border border-slate-200 bg-white p-3">
                          <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1.5 inline-flex items-center gap-1.5">
                            <Send className="h-3 w-3" /> Send a reply to {t.email}
                          </div>
                          <textarea
                            value={replyDraft[t.id] || ''}
                            onChange={(e) => setReplyDraft((m) => ({ ...m, [t.id]: e.target.value }))}
                            rows={3}
                            placeholder="Write a helpful reply. The user will receive this as an email from Procur Support."
                            className="w-full rounded-md border border-slate-200 p-2 text-sm focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-100"
                            maxLength={6000}
                          />
                          <div className="mt-2 flex items-center justify-between">
                            <div className="text-[11px] text-slate-500">
                              {(replyDraft[t.id] || '').length}/6000 &middot; Sent via Resend, from support@procur.in
                            </div>
                            <Button size="sm" className="rounded-lg bg-orange-500 hover:bg-orange-600 text-white"
                              disabled={replying[t.id] || (replyDraft[t.id] || '').trim().length < 5}
                              onClick={() => sendReply(t.id)}>
                              {replying[t.id] ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Sending…</> : <><Send className="h-3.5 w-3.5 mr-1.5" /> Send reply</>}
                            </Button>
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-3">
                          <label className="block">
                            <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">Status</div>
                            <select value={draft.status} onChange={(e) => setDrafts((m) => ({ ...m, [t.id]: { ...draft, status: e.target.value } }))}
                              className="w-full h-9 rounded-md border border-slate-200 px-2 text-sm bg-white">
                              {STATUSES.map((s) => <option key={s.slug} value={s.slug}>{s.label}</option>)}
                            </select>
                          </label>
                          <label className="block">
                            <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-1">Internal note</div>
                            <textarea value={draft.adminNote} onChange={(e) => setDrafts((m) => ({ ...m, [t.id]: { ...draft, adminNote: e.target.value } }))}
                              rows={2}
                              className="w-full rounded-md border border-slate-200 p-2 text-sm" />
                          </label>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <Button variant="outline" size="sm" className="rounded-lg text-red-600 hover:bg-red-50" disabled={saving[t.id]} onClick={() => remove(t.id)}>
                            <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
                          </Button>
                          <Button size="sm" className="rounded-lg bg-slate-900 hover:bg-slate-800" disabled={!dirty || saving[t.id]}
                            onClick={() => save(t.id, { status: draft.status, adminNote: draft.adminNote })}>
                            {saving[t.id] ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Save className="h-3.5 w-3.5 mr-1.5" />} Save changes
                          </Button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function StatusPill({ active, label, count, tone, onClick }) {
  return (
    <button onClick={onClick}
      className={cn('rounded-2xl border p-3 text-left transition-all ring-1',
        active ? 'border-slate-900 shadow ring-slate-900/10 bg-white' : 'border-slate-200 bg-white hover:border-slate-400',
        active ? '' : 'ring-transparent')}>
      <div className={cn('inline-block text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ring-1', tone)}>{label}</div>
      <div className="mt-1 text-xl font-bold font-mono text-slate-900">{count.toLocaleString('en-IN')}</div>
    </button>
  )
}
