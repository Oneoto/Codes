'use client'
/**
 * Super Admin — System Status
 * --------------------------
 * Two tabs: Incidents + Scheduled Maintenance. Full CRUD.
 * Publishing to /status happens automatically because /api/health merges
 * active incidents + scheduled maintenance into the public snapshot.
 */
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Activity, AlertTriangle, Wrench, Plus, Trash2, Pencil, X,
  CheckCircle2, Loader2, RefreshCw, Clock, AlertCircle, Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const INCIDENT_STATES = ['investigating', 'identified', 'monitoring', 'resolved']
const INCIDENT_SEVERITIES = ['minor', 'major', 'critical']
const MAINT_STATES = ['scheduled', 'in_progress', 'completed', 'cancelled']

const INC_STATE_PILL = {
  investigating: 'bg-red-50 text-red-700 border-red-200',
  identified:    'bg-orange-50 text-orange-700 border-orange-200',
  monitoring:    'bg-amber-50 text-amber-800 border-amber-200',
  resolved:      'bg-emerald-50 text-emerald-700 border-emerald-200',
}
const SEV_PILL = {
  minor:    'bg-yellow-50 text-yellow-800 border-yellow-200',
  major:    'bg-orange-50 text-orange-800 border-orange-200',
  critical: 'bg-red-100 text-red-800 border-red-200',
}
const MAINT_STATE_PILL = {
  scheduled:   'bg-blue-50 text-blue-700 border-blue-200',
  in_progress: 'bg-purple-50 text-purple-700 border-purple-200',
  completed:   'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled:   'bg-slate-100 text-slate-700 border-slate-200',
}

const fmt = (iso) => {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }) }
  catch { return iso }
}
const toLocalInput = (iso) => (iso ? new Date(iso).toISOString().slice(0, 16) : '')

export default function AdminSystemStatusPage() {
  const [tab, setTab] = useState('incidents')
  const [services, setServices] = useState([])
  const [incidents, setIncidents] = useState([])
  const [maintenance, setMaintenance] = useState([])
  const [loading, setLoading] = useState(true)
  const [flash, setFlash] = useState({ type: '', msg: '' })
  const [editorOpen, setEditorOpen] = useState(null) // { kind: 'incident'|'maintenance', record?: {...} }

  async function loadAll() {
    setLoading(true)
    try {
      const [i, m] = await Promise.all([
        fetch('/api/admin/status/incidents',   { credentials: 'include' }).then((r) => r.json()),
        fetch('/api/admin/status/maintenance', { credentials: 'include' }).then((r) => r.json()),
      ])
      if (i.ok) { setIncidents(i.items || []); setServices(i.services || []) }
      if (m.ok) { setMaintenance(m.items || []) }
    } catch (e) {
      setFlash({ type: 'error', msg: e?.message || 'Failed to load.' })
    } finally { setLoading(false) }
  }
  useEffect(() => { loadAll() }, [])
  useEffect(() => {
    if (!flash.msg) return
    const t = setTimeout(() => setFlash({ type: '', msg: '' }), 3500)
    return () => clearTimeout(t)
  }, [flash])

  const openCreateIncident = () => setEditorOpen({ kind: 'incident' })
  const openCreateMaint    = () => setEditorOpen({ kind: 'maintenance' })

  async function remove(kind, id) {
    if (!confirm(`Delete this ${kind}? This action cannot be undone.`)) return
    const res = await fetch(`/api/admin/status/${kind === 'incident' ? 'incidents' : 'maintenance'}/${id}`, {
      method: 'DELETE', credentials: 'include',
    })
    const d = await res.json()
    if (d.ok) { setFlash({ type: 'success', msg: 'Deleted successfully.' }); await loadAll() }
    else     { setFlash({ type: 'error',   msg: d.error || 'Delete failed.' }) }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Activity className="h-6 w-6 text-blue-600" /> System Status
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Publish incidents and scheduled maintenance windows. Public updates are shown live on <a href="/status" target="_blank" rel="noopener noreferrer" className="text-blue-700 font-semibold underline">/status</a>.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadAll} disabled={loading} className="gap-2">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Refresh
          </Button>
          {tab === 'incidents' ? (
            <Button onClick={openCreateIncident} className="bg-blue-600 hover:bg-blue-700 gap-2">
              <Plus className="h-4 w-4" /> New Incident
            </Button>
          ) : (
            <Button onClick={openCreateMaint} className="bg-blue-600 hover:bg-blue-700 gap-2">
              <Plus className="h-4 w-4" /> New Maintenance
            </Button>
          )}
        </div>
      </div>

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

      <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
        <button onClick={() => setTab('incidents')} className={cn('px-3 py-1.5 rounded-lg', tab === 'incidents' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-600')}>
          Incidents <span className="ml-1 text-slate-500">({incidents.length})</span>
        </button>
        <button onClick={() => setTab('maintenance')} className={cn('px-3 py-1.5 rounded-lg', tab === 'maintenance' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-600')}>
          Scheduled Maintenance <span className="ml-1 text-slate-500">({maintenance.length})</span>
        </button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500 inline-flex items-center justify-center gap-2 w-full">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : tab === 'incidents' ? (
            <IncidentTable incidents={incidents} onEdit={(r) => setEditorOpen({ kind: 'incident', record: r })} onDelete={(id) => remove('incident', id)} />
          ) : (
            <MaintenanceTable items={maintenance} onEdit={(r) => setEditorOpen({ kind: 'maintenance', record: r })} onDelete={(id) => remove('maintenance', id)} />
          )}
        </CardContent>
      </Card>

      <AnimatePresence>
        {editorOpen?.kind === 'incident' && (
          <IncidentEditor
            services={services}
            record={editorOpen.record}
            onClose={() => setEditorOpen(null)}
            onSaved={async (msg) => { setEditorOpen(null); setFlash({ type: 'success', msg }); await loadAll() }}
          />
        )}
        {editorOpen?.kind === 'maintenance' && (
          <MaintenanceEditor
            services={services}
            record={editorOpen.record}
            onClose={() => setEditorOpen(null)}
            onSaved={async (msg) => { setEditorOpen(null); setFlash({ type: 'success', msg }); await loadAll() }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* -------------------- Incident table -------------------- */
function IncidentTable({ incidents, onEdit, onDelete }) {
  if (!incidents.length) return <Empty icon={AlertTriangle} title="No incidents" body="Create the first incident when a service is impacted." />
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider">
          <tr>
            <th className="text-left px-4 py-3">Incident</th>
            <th className="text-left px-4 py-3">Severity</th>
            <th className="text-left px-4 py-3">State</th>
            <th className="text-left px-4 py-3">Affects</th>
            <th className="text-left px-4 py-3">Started</th>
            <th className="text-left px-4 py-3">Updates</th>
            <th className="text-right px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {incidents.map((i) => (
            <tr key={i.id} className="hover:bg-slate-50/60">
              <td className="px-4 py-3">
                <div className="font-semibold text-slate-900">{i.title}</div>
                <div className="text-[11px] text-slate-500 font-mono">{i.id.slice(0, 8)}</div>
              </td>
              <td className="px-4 py-3">
                <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', SEV_PILL[i.severity])}>{i.severity}</span>
              </td>
              <td className="px-4 py-3">
                <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', INC_STATE_PILL[i.state])}>{i.state}</span>
              </td>
              <td className="px-4 py-3 text-slate-700 max-w-[220px] truncate">{(i.affectedServices || []).join(', ') || '—'}</td>
              <td className="px-4 py-3 text-xs text-slate-600">{fmt(i.startedAt)}</td>
              <td className="px-4 py-3 text-xs text-slate-600">{i.updates?.length || 0}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => onEdit(i)} className="gap-1"><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => onDelete(i.id)} className="gap-1 text-rose-700 border-rose-200 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* -------------------- Maintenance table -------------------- */
function MaintenanceTable({ items, onEdit, onDelete }) {
  if (!items.length) return <Empty icon={Wrench} title="No scheduled maintenance" body="Add a maintenance window to notify users in advance." />
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider">
          <tr>
            <th className="text-left px-4 py-3">Title</th>
            <th className="text-left px-4 py-3">State</th>
            <th className="text-left px-4 py-3">Affects</th>
            <th className="text-left px-4 py-3">Window</th>
            <th className="text-left px-4 py-3">Impact</th>
            <th className="text-right px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((m) => (
            <tr key={m.id} className="hover:bg-slate-50/60">
              <td className="px-4 py-3">
                <div className="font-semibold text-slate-900">{m.title}</div>
                <div className="text-[11px] text-slate-500 font-mono">{m.id.slice(0, 8)}</div>
              </td>
              <td className="px-4 py-3">
                <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', MAINT_STATE_PILL[m.state])}>{m.state.replace('_', ' ')}</span>
              </td>
              <td className="px-4 py-3 text-slate-700 max-w-[220px] truncate">{(m.affectedServices || []).join(', ') || '—'}</td>
              <td className="px-4 py-3 text-xs text-slate-600">
                <div>{fmt(m.startAt)}</div>
                <div className="text-slate-400">→ {fmt(m.endAt)}</div>
              </td>
              <td className="px-4 py-3 text-xs text-slate-600 max-w-[240px] truncate">{m.customerImpact || '—'}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => onEdit(m)} className="gap-1"><Pencil className="h-3.5 w-3.5" /> Edit</Button>
                  <Button size="sm" variant="outline" onClick={() => onDelete(m.id)} className="gap-1 text-rose-700 border-rose-200 hover:bg-rose-50"><Trash2 className="h-3.5 w-3.5" /> Delete</Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Empty({ icon: Icon, title, body }) {
  return (
    <div className="p-12 text-center">
      <div className="mx-auto h-12 w-12 rounded-full bg-slate-100 grid place-items-center mb-3">
        <Icon className="h-5 w-5 text-slate-400" />
      </div>
      <div className="font-semibold text-slate-900">{title}</div>
      <div className="text-sm text-slate-500 mt-0.5">{body}</div>
    </div>
  )
}

/* -------------------- Editor: Incident -------------------- */
function IncidentEditor({ services, record, onClose, onSaved }) {
  const isEdit = !!record?.id
  const [title, setTitle] = useState(record?.title || '')
  const [severity, setSeverity] = useState(record?.severity || 'minor')
  const [state, setState] = useState(record?.state || 'investigating')
  const [affected, setAffected] = useState(new Set(record?.affectedServices || []))
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const toggle = (id) => {
    const next = new Set(affected)
    next.has(id) ? next.delete(id) : next.add(id)
    setAffected(next)
  }

  async function submit() {
    setBusy(true); setErrors({})
    try {
      const payload = { title, severity, state, affectedServices: [...affected], message }
      const res = await fetch(isEdit ? `/api/admin/status/incidents/${record.id}` : '/api/admin/status/incidents', {
        method: isEdit ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const d = await res.json()
      if (!d.ok) {
        if (d.code === 'VALIDATION') setErrors(d.errors || {})
        return
      }
      onSaved(isEdit ? 'Incident updated and published to /status.' : 'Incident created and published to /status.')
    } finally { setBusy(false) }
  }

  return (
    <EditorShell title={isEdit ? 'Edit incident' : 'New incident'} onClose={onClose}>
      <Field label="Title" error={errors.title}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Payment gateway timeouts" className="ed-input" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Severity" error={errors.severity}>
          <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="ed-input">
            {INCIDENT_SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Current state" error={errors.state}>
          <select value={state} onChange={(e) => setState(e.target.value)} className="ed-input">
            {INCIDENT_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </Field>
      </div>
      <Field label="Affected services" error={errors.affectedServices}>
        <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto rounded-lg border border-slate-200 p-3">
          {services.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={affected.has(s.id)} onChange={() => toggle(s.id)} className="rounded border-slate-300" />
              <span className="flex-1">{s.name}{s.critical && <span className="ml-1 text-[10px] text-red-600 font-bold">CRITICAL</span>}</span>
            </label>
          ))}
        </div>
      </Field>
      <Field label={isEdit ? 'Post an update (optional)' : 'Initial message (optional)'}>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={2000}
          placeholder="e.g. We are investigating elevated error rates on the payment provider."
          className="ed-input resize-none" />
        <div className="text-[11px] text-slate-400 text-right">{message.length}/2000</div>
      </Field>
      <Actions busy={busy} onClose={onClose} onSubmit={submit} submitLabel={isEdit ? 'Save changes' : 'Publish incident'} />
      <style jsx>{`
        .ed-input { width: 100%; height: 40px; border: 1px solid rgb(226 232 240); border-radius: 8px; padding: 0 10px; font-size: 14px; background: white; outline: none; }
        .ed-input:focus { border-color: rgb(59 130 246); box-shadow: 0 0 0 3px rgba(59,130,246,.15); }
        textarea.ed-input { height: auto; padding: 10px; }
      `}</style>
    </EditorShell>
  )
}

/* -------------------- Editor: Maintenance -------------------- */
function MaintenanceEditor({ services, record, onClose, onSaved }) {
  const isEdit = !!record?.id
  const [title, setTitle] = useState(record?.title || '')
  const [state, setState] = useState(record?.state || 'scheduled')
  const [affected, setAffected] = useState(new Set(record?.affectedServices || []))
  const [startAt, setStartAt] = useState(toLocalInput(record?.startAt) || '')
  const [endAt, setEndAt] = useState(toLocalInput(record?.endAt) || '')
  const [customerImpact, setCustomerImpact] = useState(record?.customerImpact || '')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  const toggle = (id) => {
    const next = new Set(affected)
    next.has(id) ? next.delete(id) : next.add(id)
    setAffected(next)
  }

  async function submit() {
    setBusy(true); setErrors({})
    try {
      const payload = { title, state, affectedServices: [...affected], customerImpact,
        startAt: startAt ? new Date(startAt).toISOString() : null,
        endAt:   endAt   ? new Date(endAt).toISOString()   : null,
      }
      const res = await fetch(isEdit ? `/api/admin/status/maintenance/${record.id}` : '/api/admin/status/maintenance', {
        method: isEdit ? 'PATCH' : 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const d = await res.json()
      if (!d.ok) {
        if (d.code === 'VALIDATION') setErrors(d.errors || {})
        return
      }
      onSaved(isEdit ? 'Maintenance window updated.' : 'Maintenance window scheduled.')
    } finally { setBusy(false) }
  }

  return (
    <EditorShell title={isEdit ? 'Edit maintenance' : 'Schedule maintenance'} onClose={onClose}>
      <Field label="Title" error={errors.title}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Database read-replica upgrade" className="ed-input" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start (IST)" error={errors.startAt}>
          <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className="ed-input" />
        </Field>
        <Field label="End (IST)" error={errors.endAt}>
          <input type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} className="ed-input" />
        </Field>
      </div>
      <Field label="State" error={errors.state}>
        <select value={state} onChange={(e) => setState(e.target.value)} className="ed-input">
          {MAINT_STATES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
        </select>
      </Field>
      <Field label="Affected services" error={errors.affectedServices}>
        <div className="grid grid-cols-2 gap-2 max-h-52 overflow-y-auto rounded-lg border border-slate-200 p-3">
          {services.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={affected.has(s.id)} onChange={() => toggle(s.id)} className="rounded border-slate-300" />
              <span className="flex-1">{s.name}{s.critical && <span className="ml-1 text-[10px] text-red-600 font-bold">CRITICAL</span>}</span>
            </label>
          ))}
        </div>
      </Field>
      <Field label="Customer impact (visible on /status)">
        <textarea value={customerImpact} onChange={(e) => setCustomerImpact(e.target.value)} rows={3} maxLength={2000}
          placeholder="e.g. Users may briefly see slower page loads while database replicas are refreshed."
          className="ed-input resize-none" />
        <div className="text-[11px] text-slate-400 text-right">{customerImpact.length}/2000</div>
      </Field>
      <Actions busy={busy} onClose={onClose} onSubmit={submit} submitLabel={isEdit ? 'Save changes' : 'Schedule'} />
      <style jsx>{`
        .ed-input { width: 100%; height: 40px; border: 1px solid rgb(226 232 240); border-radius: 8px; padding: 0 10px; font-size: 14px; background: white; outline: none; }
        .ed-input:focus { border-color: rgb(59 130 246); box-shadow: 0 0 0 3px rgba(59,130,246,.15); }
        textarea.ed-input { height: auto; padding: 10px; }
      `}</style>
    </EditorShell>
  )
}

/* -------------------- shared editor shell -------------------- */
function EditorShell({ title, onClose, children }) {
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm" onClick={onClose} />
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
        transition={{ duration: 0.18 }}
        className="fixed inset-0 z-50 grid place-items-center p-4 pointer-events-none">
        <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl pointer-events-auto">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900"><Info className="h-4 w-4 text-blue-600" /> {title}</div>
            <button onClick={onClose} className="h-8 w-8 rounded-lg grid place-items-center hover:bg-slate-100" aria-label="Close"><X className="h-4 w-4" /></button>
          </div>
          <div className="px-6 py-5 space-y-4">
            {children}
          </div>
        </div>
      </motion.div>
    </>
  )
}
function Field({ label, error, children }) {
  return (
    <div>
      <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</label>
      <div className="mt-1">{children}</div>
      {error && <div className="mt-1 text-xs text-rose-600 inline-flex items-center gap-1"><AlertTriangle className="h-3 w-3" /> {error}</div>}
    </div>
  )
}
function Actions({ busy, onClose, onSubmit, submitLabel }) {
  return (
    <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
      <Button variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
      <Button onClick={onSubmit} disabled={busy} className="bg-blue-600 hover:bg-blue-700 gap-1.5">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
        {submitLabel}
      </Button>
    </div>
  )
}
