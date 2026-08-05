'use client'

/**
 * Admin — Sub-Admins management.
 * ------------------------------
 * SUPER-ADMIN ONLY.  Create, edit, activate/suspend, delete, and reset
 * passwords for sub-admin accounts. Middleware bounces non-super-admins
 * back to /admin/dashboard.
 */
import { useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  UserCog, Plus, Search, RefreshCw, Loader2, Trash2, ShieldCheck, ShieldOff,
  KeyRound, X, User as UserIcon, AtSign, Copy, CheckCircle2, AlertTriangle,
  Mail,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

function timeAgo(iso) {
  if (!iso) return ''
  const d = Date.now() - new Date(iso).getTime()
  const m = Math.floor(d / 60000); if (m < 1)  return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60);   if (h < 24) return `${h}h ago`
  const days = Math.floor(h / 24); if (days < 30) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function AdminSubAdminsPage() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [editing, setEditing] = useState(null)   // { subAdmin }
  const [resetting, setResetting] = useState(null) // subAdmin
  const [busy, setBusy] = useState('')            // sub-admin id currently mutating

  const load = useCallback(async () => {
    try {
      const url = q.trim() ? `/api/admin/sub-admins?q=${encodeURIComponent(q.trim())}` : '/api/admin/sub-admins'
      const r = await fetch(url, { credentials: 'include' })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Failed to load')
      setRows(d.subAdmins || [])
    } catch (e) { toast.error(e.message) }
    finally { setLoading(false) }
  }, [q])

  useEffect(() => { setLoading(true); load() }, [load])

  async function setStatus(sub, next) {
    setBusy(sub.id)
    try {
      const r = await fetch(`/api/admin/sub-admins/${sub.id}`, {
        method: 'PATCH', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: next }),
      })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Update failed')
      toast.success(next === 'active' ? `Activated @${sub.username}` : `Suspended @${sub.username}`)
      setRows((prev) => prev.map((x) => (x.id === sub.id ? d.subAdmin : x)))
    } catch (e) { toast.error(e.message) }
    finally { setBusy('') }
  }

  async function deleteSub(sub) {
    if (!confirm(`Delete sub-admin @${sub.username}? This cannot be undone.`)) return
    setBusy(sub.id)
    try {
      const r = await fetch(`/api/admin/sub-admins/${sub.id}`, { method: 'DELETE', credentials: 'include' })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Delete failed')
      toast.success(`Deleted @${sub.username}`)
      setRows((prev) => prev.filter((x) => x.id !== sub.id))
    } catch (e) { toast.error(e.message) }
    finally { setBusy('') }
  }

  const activeCount    = rows.filter((r) => (r.status || 'active') === 'active').length
  const suspendedCount = rows.length - activeCount

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <UserCog className="h-7 w-7 text-indigo-600" /> Sub-Admins
          </h1>
          <p className="mt-1 text-sm text-slate-500 max-w-2xl">
            Trusted operators who can create sellers, upload products on their behalf, and process orders — but can&apos;t touch users, payouts, reports, or settings.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search username, name, email…"
              className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
          </div>
          <Button variant="outline" onClick={() => { setLoading(true); load() }} className="rounded-xl h-10">
            <RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh
          </Button>
          <Button onClick={() => setShowNew(true)} className="rounded-xl h-10 bg-indigo-600 hover:bg-indigo-700">
            <Plus className="h-4 w-4 mr-1.5" /> New Sub-Admin
          </Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-3 gap-3">
        <Kpi label="Total Sub-Admins" value={rows.length} icon={UserCog} color="from-indigo-500 to-purple-600" />
        <Kpi label="Active"           value={activeCount}    icon={ShieldCheck} color="from-emerald-500 to-teal-600" />
        <Kpi label="Suspended"        value={suspendedCount} icon={ShieldOff}   color="from-slate-500 to-slate-600" />
      </div>

      {/* Table */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-20 rounded-2xl bg-slate-100 animate-pulse" />)}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState onCreate={() => setShowNew(true)} />
      ) : (
        <Card className="rounded-2xl border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-[11px] uppercase tracking-widest font-semibold">
                <tr>
                  <th className="text-left px-5 py-3">Sub-Admin</th>
                  <th className="text-left px-3 py-3">Email</th>
                  <th className="text-left px-3 py-3">Status</th>
                  <th className="text-left px-3 py-3">Created</th>
                  <th className="text-right px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((sub) => {
                  const status = sub.status || 'active'
                  const isActive = status === 'active'
                  return (
                    <tr key={sub.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white grid place-items-center font-bold text-xs">
                            {(sub.name || sub.username || '?').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900">{sub.name}</div>
                            <div className="text-[11px] text-slate-500 font-mono inline-flex items-center gap-1">
                              <AtSign className="h-3 w-3" /> {sub.username}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-700">{sub.email || <span className="text-slate-400">—</span>}</td>
                      <td className="px-3 py-3">
                        <span className={cn('inline-flex items-center gap-1.5 rounded-full ring-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                            : 'bg-slate-100 text-slate-600 ring-slate-200')}>
                          {isActive ? <ShieldCheck className="h-3 w-3" /> : <ShieldOff className="h-3 w-3" />} {isActive ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-slate-500">{timeAgo(sub.createdAt)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <IconAction title="Edit profile"   icon={UserIcon}  onClick={() => setEditing({ subAdmin: sub })} />
                          <IconAction title="Reset password" icon={KeyRound}  onClick={() => setResetting(sub)} />
                          {isActive
                            ? <IconAction title="Suspend"   icon={ShieldOff} onClick={() => setStatus(sub, 'suspended')} busy={busy === sub.id} />
                            : <IconAction title="Activate"  icon={ShieldCheck} onClick={() => setStatus(sub, 'active')} busy={busy === sub.id} />}
                          <IconAction title="Delete" icon={Trash2} danger onClick={() => deleteSub(sub)} busy={busy === sub.id} />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <AnimatePresence>
        {showNew && (
          <SubAdminFormDialog
            onClose={() => setShowNew(false)}
            onSaved={(created) => { setRows((prev) => [created, ...prev]); setShowNew(false) }}
          />
        )}
        {editing?.subAdmin && (
          <SubAdminFormDialog
            subAdmin={editing.subAdmin}
            onClose={() => setEditing(null)}
            onSaved={(u) => { setRows((prev) => prev.map((x) => (x.id === u.id ? u : x))); setEditing(null) }}
          />
        )}
        {resetting && (
          <ResetPasswordDialog
            subAdmin={resetting}
            onClose={() => setResetting(null)}
            onDone={() => { toast.success('Password reset. Sub-admin has been signed out.'); setResetting(null) }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* -------------------- New / Edit dialog -------------------- */

function SubAdminFormDialog({ subAdmin, onClose, onSaved }) {
  const isEdit = !!subAdmin
  const [username, setUsername] = useState(subAdmin?.username || '')
  const [name, setName]         = useState(subAdmin?.name || '')
  const [email, setEmail]       = useState(subAdmin?.email || '')
  const [password, setPassword] = useState('')
  const [saving, setSaving]     = useState(false)

  async function submit(e) {
    e.preventDefault()
    const trimmedName = name.trim()
    const trimmedUser = username.toLowerCase().trim()
    if (!trimmedName) return toast.error('Full name is required.')
    if (!isEdit) {
      if (!/^[a-z0-9._]{3,32}$/.test(trimmedUser)) return toast.error('Username: 3-32 lowercase letters/numbers/dot/underscore.')
      if (password.length < 8) return toast.error('Password must be at least 8 characters.')
    }
    setSaving(true)
    try {
      const url  = isEdit ? `/api/admin/sub-admins/${subAdmin.id}` : '/api/admin/sub-admins'
      const method = isEdit ? 'PATCH' : 'POST'
      const body = isEdit
        ? { name: trimmedName, email: email.trim() || null }
        : { username: trimmedUser, name: trimmedName, email: email.trim() || null, password }
      const r = await fetch(url, { method, credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Save failed')
      toast.success(isEdit ? 'Sub-admin updated' : `Created @${d.subAdmin.username}`)
      onSaved(d.subAdmin)
    } catch (e) { toast.error(e.message) }
    finally { setSaving(false) }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm grid place-items-center p-4"
      onClick={onClose}>
      <motion.form onSubmit={submit} onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 12 }}
        className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl">
        <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 font-bold text-slate-900">
              <div className="h-9 w-9 rounded-xl bg-indigo-100 grid place-items-center"><UserCog className="h-5 w-5 text-indigo-700" /></div>
              {isEdit ? 'Edit Sub-Admin' : 'New Sub-Admin'}
            </div>
            {isEdit && <div className="text-xs text-slate-500 mt-1">@{subAdmin.username}</div>}
          </div>
          <button type="button" onClick={onClose} className="h-8 w-8 rounded-full grid place-items-center hover:bg-slate-100 text-slate-500"><X className="h-4 w-4" /></button>
        </div>

        <div className="p-6 space-y-4">
          <Field label="Full name" required>
            <input required value={name} onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="h-11 w-full px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
          </Field>
          {!isEdit && (
            <Field label="Username" required hint="3-32 chars, lowercase. Used to sign in at /admin/login.">
              <input required value={username}
                onChange={(e) => setUsername(e.target.value.replace(/[^a-z0-9._]/gi, '').toLowerCase())}
                placeholder="priya.sharma"
                className="h-11 w-full px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
            </Field>
          )}
          <Field label="Email (optional)" hint="For notifications only. Not required to sign in.">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="priya@procur.in"
              className="h-11 w-full px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
          </Field>
          {!isEdit && (
            <Field label="Temporary password" required hint="≥ 8 characters. Ask them to change it after first login.">
              <input required type="text" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Strong password"
                className="h-11 w-full px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
            </Field>
          )}
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed">
            <div className="font-semibold inline-flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5" /> What sub-admins can do</div>
            <ul className="mt-1 list-disc list-inside space-y-0.5">
              <li>Create sellers and upload/edit their products</li>
              <li>Process orders and assign logistics</li>
              <li>Reply to support tickets</li>
            </ul>
            <div className="mt-1 opacity-80">They cannot access users, reports, marketing, audit log, sub-admins, or settings.</div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50 rounded-b-3xl">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
          <Button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 hover:bg-indigo-700 min-w-[160px]">
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
            {isEdit ? 'Save changes' : 'Create Sub-Admin'}
          </Button>
        </div>
      </motion.form>
    </motion.div>
  )
}

/* -------------------- Reset password dialog -------------------- */

function ResetPasswordDialog({ subAdmin, onClose, onDone }) {
  const [pw, setPw] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  function generate() {
    // Simple 12-char random password with mixed cases + digits.
    const alpha = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let out = ''
    for (let i = 0; i < 12; i++) out += alpha[Math.floor(Math.random() * alpha.length)]
    setPw(out + '@1')
  }

  async function submit(e) {
    e.preventDefault()
    if (pw.length < 8) return toast.error('Password must be at least 8 characters.')
    setBusy(true)
    try {
      const r = await fetch(`/api/admin/sub-admins/${subAdmin.id}`, {
        method: 'PATCH', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      })
      const d = await r.json()
      if (!r.ok || !d.ok) throw new Error(d.error || 'Reset failed')
      onDone(d.subAdmin)
    } catch (e) { toast.error(e.message) }
    finally { setBusy(false) }
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm grid place-items-center p-4"
      onClick={onClose}>
      <motion.form onSubmit={submit} onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.95, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 12 }}
        className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl">
        <div className="p-6 border-b border-slate-100 flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-2 font-bold text-slate-900">
            <div className="h-9 w-9 rounded-xl bg-amber-100 grid place-items-center"><KeyRound className="h-5 w-5 text-amber-700" /></div>
            Reset Password
          </div>
          <button type="button" onClick={onClose} className="h-8 w-8 rounded-full grid place-items-center hover:bg-slate-100 text-slate-500"><X className="h-4 w-4" /></button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Set a new temporary password for <b>@{subAdmin.username}</b>. Their existing sessions will be revoked, so they&apos;ll need to sign in again with the new password.
          </p>
          <div className="flex items-center gap-2">
            <input required type="text" value={pw} onChange={(e) => setPw(e.target.value)}
              placeholder="New password"
              className="h-11 flex-1 px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100" />
            <Button type="button" variant="outline" onClick={generate} className="rounded-xl h-11">Generate</Button>
          </div>
          {pw && (
            <Button type="button" variant="outline" size="sm"
              onClick={async () => { try { await navigator.clipboard.writeText(pw); setCopied(true); setTimeout(() => setCopied(false), 1200) } catch {} }}
              className="rounded-lg">
              {copied ? <><CheckCircle2 className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> Copied</> : <><Copy className="h-3.5 w-3.5 mr-1.5" /> Copy password</>}
            </Button>
          )}
        </div>

        <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50 rounded-b-3xl">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
          <Button type="submit" disabled={busy || pw.length < 8} className="rounded-xl bg-amber-600 hover:bg-amber-700 min-w-[160px]">
            {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <KeyRound className="h-4 w-4 mr-2" />}
            Reset Password
          </Button>
        </div>
      </motion.form>
    </motion.div>
  )
}

/* -------------------- small helpers -------------------- */

function Field({ label, required, hint, children }) {
  return (
    <label className="block">
      <div className="text-xs uppercase tracking-widest font-bold text-slate-600 mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </div>
      {children}
      {hint && <div className="mt-1 text-[11px] text-slate-500">{hint}</div>}
    </label>
  )
}

function Kpi({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-3 hover:shadow-md transition">
      <div className={cn('h-11 w-11 rounded-xl bg-gradient-to-br grid place-items-center shrink-0 text-white shadow-sm', color)}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{label}</div>
        <div className="font-bold text-slate-900 text-xl">{value}</div>
      </div>
    </div>
  )
}

function IconAction({ title, icon: Icon, onClick, busy, danger }) {
  return (
    <button type="button" title={title} disabled={busy} onClick={onClick}
      className={cn('h-8 w-8 rounded-lg grid place-items-center transition',
        danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900',
        busy && 'opacity-50 cursor-wait')}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
    </button>
  )
}

function EmptyState({ onCreate }) {
  return (
    <Card className="rounded-2xl border-dashed border-slate-300 bg-slate-50/60">
      <CardContent className="p-12 text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-white border border-slate-200 grid place-items-center shadow-sm">
          <UserCog className="h-7 w-7 text-slate-400" />
        </div>
        <h3 className="mt-4 text-lg font-bold text-slate-900">No sub-admins yet</h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Add trusted teammates so they can help you onboard sellers, upload products, and process orders — without giving them full super-admin access.
        </p>
        <Button onClick={onCreate} className="mt-5 rounded-xl bg-indigo-600 hover:bg-indigo-700">
          <Plus className="h-4 w-4 mr-1.5" /> Create your first Sub-Admin
        </Button>
      </CardContent>
    </Card>
  )
}
