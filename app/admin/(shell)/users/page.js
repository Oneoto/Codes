'use client'

import { useEffect, useMemo, useState } from 'react'
import { Users, Search, RefreshCw, Ban, CheckCircle2, Store, ShoppingBag, Shield, Mail, Phone, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const ROLES = [
  { k: 'all',          l: 'All'          },
  { k: 'retailer',     l: 'Retailers'    },
  { k: 'manufacturer', l: 'Manufacturers'},
  { k: 'admin',        l: 'Admins'       },
]

export default function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [role, setRole] = useState('all')
  const [busy, setBusy] = useState('')

  async function load() {
    setLoading(true)
    try {
      const p = new URLSearchParams()
      if (role !== 'all') p.set('role', role)
      if (q) p.set('q', q)
      const res = await fetch('/api/admin/users?' + p.toString(), { credentials: 'include' })
      const d = await res.json()
      if (d.ok) setUsers(d.users)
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
      if (d.ok) setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, status: newStatus } : x)))
    } finally { setBusy('') }
  }

  const counts = useMemo(() => users.reduce((acc, u) => { acc[u.role] = (acc[u.role]||0)+1; return acc }, {}), [users])

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Users className="h-6 w-6 text-indigo-600" /> User Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">Manage all retailers, manufacturers, and admin accounts.</p>
        </div>
        <Button variant="outline" onClick={load} className="rounded-xl h-10"><RefreshCw className={cn('h-4 w-4 mr-1.5', loading && 'animate-spin')} /> Refresh</Button>
      </div>

      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {ROLES.map((f) => (
            <button key={f.k} onClick={() => setRole(f.k)}
              className={cn('shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                role === f.k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
              {f.l}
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
            <tr><th className="text-left px-4 py-3">User</th><th className="text-left py-3">Role</th><th className="text-left py-3">Contact</th><th className="text-left py-3">Business</th><th className="text-left py-3">Joined</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{u.name || u.username || '—'}</div>
                  <div className="text-[11px] text-slate-500 font-mono truncate max-w-[220px]">{u.email || u.username}</div>
                </td>
                <td className="py-3"><RoleBadge role={u.role} /></td>
                <td className="py-3">
                  <div className="text-xs text-slate-600 inline-flex items-center gap-1"><Mail className="h-3 w-3 text-slate-400" /> {u.email || '—'}</div>
                  {u.mobile && <div className="text-xs text-slate-600 inline-flex items-center gap-1 mt-0.5"><Phone className="h-3 w-3 text-slate-400" /> {u.mobile}</div>}
                </td>
                <td className="py-3 text-xs text-slate-600 truncate max-w-[160px]">{u.businessName || '—'}</td>
                <td className="py-3 text-xs text-slate-500">{u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</td>
                <td className="py-3 pr-4 text-right">
                  {u.role === 'admin' ? (
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest">Protected</span>
                  ) : (
                    <Button variant={u.status === 'suspended' ? 'outline' : 'outline'} size="sm" disabled={busy === u.id}
                      onClick={() => toggleStatus(u)}
                      className={cn('rounded-lg h-8 text-xs',
                        u.status === 'suspended' ? 'text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                                                 : 'text-red-700 border-red-200 hover:bg-red-50')}>
                      {busy === u.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> :
                        u.status === 'suspended' ? <><CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Re-activate</> :
                                                    <><Ban className="h-3.5 w-3.5 mr-1" /> Suspend</>}
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && !loading && (
              <tr><td colSpan={6} className="py-12 text-center text-sm text-slate-500">No users match this filter.</td></tr>
            )}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}

function RoleBadge({ role }) {
  const cfg = {
    retailer:     { icon: ShoppingBag, tone: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
    manufacturer: { icon: Store,       tone: 'bg-blue-50 text-blue-700 border-blue-100' },
    admin:        { icon: Shield,      tone: 'bg-purple-50 text-purple-700 border-purple-100' },
  }[role] || { icon: Users, tone: 'bg-slate-100 text-slate-700 border-slate-200' }
  const Icon = cfg.icon
  return <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', cfg.tone)}><Icon className="h-3 w-3" /> {role}</span>
}
