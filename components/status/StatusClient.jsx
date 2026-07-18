'use client'
/**
 * Procur System Status — client UI.
 *   - Polls /api/health every 60s (visibility-aware, AbortController-cancelled)
 *   - Shows loading / operational / degraded / partial_outage / major_outage / unknown / maintenance
 *   - Dev-only state preview toggle (only visible when process.env.NODE_ENV !== 'production')
 */
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2, AlertTriangle, XCircle, HelpCircle, Wrench, MinusCircle,
  RefreshCw, ChevronRight, Mail, Phone, Clock, Zap, ShieldCheck, Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

const POLL_INTERVAL_MS = 60_000

/* -------- status → visual style map -------- */
const STATUS_STYLE = {
  operational:    { label: 'Operational',         Icon: CheckCircle2, dot: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200'   },
  degraded:       { label: 'Degraded Performance',Icon: AlertTriangle,dot: 'bg-yellow-500',  chip: 'bg-yellow-50  text-yellow-800  border-yellow-200'    },
  partial_outage: { label: 'Partial Outage',      Icon: AlertTriangle,dot: 'bg-orange-500',  chip: 'bg-orange-50  text-orange-800  border-orange-200'    },
  major_outage:   { label: 'Major Outage',        Icon: XCircle,      dot: 'bg-red-500',     chip: 'bg-red-50     text-red-700     border-red-200'       },
  maintenance:    { label: 'Under Maintenance',   Icon: Wrench,       dot: 'bg-blue-500',    chip: 'bg-blue-50    text-blue-700    border-blue-200'      },
  not_configured: { label: 'Not Configured',      Icon: MinusCircle,  dot: 'bg-slate-300',   chip: 'bg-slate-50   text-slate-500   border-slate-200'     },
  unknown:        { label: 'Status Unknown',      Icon: HelpCircle,   dot: 'bg-slate-400',   chip: 'bg-slate-50   text-slate-600   border-slate-200'     },
}

const OVERALL = {
  operational: {
    title:   'All Systems Operational',
    message: 'Procur is working normally. The website and all monitored services are available.',
    badge:   'Operational',
    img:     '/procur-status-operational.svg',
    alt:     'Procur systems are working normally',
    tone:    { hero: 'from-emerald-50 via-white to-teal-50 border-emerald-200', accent: 'from-emerald-500 to-teal-500', text: 'text-emerald-800', chip: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
    Icon:    CheckCircle2,
  },
  degraded: {
    title:   'Some Services Are Slower Than Expected',
    message: 'Procur is available, but one or more services are responding slowly. Our team has been notified.',
    badge:   'Degraded Performance',
    img:     '/procur-status-outage.svg',
    alt:     'Some Procur services are experiencing issues',
    tone:    { hero: 'from-amber-50 via-white to-yellow-50 border-amber-200', accent: 'from-amber-500 to-orange-500', text: 'text-amber-800', chip: 'bg-amber-100 text-amber-800 border-amber-200' },
    Icon:    AlertTriangle,
  },
  partial_outage: {
    title:   'Some Services Are Experiencing Issues',
    message: 'Procur is available, but one or more services may not work as expected. Our team has been notified.',
    badge:   'Partial Outage',
    img:     '/procur-status-outage.svg',
    alt:     'Some Procur services are experiencing issues',
    tone:    { hero: 'from-orange-50 via-white to-red-50 border-orange-200', accent: 'from-orange-500 to-red-500', text: 'text-orange-800', chip: 'bg-orange-100 text-orange-800 border-orange-200' },
    Icon:    AlertTriangle,
  },
  major_outage: {
    title:   'Procur Is Temporarily Unavailable',
    message: 'We are experiencing a service interruption. Our team is working to restore normal operations as quickly as possible.',
    badge:   'Major Outage',
    img:     '/procur-status-outage.svg',
    alt:     'Procur is experiencing a major service interruption',
    tone:    { hero: 'from-red-50 via-white to-rose-50 border-red-200', accent: 'from-red-500 to-rose-500', text: 'text-red-700', chip: 'bg-red-100 text-red-800 border-red-200' },
    Icon:    XCircle,
  },
  maintenance: {
    title:   'Scheduled Maintenance in Progress',
    message: 'Procur is undergoing planned maintenance. Some services may be temporarily unavailable.',
    badge:   'Under Maintenance',
    img:     '/procur-status-outage.svg',
    alt:     'Procur is undergoing scheduled maintenance',
    tone:    { hero: 'from-blue-50 via-white to-indigo-50 border-blue-200', accent: 'from-blue-500 to-indigo-500', text: 'text-blue-800', chip: 'bg-blue-100 text-blue-800 border-blue-200' },
    Icon:    Wrench,
  },
  unknown: {
    title:   'Unable to Confirm System Status',
    message: 'We could not retrieve the latest system status. Please refresh the page or try again shortly.',
    badge:   'Status Unknown',
    img:     '/procur-status-outage.svg',
    alt:     'Procur system status is currently unavailable',
    tone:    { hero: 'from-slate-50 via-white to-slate-100 border-slate-200', accent: 'from-slate-500 to-slate-600', text: 'text-slate-700', chip: 'bg-slate-100 text-slate-700 border-slate-200' },
    Icon:    HelpCircle,
  },
}

const LOADING = {
  title:   'Checking Procur Services',
  message: 'Please wait while we verify the current service status.',
  badge:   'Checking…',
  tone:    { hero: 'from-slate-50 via-white to-slate-100 border-slate-200', accent: 'from-cyan-500 to-indigo-500', text: 'text-slate-700', chip: 'bg-slate-100 text-slate-700 border-slate-200' },
  Icon:    Loader2,
}

const formatTimeIST = (iso) => {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Kolkata' }) + ' IST'
  } catch { return '—' }
}

/* ================================================================ */
export default function StatusClient() {
  const [snapshot, setSnapshot] = useState(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState(null)
  const [devPreview, setDevPreview] = useState(null) // dev-only override
  const abortRef = useRef(null)
  const timerRef = useRef(null)
  const prevOverallRef = useRef(null)
  const [statusChanged, setStatusChanged] = useState(null)

  const isDev = typeof process !== 'undefined' && process.env.NODE_ENV !== 'production'

  const load = useCallback(async () => {
    // Cancel in-flight request and start a new one.
    if (abortRef.current) abortRef.current.abort()
    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await fetch('/api/health', { cache: 'no-store', signal: controller.signal })
      const data = await res.json()
      if (!data?.ok || !Array.isArray(data.services)) {
        setError('unknown')
        setSnapshot((s) => s || { overallStatus: 'unknown', services: [], checkedAt: new Date().toISOString() })
        return
      }
      setError(null)
      setSnapshot(data)
      // Fire an announcement when overall status changes across polls.
      const prev = prevOverallRef.current
      if (prev && prev !== data.overallStatus) {
        setStatusChanged(`Overall status changed from ${OVERALL[prev]?.badge || prev} to ${OVERALL[data.overallStatus]?.badge || data.overallStatus}.`)
      }
      prevOverallRef.current = data.overallStatus
    } catch (err) {
      if (err?.name === 'AbortError') return
      setError('unknown')
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch + interval polling paused when tab is hidden.
  useEffect(() => {
    load()
    const schedule = () => {
      if (timerRef.current) clearInterval(timerRef.current)
      timerRef.current = setInterval(() => {
        if (!document.hidden) load()
      }, POLL_INTERVAL_MS)
    }
    schedule()
    const onVis = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      if (timerRef.current) clearInterval(timerRef.current)
      if (abortRef.current) abortRef.current.abort()
    }
  }, [load])

  const effectiveOverall =
    devPreview === 'loading'
      ? null
      : devPreview ?? snapshot?.overallStatus ?? (error ? 'unknown' : null)

  const showLoading = loading || devPreview === 'loading'
  const meta = showLoading ? LOADING : (OVERALL[effectiveOverall] || OVERALL.unknown)

  return (
    <main className="bg-slate-50 min-h-screen">
      <PageHeader onRefresh={load} lastCheckedIso={snapshot?.checkedAt} isLoading={showLoading} />
      <div className="container pb-16 md:pb-24">
        {/* Live-region for accessible status announcements */}
        <div aria-live="polite" className="sr-only">{statusChanged}</div>

        <OverallBanner meta={meta} showLoading={showLoading} snapshot={snapshot} onRefresh={load} />

        {isDev && <DevStatePreview value={devPreview} onChange={setDevPreview} />}

        <IndividualServices services={snapshot?.services || []} devOverride={devPreview} loading={showLoading} />
        <RecentIncidents incidents={snapshot?.incidents || []} />
        <ScheduledMaintenance items={snapshot?.scheduledMaintenance || []} />
        <SupportCard />
      </div>
    </main>
  )
}

/* -------------------- HEADER -------------------- */
function PageHeader({ onRefresh, lastCheckedIso, isLoading }) {
  return (
    <section className="pt-28 md:pt-32 pb-6 md:pb-8">
      <div className="container">
        <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-1.5">
          <Link href="/" className="hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 rounded">Home</Link>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="text-slate-700 font-medium">System Status</span>
        </nav>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-700">
              <ShieldCheck className="h-3 w-3" /> System Status
            </div>
            <h1 className="mt-3 text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Procur System Status</h1>
            <p className="mt-2 text-slate-600 max-w-2xl">
              View the current availability of Procur’s marketplace, account, fulfilment and delivery services.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> <span>Last checked: <span className="font-medium text-slate-700">{isLoading ? 'checking…' : formatTimeIST(lastCheckedIso)}</span></span></div>
            <div className="flex items-center gap-1.5"><Zap className="h-3.5 w-3.5" /> Auto-refresh every 60 seconds</div>
            <Button size="sm" onClick={onRefresh} disabled={isLoading} className="h-9 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold">
              {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" /> : <RefreshCw className="h-3.5 w-3.5 mr-1.5" />}
              Check Again
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------- OVERALL BANNER -------------------- */
function OverallBanner({ meta, showLoading, snapshot, onRefresh }) {
  const t = meta.tone
  const Icon = meta.Icon
  return (
    <section className={`rounded-3xl border bg-gradient-to-br ${t.hero} p-6 md:p-10 grid gap-6 lg:grid-cols-12 items-center`}>
      <div className="lg:col-span-7">
        <div className={`inline-flex items-center gap-1.5 rounded-full ${t.chip} border px-3 py-1 text-[10px] font-bold uppercase tracking-widest`}>
          <Icon className={`h-3 w-3 ${showLoading ? 'animate-spin' : ''}`} /> {meta.badge}
        </div>
        <h2 className={`mt-3 text-2xl md:text-4xl font-bold tracking-tight ${t.text}`}>{meta.title}</h2>
        <p className="mt-3 text-slate-700 leading-relaxed max-w-2xl">{meta.message}</p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button size="sm" onClick={onRefresh} disabled={showLoading} className={`h-10 rounded-full bg-gradient-to-r ${t.accent} text-white font-semibold shadow-md`}>
            {showLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}
            Check Again
          </Button>
          {snapshot?.checkedAt && !showLoading && (
            <span className="text-xs text-slate-500">Last checked at {formatTimeIST(snapshot.checkedAt)}</span>
          )}
        </div>
      </div>
      <div className="lg:col-span-5">
        {showLoading ? (
          <div className="relative aspect-[5/3] w-full rounded-2xl border border-slate-200 bg-white/60 animate-pulse" aria-hidden="true" />
        ) : (
          <img src={meta.img} alt={meta.alt} className="w-full h-auto rounded-2xl" />
        )}
      </div>
    </section>
  )
}

/* -------------------- INDIVIDUAL SERVICES -------------------- */
function IndividualServices({ services, devOverride, loading }) {
  // For development preview mode, apply the chosen overall status to every
  // configured service so the visual design is easy to inspect.
  const view = useMemo(() => {
    if (!devOverride || devOverride === 'loading') return services
    return services.map((s) => (
      s.status === 'not_configured' ? s : { ...s, status: devOverride, message: undefined }
    ))
  }, [services, devOverride])

  return (
    <section className="mt-10 md:mt-14">
      <div className="flex items-baseline justify-between">
        <h3 className="text-xl md:text-2xl font-bold text-slate-900">Individual Service Status</h3>
        <div className="text-xs text-slate-500">{view.length} service{view.length !== 1 ? 's' : ''}</div>
      </div>

      {loading && view.length === 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 animate-pulse h-24" aria-hidden="true" />
          ))}
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {view.map((s) => <ServiceRow key={s.id} service={s} />)}
        </ul>
      )}
    </section>
  )
}

function ServiceRow({ service }) {
  const style = STATUS_STYLE[service.status] || STATUS_STYLE.unknown
  const Icon  = style.Icon
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start gap-4">
      <span aria-hidden="true" className={`shrink-0 mt-1 h-3 w-3 rounded-full ${style.dot} shadow-[0_0_0_4px_rgba(148,163,184,0.15)]`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="font-semibold text-slate-900">{service.name}</div>
            <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{service.description}</p>
          </div>
          <Badge variant="outline" className={`shrink-0 gap-1 rounded-full ${style.chip} font-semibold`}>
            <Icon className="h-3.5 w-3.5" /> {style.label}
          </Badge>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span>{service.message || style.label}</span>
          {typeof service.responseTimeMs === 'number' && service.status !== 'not_configured' && (
            <span>· <span className="text-slate-700 font-medium">{service.responseTimeMs} ms</span></span>
          )}
        </div>
      </div>
    </li>
  )
}

/* -------------------- RECENT INCIDENTS -------------------- */
const INCIDENT_STATE_STYLE = {
  investigating: { label: 'Investigating', cls: 'bg-red-50 text-red-700 border-red-200'         },
  identified:    { label: 'Identified',    cls: 'bg-orange-50 text-orange-700 border-orange-200'},
  monitoring:    { label: 'Monitoring',    cls: 'bg-amber-50 text-amber-800 border-amber-200'   },
  resolved:      { label: 'Resolved',      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
}
const SEV_STYLE = {
  minor:    { label: 'Minor',    cls: 'bg-yellow-50 text-yellow-800 border-yellow-200' },
  major:    { label: 'Major',    cls: 'bg-orange-50 text-orange-800 border-orange-200' },
  critical: { label: 'Critical', cls: 'bg-red-100 text-red-800 border-red-200'         },
}

function RecentIncidents({ incidents = [] }) {
  if (!incidents.length) {
    return (
      <section className="mt-12">
        <h3 className="text-xl md:text-2xl font-bold text-slate-900">Recent Incidents</h3>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-100 grid place-items-center">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-3 font-semibold text-slate-900">No incidents have been reported.</div>
          <p className="mt-1 text-sm text-slate-500">Current service availability is shown above.</p>
        </div>
      </section>
    )
  }
  return (
    <section className="mt-12" aria-live="polite">
      <h3 className="text-xl md:text-2xl font-bold text-slate-900">Recent Incidents</h3>
      <ul className="mt-4 space-y-3">
        {incidents.map((i) => {
          const st  = INCIDENT_STATE_STYLE[i.state] || INCIDENT_STATE_STYLE.investigating
          const sev = SEV_STYLE[i.severity] || SEV_STYLE.minor
          return (
            <li key={i.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${st.cls}`}>
                      <AlertTriangle className="h-3 w-3" /> {st.label}
                    </span>
                    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest ${sev.cls}`}>
                      {sev.label}
                    </span>
                  </div>
                  <div className="mt-2 font-bold text-slate-900">{i.title}</div>
                  {i.affectedServices?.length > 0 && (
                    <div className="mt-1 text-xs text-slate-500">Affects: {i.affectedServices.join(', ')}</div>
                  )}
                </div>
                <div className="text-xs text-slate-500 text-right shrink-0">
                  Started {formatTimeIST(i.startedAt)}
                </div>
              </div>
              {i.updates?.length > 0 && (
                <ol className="mt-4 border-t border-slate-100 pt-3 space-y-2">
                  {i.updates.slice().reverse().map((u, idx) => (
                    <li key={idx} className="text-sm text-slate-700">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mr-2">{u.state}</span>
                      <span>{u.message}</span>
                      <span className="ml-2 text-[10px] text-slate-400">{formatTimeIST(u.at)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/* -------------------- SCHEDULED MAINTENANCE -------------------- */
function ScheduledMaintenance({ items = [] }) {
  if (!items.length) {
    return (
      <section className="mt-12">
        <h3 className="text-xl md:text-2xl font-bold text-slate-900">Scheduled Maintenance</h3>
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <div className="mx-auto h-10 w-10 rounded-xl bg-blue-50 border border-blue-100 grid place-items-center">
            <Wrench className="h-5 w-5 text-blue-600" />
          </div>
          <div className="mt-3 font-semibold text-slate-900">No maintenance is currently scheduled.</div>
          <p className="mt-1 text-sm text-slate-500">Planned maintenance windows will appear here in advance.</p>
        </div>
      </section>
    )
  }
  return (
    <section className="mt-12" aria-live="polite">
      <h3 className="text-xl md:text-2xl font-bold text-slate-900">Scheduled Maintenance</h3>
      <ul className="mt-4 space-y-3">
        {items.map((m) => (
          <li key={m.id} className="rounded-2xl border border-blue-200 bg-blue-50/30 p-5">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 text-blue-700 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest">
                  <Wrench className="h-3 w-3" /> {m.state === 'in_progress' ? 'In progress' : m.state === 'scheduled' ? 'Scheduled' : m.state}
                </span>
                <div className="mt-2 font-bold text-slate-900">{m.title}</div>
                {m.affectedServices?.length > 0 && (
                  <div className="mt-1 text-xs text-slate-500">Affects: {m.affectedServices.join(', ')}</div>
                )}
                {m.customerImpact && <p className="mt-2 text-sm text-slate-700 leading-relaxed">{m.customerImpact}</p>}
              </div>
              <div className="text-xs text-slate-600 text-right shrink-0 leading-relaxed">
                <div>Start: <span className="font-semibold text-slate-800">{formatTimeIST(m.startAt)}</span></div>
                <div>End: <span className="font-semibold text-slate-800">{formatTimeIST(m.endAt)}</span></div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* -------------------- SUPPORT -------------------- */
function SupportCard() {
  return (
    <section className="mt-12">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 md:p-8 grid gap-6 lg:grid-cols-12 items-center">
        <div className="lg:col-span-7">
          <h3 className="text-lg md:text-xl font-bold text-slate-900">Still Having Trouble?</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
            If the status page shows that services are operational but you are experiencing a problem, contact the Procur support team with your account and order details. Please do <span className="font-semibold">not</span> share passwords, OTPs or card PINs.
          </p>
          <p className="mt-2 text-xs text-slate-500">Support hours: Monday–Saturday, 10:00 AM–6:00 PM IST</p>
        </div>
        <div className="lg:col-span-5 flex flex-wrap gap-2 lg:justify-end">
          <a href="mailto:D@procur.in?subject=Procur%20Website%20or%20Service%20Issue" className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2">
            <Mail className="h-4 w-4" /> Email Support
          </a>
          <a href="mailto:delivery@procur.in?subject=Procur%20Delivery%20Service%20Issue" className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full border border-slate-300 hover:bg-white text-slate-800 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2">
            <Mail className="h-4 w-4" /> Delivery Support
          </a>
          <a href="tel:+918217066062" className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full border border-slate-300 hover:bg-white text-slate-800 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2">
            <Phone className="h-4 w-4" /> +91 82170 66062
          </a>
        </div>
      </div>
    </section>
  )
}

/* -------------------- DEV STATE PREVIEW -------------------- */
function DevStatePreview({ value, onChange }) {
  const options = [
    { v: null,            label: 'Live'          },
    { v: 'loading',       label: 'Loading'       },
    { v: 'operational',   label: 'Operational'   },
    { v: 'degraded',      label: 'Degraded'      },
    { v: 'partial_outage',label: 'Partial'       },
    { v: 'major_outage',  label: 'Major'         },
    { v: 'maintenance',   label: 'Maintenance'   },
    { v: 'unknown',       label: 'Unknown'       },
  ]
  return (
    <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-3 flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mr-1">Dev preview</span>
      {options.map((o) => {
        const active = (value ?? null) === (o.v ?? null)
        return (
          <button
            key={o.label} type="button" onClick={() => onChange(o.v)}
            aria-pressed={active}
            className={`text-xs px-2.5 py-1 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 ${active ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'}`}
          >
            {o.label}
          </button>
        )
      })}
      <span className="ml-auto text-[10px] text-slate-400">Visible in development only</span>
    </div>
  )
}
