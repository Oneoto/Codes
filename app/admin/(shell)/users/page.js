'use client'

/**
 * Super Admin — User Management
 * -----------------------------
 * • Filter/search/list users across roles.
 * • Create a new manufacturer or retailer (email + password + role only —
 *   the user then completes their own profile after first login).
 * • Slide-in detail drawer per user: KPIs, products (mfr), orders (both).
 * • Row actions: Suspend/Activate, Reset password.
 */
import { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users, Search, RefreshCw, Ban, CheckCircle2, Store, ShoppingBag, Shield, Mail, Phone,
  Loader2, Plus, KeyRound, X, Eye, EyeOff, AlertCircle, Package, ClipboardList, ExternalLink,
  UserPlus, IndianRupee, TrendingUp, Trash2, AlertTriangle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const ROLES = [
  { k: 'all',          l: 'All'           },
  { k: 'retailer',     l: 'Retailers'     },
  { k: 'manufacturer', l: 'Manufacturers' },
  { k: 'admin',        l: 'Admins'        },
]
const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [role, setRole] = useState('all')
  const [busy, setBusy] = useState('')
  const [flash, setFlash] = useState({ type: '', msg: '' })

  const [openAdd, setOpenAdd] = useState(false)
  const [openReset, setOpenReset] = useState(null)   // user object
  const [openDetail, setOpenDetail] = useState(null) // user object
  const [openDelete, setOpenDelete] = useState(null) // user object

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (role !== 'all') p.set('role', role)
      if (q) p.set('q', q)
      const res = await fetch('/api/admin/users?' + p.toString(), { credentials: 'include' })
      const d = await res.json(); if (d.ok) setUsers(d.users)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [role])

  async function toggleStatus(u) {
    setBusy(u.id)
    try {
      const newStatus = u.status === 'suspended' ? 'active' : 'suspended'
      const res = await fetch(`/api/admin/users/${u.id}/status`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      const d = await res.json()
      if (d.ok) {
        setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, status: newStatus } : x)))
        setFlash({ type: 'success', msg: `${u.name || u.email} ${newStatus === 'suspended' ? 'suspended' : 're-activated'}.` })
      } else { setFlash({ type: 'error', msg: d.error || 'Failed' }) }
    } finally { setBusy('') }
  }

  const counts = useMemo(() => users.reduce((acc, u) => { acc[u.role] = (acc[u.role] || 0) + 1; return acc }, {}), [users])

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Users className="h-6 w-6 text-indigo-600" /> User Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">Onboard retailers &amp; manufacturers, manage their access.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={load} className="rounded-xl h-10"><RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /></Button>
          <Button onClick={() => setOpenAdd(true)} className="rounded-xl h-10 bg-indigo-600 hover:bg-indigo-700">
            <UserPlus className="h-4 w-4 mr-1.5" /> Add User
          </Button>
        </div>
      </div>

      <Flash flash={flash} onClose={() => setFlash({ type: '', msg: '' })} />

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {ROLES.map((f) => (
            <button key={f.k} onClick={() => setRole(f.k)}
              className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                role === f.k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
              {f.l} <span className="ml-1 opacity-70">({counts[f.k === 'all' ? undefined : f.k] || (f.k === 'all' ? users.length : 0)})</span>
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); load() }} className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Email, name, mobile, business…"
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
        </form>
      </div>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold bg-slate-50 border-b border-slate-200">
            <tr><th className="text-left px-4 py-3">User</th><th className="text-left py-3">Role</th><th className="text-left py-3">Contact</th><th className="text-left py-3">Business</th><th className="text-center py-3">Status</th><th className="text-left py-3">Joined</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => u.role !== 'admin' && setOpenDetail(u)}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900 inline-flex items-center gap-1.5">
                    {u.name || u.username || '—'}
                    {u.role !== 'admin' && !u.onboardingCompleted && <span className="inline-block rounded-full bg-amber-100 text-amber-700 border border-amber-200 px-1.5 text-[9px] font-bold uppercase">Setup pending</span>}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono truncate max-w-[220px]">{u.email || u.username}</div>
                </td>
                <td className="py-3"><RoleBadge role={u.role} /></td>
                <td className="py-3">
                  <div className="text-xs text-slate-600 inline-flex items-center gap-1"><Mail className="h-3 w-3 text-slate-400" /> {u.email || '—'}</div>
                  {u.mobile && <div className="text-xs text-slate-600 inline-flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3 text-slate-400" /> {u.mobile}</div>}
                </td>
                <td className="py-3 text-xs text-slate-600 truncate max-w-[160px]">{u.businessName || '—'}</td>
                <td className="py-3 text-center">
                  <StatusBadge status={u.status} />
                </td>
                <td className="py-3 text-xs text-slate-500">{u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
                <td className="py-3 pr-4 text-right" onClick={(e) => e.stopPropagation()}>
                  {u.role === 'admin' ? (
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest">Protected</span>
                  ) : (
                    <div className="inline-flex items-center gap-1">
                      <Button variant="outline" size="sm" onClick={() => setOpenReset(u)} className="rounded-lg h-8 text-xs" title="Reset password">
                        <KeyRound className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="outline" size="sm" disabled={busy === u.id}
                        onClick={() => toggleStatus(u)}
                        className={cn('rounded-lg h-8 text-xs',
                          u.status === 'suspended' ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                                   : 'text-red-700 border-red-200 hover:bg-red-50')}>
                        {busy === u.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> :
                          u.status === 'suspended' ? <><CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Activate</> :
                                                      <><Ban className="h-3.5 w-3.5 mr-1" /> Suspend</>}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setOpenDelete(u)}
                        className="rounded-lg h-8 text-xs text-red-700 border-red-200 hover:bg-red-50" title="Delete user">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && !loading && (
              <tr><td colSpan={7} className="py-12 text-center text-sm text-slate-500">No users match this filter.</td></tr>
            )}
          </tbody>
        </table>
      </CardContent></Card>

      <AddUserModal open={openAdd} onClose={() => setOpenAdd(false)}
        onCreated={(u) => { setFlash({ type: 'success', msg: `${u.email} created. They will complete their profile after first login.` }); setOpenAdd(false); load() }} />
      <ResetPasswordModal user={openReset} onClose={() => setOpenReset(null)}
        onDone={() => { setFlash({ type: 'success', msg: 'Password reset successfully.' }); setOpenReset(null) }} />
      <DeleteUserModal user={openDelete} onClose={() => setOpenDelete(null)}
        onDone={(summary) => {
          const parts = [`${openDelete?.name || openDelete?.email} deleted.`]
          if (summary?.productsUnpublished) parts.push(`${summary.productsUnpublished} product(s) unpublished.`)
          if (summary?.ordersKept) parts.push(`${summary.ordersKept} order record(s) retained for audit.`)
          setFlash({ type: 'success', msg: parts.join(' ') })
          setOpenDelete(null); load()
        }} />
      <UserDetailDrawer user={openDetail} onClose={() => setOpenDetail(null)} />
    </div>
  )
}

/* ---------------- badges ---------------- */

function RoleBadge({ role }) {
  const cfg = {
    retailer:     { icon: ShoppingBag, tone: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
    manufacturer: { icon: Store,       tone: 'bg-blue-50 text-blue-700 border-blue-100' },
    admin:        { icon: Shield,      tone: 'bg-purple-50 text-purple-700 border-purple-100' },
  }[role] || { icon: Users, tone: 'bg-slate-100 text-slate-700 border-slate-200' }
  const Icon = cfg.icon
  return <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', cfg.tone)}><Icon className="h-3 w-3" /> {role}</span>
}
function StatusBadge({ status }) {
  const isSuspended = status === 'suspended'
  return <span className={cn('inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
    isSuspended ? 'bg-red-50 text-red-700 border-red-100' : 'bg-emerald-50 text-emerald-700 border-emerald-100')}>
    {isSuspended ? 'Suspended' : 'Active'}
  </span>
}

/* ---------------- Flash ---------------- */

function Flash({ flash, onClose }) {
  if (!flash.msg) return null
  return (
    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
      className={cn('inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
        flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800')}>
      {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
      <span className="flex-1">{flash.msg}</span>
      <button onClick={onClose} className="opacity-50 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
    </motion.div>
  )
}

/* ---------------- Add User Modal ---------------- */

function AddUserModal({ open, onClose, onCreated }) {
  const [role, setRole] = useState('manufacturer')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { if (open) { setEmail(''); setName(''); setPassword(''); setError(''); setRole('manufacturer') } }, [open])

  async function submit(e) {
    e.preventDefault(); setSaving(true); setError('')
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, password, role }),
      })
      const d = await res.json()
      if (!d.ok) { setError(d.error || 'Failed'); return }
      onCreated?.(d.user)
    } finally { setSaving(false) }
  }

  return (
    <ModalShell open={open} onClose={onClose} title="Add User" subtitle="Create the account — the user completes their profile after first login.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Role</label>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {[
              { k: 'manufacturer', l: 'Manufacturer', icon: Store,       tone: 'blue' },
              { k: 'retailer',     l: 'Retailer',     icon: ShoppingBag, tone: 'emerald' },
            ].map((r) => {
              const active = role === r.k, Icon = r.icon
              return (
                <button type="button" key={r.k} onClick={() => setRole(r.k)}
                  className={cn('flex items-center gap-2 rounded-xl border-2 p-3 text-left transition',
                    active ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-300')}>
                  <div className={cn('h-9 w-9 rounded-lg grid place-items-center shrink-0',
                    active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500')}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 text-sm">{r.l}</div>
                    <div className="text-[11px] text-slate-500">{r.k === 'manufacturer' ? 'Lists products' : 'Places orders'}</div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
        <Field label="Email Address" value={email} onChange={setEmail} type="email" placeholder="e.g. newuser@example.com" required />
        <Field label="Display Name (optional)" value={name} onChange={setName} placeholder="e.g. Ravi Kumar" />
        <div>
          <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Temporary Password</label>
          <div className="mt-1 relative">
            <input type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters" required minLength={6}
              className="w-full h-11 pl-3 pr-10 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
            <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-1 text-[10px] text-slate-400">Share this password with the user securely — they can change it after login.</div>
        </div>
        {error && <div className="inline-flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 text-red-800 px-3 py-2 text-xs"><AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> {error}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
          <Button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 hover:bg-indigo-700">
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />} Create User
          </Button>
        </div>
      </form>
    </ModalShell>
  )
}

/* ---------------- Reset Password Modal ---------------- */

function ResetPasswordModal({ user, onClose, onDone }) {
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (user) { setPassword(''); setError('') } }, [user])
  if (!user) return null

  async function submit(e) {
    e.preventDefault(); setSaving(true); setError('')
    try {
      const res = await fetch(`/api/admin/users/${user.id}/reset-password`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const d = await res.json()
      if (!d.ok) { setError(d.error || 'Failed'); return }
      onDone?.()
    } finally { setSaving(false) }
  }

  return (
    <ModalShell open={!!user} onClose={onClose} title="Reset Password"
      subtitle={<>Set a new password for <span className="font-semibold text-slate-900">{user.name || user.email}</span>.</>}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">New Password</label>
          <div className="mt-1 relative">
            <input type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)}
              placeholder="Min 6 characters" required minLength={6} autoFocus
              className="w-full h-11 pl-3 pr-10 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-amber-500 focus:ring-4 focus:ring-amber-100" />
            <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700">
              {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3 py-2 inline-flex items-start gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>The user will need to sign in with this new password immediately. Share it securely.</span>
        </div>
        {error && <div className="inline-flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 text-red-800 px-3 py-2 text-xs"><AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> {error}</div>}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
          <Button type="submit" disabled={saving} className="rounded-xl bg-amber-600 hover:bg-amber-700">
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <KeyRound className="h-4 w-4 mr-2" />} Reset Password
          </Button>
        </div>
      </form>
    </ModalShell>
  )
}

/* ---------------- Delete User Modal (type-to-confirm) ---------------- */

function DeleteUserModal({ user, onClose, onDone }) {
  const [confirmText, setConfirmText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (user) { setConfirmText(''); setError('') } }, [user])
  if (!user) return null

  const expected = 'DELETE'
  const canDelete = confirmText.trim().toUpperCase() === expected

  async function submit(e) {
    e.preventDefault()
    if (!canDelete) return
    setSaving(true); setError('')
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, { method: 'DELETE', credentials: 'include' })
      const d = await res.json()
      if (!d.ok) { setError(d.error || 'Failed'); return }
      onDone?.(d.summary)
    } finally { setSaving(false) }
  }

  return (
    <ModalShell open={!!user} onClose={onClose} title="Delete User"
      subtitle={<>Permanently delete <span className="font-semibold text-slate-900">{user.name || user.email}</span>?</>}>
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs px-3 py-2.5 flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold">This action is irreversible.</div>
            <ul className="mt-1 list-disc list-inside space-y-0.5">
              {user.role === 'manufacturer' ? (
                <>
                  <li>All their listed products will be <strong>unpublished</strong> immediately.</li>
                  <li>Historical sub-orders remain in the system for audit and payout records.</li>
                </>
              ) : (
                <>
                  <li>Their past orders will be retained for invoice &amp; audit trail.</li>
                  <li>They will no longer be able to sign in.</li>
                </>
              )}
              <li>The email address will be freed so it can be re-added later.</li>
            </ul>
          </div>
        </div>

        <div>
          <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">
            Type <span className="font-mono text-red-700 bg-red-50 px-1 rounded">DELETE</span> to confirm
          </label>
          <input value={confirmText} onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE" autoFocus autoComplete="off"
            className="mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm font-mono focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-100" />
        </div>

        {error && <div className="inline-flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 text-red-800 px-3 py-2 text-xs"><AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> {error}</div>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} className="rounded-xl">Cancel</Button>
          <Button type="submit" disabled={!canDelete || saving}
            className={cn('rounded-xl', canDelete ? 'bg-red-600 hover:bg-red-700' : 'bg-slate-300 cursor-not-allowed')}>
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />} Delete User
          </Button>
        </div>
      </form>
    </ModalShell>
  )
}

/* ---------------- Detail Drawer (slides in from right) ---------------- */

function UserDetailDrawer({ user, onClose }) {
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user) { setDetail(null); return }
    setLoading(true); setDetail(null)
    fetch(`/api/admin/users/${user.id}/detail`, { credentials: 'include' })
      .then((r) => r.json()).then((d) => { if (d.ok) setDetail(d) })
      .finally(() => setLoading(false))
  }, [user])

  return (
    <AnimatePresence>
      {user && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose} className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm" />
          <motion.div initial={{ x: 480 }} animate={{ x: 0 }} exit={{ x: 480 }} transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="fixed right-0 top-0 z-50 h-full w-full max-w-xl bg-white shadow-2xl overflow-y-auto">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-100 p-5 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="font-bold text-slate-900 truncate max-w-[280px]">{user.name || user.email}</div>
                  <RoleBadge role={user.role} />
                  <StatusBadge status={user.status} />
                </div>
                <div className="mt-0.5 text-xs text-slate-500 font-mono">{user.email}</div>
              </div>
              <button onClick={onClose} className="h-9 w-9 rounded-lg hover:bg-slate-100 grid place-items-center text-slate-500">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {loading || !detail ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-20 rounded-xl bg-slate-100 animate-pulse" />)}
                </div>
              ) : (
                <>
                  {/* KPIs */}
                  <div className="grid grid-cols-3 gap-2">
                    {user.role === 'manufacturer' ? (
                      <>
                        <Stat icon={Package}     label="Products"  value={detail.stats.productsTotal} />
                        <Stat icon={ClipboardList} label="Sub-orders" value={detail.stats.ordersTotal} />
                        <Stat icon={IndianRupee} label="Payout Earned" value={currency(detail.stats.revenue)} />
                      </>
                    ) : (
                      <>
                        <Stat icon={ClipboardList} label="Orders"    value={detail.stats.ordersTotal} />
                        <Stat icon={CheckCircle2}  label="Delivered" value={detail.stats.delivered} />
                        <Stat icon={IndianRupee}   label="Spent"     value={currency(detail.stats.spend)} />
                      </>
                    )}
                  </div>

                  {/* Profile block */}
                  <Card className="rounded-xl border-slate-200"><CardContent className="p-4 text-sm">
                    <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-2">Profile</div>
                    <ProfileRow label="Business Name" value={detail.user.businessName} />
                    <ProfileRow label="Mobile"        value={detail.user.mobile ? `+91 ${detail.user.mobile}` : null} />
                    <ProfileRow label="GSTIN"         value={detail.user.gstin} />
                    <ProfileRow label="Address"       value={detail.user.address?.city || detail.user.address?.line1} />
                    <ProfileRow label="Onboarding"    value={detail.user.onboardingCompleted ? '✅ Completed' : '⚠️ Pending'} />
                    <ProfileRow label="Joined"        value={new Date(detail.user.createdAt).toLocaleString('en-IN')} />
                  </CardContent></Card>

                  {/* Products (manufacturer) */}
                  {user.role === 'manufacturer' && (
                    <Section title={`Products (${detail.products.length})`} icon={Package}>
                      {detail.products.length === 0 ? (
                        <Empty text="No products listed yet." />
                      ) : (
                        <div className="rounded-xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
                          {detail.products.slice(0, 20).map((p) => (
                            <div key={p.id} className="p-3 flex items-center gap-3">
                              <div className="h-10 w-10 rounded-lg bg-slate-100 grid place-items-center overflow-hidden shrink-0">
                                {p.images?.[0]
                                  // eslint-disable-next-line @next/next/no-img-element
                                  ? <img src={p.images[0]} alt="" className="h-full w-full object-cover" />
                                  : <Package className="h-4 w-4 text-slate-400" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="font-semibold text-slate-900 text-sm truncate">{p.name}</div>
                                <div className="text-[11px] font-mono text-slate-500">{p.sku} · {p.category}</div>
                              </div>
                              <div className="text-right text-xs">
                                <div className="font-bold text-slate-900">{currency(p.basePrice)}</div>
                                <div className="text-emerald-700">Payout {currency(p.payoutPrice)}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </Section>
                  )}

                  {/* Orders */}
                  <Section title={
                    user.role === 'manufacturer' ? `Received Orders (${detail.sellerOrders?.length || 0})` : `Placed Orders (${detail.orders?.length || 0})`
                  } icon={ClipboardList}>
                    {user.role === 'manufacturer' ? (
                      (detail.sellerOrders?.length ?? 0) === 0 ? <Empty text="No orders received yet." /> :
                      <OrderList items={detail.sellerOrders} kind="mfr" />
                    ) : (
                      (detail.orders?.length ?? 0) === 0 ? <Empty text="No orders placed yet." /> :
                      <OrderList items={detail.orders} kind="ret" />
                    )}
                  </Section>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function ProfileRow({ label, value }) {
  return (
    <div className="flex items-baseline justify-between py-1 border-t border-slate-50 first:border-0">
      <span className="text-[11px] uppercase tracking-widest text-slate-500 font-semibold">{label}</span>
      <span className="text-xs text-slate-900 text-right max-w-[220px] truncate">{value || <span className="text-slate-400">—</span>}</span>
    </div>
  )
}
function Section({ title, icon: Icon, children }) {
  return (
    <div>
      <div className="text-sm font-bold text-slate-900 mb-2 inline-flex items-center gap-1.5"><Icon className="h-4 w-4 text-slate-500" /> {title}</div>
      {children}
    </div>
  )
}
function Empty({ text }) {
  return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-6 text-center text-xs text-slate-500">{text}</div>
}
function OrderList({ items, kind }) {
  return (
    <div className="rounded-xl border border-slate-100 divide-y divide-slate-100 overflow-hidden">
      {items.slice(0, 20).map((o) => (
        <div key={o.id} className="p-3 flex items-center gap-3 text-sm">
          <div className="flex-1 min-w-0">
            <div className="font-mono text-xs text-slate-900">{o.orderNumber || o.sellerOrderNumber}</div>
            <div className="text-[11px] text-slate-500">
              {kind === 'mfr' ? o.retailerCode : ''} · {o.itemCount} pairs · <StatusPill status={o.status} />
              <span className="ml-1 text-slate-400">· {new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="font-bold text-slate-900">{'₹' + Number(kind === 'mfr' ? o.subtotal : o.total || 0).toLocaleString('en-IN')}</div>
            {kind === 'mfr' && <div className="text-[10px] text-slate-500">Retailer paid {'₹' + Number(o.retailerSubtotal || 0).toLocaleString('en-IN')}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}
function StatusPill({ status }) {
  const tone = {
    placed: 'text-blue-600', accepted: 'text-indigo-600', ready_for_dispatch: 'text-amber-600',
    dispatched: 'text-violet-600', delivered: 'text-emerald-600', rejected: 'text-red-600',
    shipped: 'text-violet-600', cancelled: 'text-red-600',
  }[status] || 'text-slate-500'
  return <span className={cn('font-semibold uppercase text-[10px] tracking-wider', tone)}>{(status || '').replace(/_/g, ' ')}</span>
}
function Stat({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-center">
      <Icon className="h-4 w-4 text-slate-500 mx-auto" />
      <div className="mt-1 text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
      <div className="font-bold text-slate-900 mt-0.5 text-sm truncate">{value}</div>
    </div>
  )
}

/* ---------------- shared modal shell ---------------- */

function ModalShell({ open, onClose, title, subtitle, children }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm grid place-items-center p-4"
          onClick={onClose}>
          <motion.div initial={{ scale: 0.95, y: 8 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 8 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <div className="text-lg font-bold text-slate-900">{title}</div>
                <div className="text-xs text-slate-500 mt-0.5">{subtitle}</div>
              </div>
              <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-slate-100 grid place-items-center text-slate-500"><X className="h-4 w-4" /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Field({ label, value, onChange, placeholder, type = 'text', required }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} required={required}
        className="mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
    </div>
  )
}
