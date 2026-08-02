'use client'

/**
 * Admin — Activity Audit Log
 * --------------------------
 * Clean feed of every sensitive admin action. Filters by action, date range,
 * and free-text search. Timeline UI with color-coded action badges.
 */
import { useEffect, useMemo, useState } from 'react'
import {
  Activity, Search, Filter, Loader2, Shield, ChevronDown, ChevronRight,
  User, Trash2, Edit3, CheckCircle2, XCircle, Send, LogIn, Settings, RefreshCw,
  Truck, Wallet, Package, Megaphone, Users2,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 50

/** Map action prefix → icon + tint for the badge. */
function actionStyle(action) {
  const a = String(action || '')
  if (a.startsWith('admin.login'))          return { Icon: LogIn,        tone: 'blue',   label: 'Login' }
  if (a.includes('.delete'))                return { Icon: Trash2,       tone: 'red',    label: 'Delete' }
  if (a.includes('.status') || a.includes('.publish') || a.includes('.toggle'))
                                             return { Icon: CheckCircle2, tone: 'emerald',label: 'Status' }
  if (a.includes('.reset_password') || a.includes('.reset_demo') || a.includes('.backfill'))
                                             return { Icon: RefreshCw,    tone: 'amber',  label: 'System' }
  if (a.includes('.create'))                return { Icon: Edit3,        tone: 'indigo', label: 'Create' }
  if (a.includes('.update') || a.includes('.edit'))
                                             return { Icon: Edit3,        tone: 'slate',  label: 'Update' }
  if (a.includes('.assign_logistics'))      return { Icon: Truck,        tone: 'purple', label: 'Logistics' }
  if (a.includes('.payout'))                return { Icon: Wallet,       tone: 'emerald',label: 'Payout' }
  if (a.includes('.notification') || a.includes('.promo'))
                                             return { Icon: Send,         tone: 'pink',   label: 'Marketing' }
  if (a.includes('.settings'))              return { Icon: Settings,     tone: 'slate',  label: 'Settings' }
  return { Icon: Activity, tone: 'slate', label: 'Action' }
}

const TONE_CLS = {
  blue:    'bg-blue-100 text-blue-700 ring-blue-200',
  red:     'bg-red-100 text-red-700 ring-red-200',
  emerald: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  amber:   'bg-amber-100 text-amber-800 ring-amber-200',
  indigo:  'bg-indigo-100 text-indigo-700 ring-indigo-200',
  slate:   'bg-slate-100 text-slate-700 ring-slate-200',
  purple:  'bg-purple-100 text-purple-700 ring-purple-200',
  pink:    'bg-pink-100 text-pink-700 ring-pink-200',
}

function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}
function fmtRelative(iso) {
  if (!iso) return ''
  const diff = Date.now() - new Date(iso).getTime()
  if (diff < 60_000) return 'just now'
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`
  if (diff < 604_800_000) return `${Math.floor(diff / 86_400_000)}d ago`
  return ''
}

export default function AuditLogPage() {
  const [data, setData] = useState({ items: [], total: 0, actions: [] })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [action, setAction] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [expanded, setExpanded] = useState({})

  useEffect(() => {
    let alive = true
    setLoading(true)
    ;(async () => {
      try {
        const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) })
        if (q.trim())  params.set('q', q.trim())
        if (action)    params.set('action', action)
        if (from)      params.set('from', from)
        if (to)        params.set('to', to)
        const r = await fetch(`/api/admin/audit-log?${params}`, { credentials: 'include' })
        const d = await r.json()
        if (!alive) return
        if (r.ok && d.ok) setData({ items: d.items, total: d.total, actions: d.actions || [] })
      } catch {}
      finally { if (alive) setLoading(false) }
    })()
    return () => { alive = false }
  }, [page, q, action, from, to])

  const totalPages = Math.max(1, Math.ceil(data.total / PAGE_SIZE))
  const isFiltered = q || action || from || to

  return (
    <div className="p-4 md:p-6 space-y-4 md:space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Shield className="h-6 w-6 text-emerald-600" /> Activity Audit Log
          </h1>
          <p className="text-sm text-slate-500 mt-1">Every sensitive admin action &mdash; approvals, edits, refunds, status changes, and logins.</p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">Total events</div>
          <div className="text-2xl font-bold font-mono text-slate-900">{Number(data.total || 0).toLocaleString('en-IN')}</div>
        </div>
      </div>

      {/* Filters */}
      <Card className="rounded-2xl border-slate-200 shadow-sm">
        <CardContent className="p-3 md:p-4 grid grid-cols-1 md:grid-cols-12 gap-2">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => { setPage(1); setQ(e.target.value) }}
              placeholder="Search actor, summary, action, entity ID…"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
          </div>
          <div className="md:col-span-3">
            <select value={action} onChange={(e) => { setPage(1); setAction(e.target.value) }}
              className="w-full h-10 rounded-xl border border-slate-200 text-sm px-3 pr-8 bg-white focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100">
              <option value="">All actions</option>
              {data.actions.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <input type="date" value={from} onChange={(e) => { setPage(1); setFrom(e.target.value) }}
              className="w-full h-10 rounded-xl border border-slate-200 text-sm px-3 bg-white focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
          </div>
          <div className="md:col-span-2">
            <input type="date" value={to} onChange={(e) => { setPage(1); setTo(e.target.value) }}
              className="w-full h-10 rounded-xl border border-slate-200 text-sm px-3 bg-white focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
          </div>
          {isFiltered && (
            <div className="md:col-span-12 flex justify-end">
              <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs"
                onClick={() => { setQ(''); setAction(''); setFrom(''); setTo(''); setPage(1) }}>
                <Filter className="h-3 w-3 mr-1.5" /> Clear filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Feed */}
      <Card className="rounded-2xl border-slate-200">
        <CardContent className="p-0">
          {loading ? (
            <div className="p-10 text-center text-slate-500 inline-flex items-center gap-2 justify-center w-full">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading activity…
            </div>
          ) : data.items.length === 0 ? (
            <div className="p-12 text-center">
              <Shield className="h-10 w-10 mx-auto text-slate-300" />
              <div className="mt-3 text-lg font-bold text-slate-900">Nothing to show</div>
              <div className="text-sm text-slate-500 mt-1">
                {isFiltered
                  ? 'No activity matches your filters. Try clearing them.'
                  : 'No admin activity recorded yet. Actions will appear here as they happen.'}
              </div>
            </div>
          ) : (
            <ol className="divide-y divide-slate-100">
              {data.items.map((row) => {
                const s = actionStyle(row.action)
                const Icon = s.Icon
                const isOpen = !!expanded[row.id]
                const hasDetails = row.before || row.after || row.meta
                return (
                  <li key={row.id} className="px-4 md:px-5 py-3.5 hover:bg-slate-50/60 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className={cn('h-8 w-8 shrink-0 rounded-lg grid place-items-center ring-1', TONE_CLS[s.tone] || TONE_CLS.slate)}>
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-semibold text-slate-900 text-sm truncate">
                            {row.actorName || 'Unknown actor'}
                          </span>
                          <span className="text-[10px] uppercase tracking-widest font-bold text-slate-500">
                            {row.actorRole || 'admin'}
                          </span>
                          <span className={cn('text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ring-1', TONE_CLS[s.tone] || TONE_CLS.slate)}>
                            {s.label}
                          </span>
                          {row.status === 'failure' && (
                            <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ring-1 bg-red-100 text-red-700 ring-red-200">Failed</span>
                          )}
                        </div>
                        <div className="text-sm text-slate-700 mt-0.5">
                          {row.summary || <span className="italic text-slate-400">(no summary)</span>}
                        </div>
                        <div className="mt-1 flex items-center gap-2 flex-wrap text-[11px] text-slate-500">
                          <span className="font-mono">{row.action}</span>
                          {row.entity && (
                            <>
                              <span>&middot;</span>
                              <span>{row.entity}{row.entityId ? `:${String(row.entityId).slice(0, 12)}` : ''}</span>
                            </>
                          )}
                          {row.ip && (<><span>&middot;</span><span className="font-mono">{row.ip}</span></>)}
                          <span>&middot;</span>
                          <span title={fmtDate(row.at)}>{fmtRelative(row.at) || fmtDate(row.at)}</span>
                        </div>
                        {hasDetails && (
                          <>
                            <button onClick={() => setExpanded((m) => ({ ...m, [row.id]: !m[row.id] }))}
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900">
                              {isOpen ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                              {isOpen ? 'Hide details' : 'Show details'}
                            </button>
                            {isOpen && (
                              <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2">
                                {row.before && (
                                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                                    <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">Before</div>
                                    <pre className="text-[11px] text-slate-700 whitespace-pre-wrap break-all font-mono max-h-40 overflow-auto">{JSON.stringify(row.before, null, 2)}</pre>
                                  </div>
                                )}
                                {row.after && (
                                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-2">
                                    <div className="text-[10px] uppercase font-bold text-emerald-700 mb-1">After</div>
                                    <pre className="text-[11px] text-slate-700 whitespace-pre-wrap break-all font-mono max-h-40 overflow-auto">{JSON.stringify(row.after, null, 2)}</pre>
                                  </div>
                                )}
                                {row.meta && (
                                  <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-2">
                                    <div className="text-[10px] uppercase font-bold text-blue-700 mb-1">Meta</div>
                                    <pre className="text-[11px] text-slate-700 whitespace-pre-wrap break-all font-mono max-h-40 overflow-auto">{JSON.stringify(row.meta, null, 2)}</pre>
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}

          {/* Pagination */}
          {!loading && data.items.length > 0 && (
            <div className="px-4 md:px-5 py-3 border-t border-slate-100 flex items-center justify-between">
              <div className="text-xs text-slate-500">
                Page <b className="text-slate-800">{page}</b> of <b className="text-slate-800">{totalPages}</b>
                &nbsp;&middot;&nbsp; showing {(page - 1) * PAGE_SIZE + 1}&ndash;{Math.min(page * PAGE_SIZE, data.total)} of {data.total}
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs"
                  disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Previous</Button>
                <Button size="sm" variant="outline" className="rounded-lg h-8 text-xs"
                  disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
