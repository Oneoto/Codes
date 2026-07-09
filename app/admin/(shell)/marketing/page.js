'use client'

import { useEffect, useState } from 'react'
import { Megaphone, Plus, Loader2, RefreshCw, ToggleLeft, ToggleRight, Trash2, Percent, IndianRupee, X, CheckCircle2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const EMPTY = { code: '', kind: 'flat', value: '', minOrder: '', maxDiscount: '', validTo: '', usageLimit: '', description: '' }

export default function AdminMarketing() {
  const [promos, setPromos] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/marketing/promos', { credentials: 'include' })
      const d = await res.json(); if (d.ok) setPromos(d.promos)
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function submit(e) {
    e.preventDefault(); setSaving(true); setFlash({ type: '', msg: '' })
    try {
      const res = await fetch('/api/admin/marketing/promos', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const d = await res.json()
      if (!d.ok) { setFlash({ type: 'error', msg: d.error }); return }
      setFlash({ type: 'success', msg: `Promo ${d.promo.code} created.` })
      setForm(EMPTY); setShowForm(false); load()
    } finally { setSaving(false) }
  }

  async function toggle(p) {
    const res = await fetch(`/api/admin/marketing/promos/${p.id}/toggle`, { method: 'POST', credentials: 'include' })
    const d = await res.json()
    if (d.ok) setPromos((prev) => prev.map((x) => (x.id === p.id ? d.promo : x)))
  }
  async function del(p) {
    if (!confirm(`Delete promo code ${p.code}?`)) return
    const res = await fetch(`/api/admin/marketing/promos/${p.id}`, { method: 'DELETE', credentials: 'include' })
    const d = await res.json(); if (d.ok) setPromos((prev) => prev.filter((x) => x.id !== p.id))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-pink-600" /> Marketing
          </h1>
          <p className="mt-1 text-sm text-slate-500">Create and toggle promo codes for retailers.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={load} className="rounded-xl h-10"><RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /></Button>
          <Button onClick={() => setShowForm((v) => !v)} className="rounded-xl h-10 bg-pink-600 hover:bg-pink-700">
            {showForm ? <X className="h-4 w-4 mr-1.5" /> : <Plus className="h-4 w-4 mr-1.5" />} {showForm ? 'Cancel' : 'New Promo'}
          </Button>
        </div>
      </div>

      {flash.msg && (
        <div className={cn('inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
          flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800')}>
          {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
          {flash.msg}
        </div>
      )}

      {showForm && (
        <Card className="rounded-2xl border-pink-200 bg-pink-50/30"><CardContent className="p-6">
          <form onSubmit={submit} className="grid md:grid-cols-2 gap-4">
            <Input label="Code" value={form.code} onChange={(v) => setForm({ ...form, code: v.toUpperCase() })} placeholder="e.g. WELCOME10" mono />
            <div>
              <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Discount Type</label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {['flat','percent'].map((k) => (
                  <button type="button" key={k} onClick={() => setForm({ ...form, kind: k })}
                    className={cn('h-11 rounded-xl border px-3 text-sm font-semibold transition inline-flex items-center justify-center gap-1.5',
                      form.kind === k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700')}>
                    {k === 'flat' ? <IndianRupee className="h-3.5 w-3.5" /> : <Percent className="h-3.5 w-3.5" />} {k}
                  </button>
                ))}
              </div>
            </div>
            <Input label={`Value (${form.kind === 'flat' ? '₹' : '%'})`} value={form.value} onChange={(v) => setForm({ ...form, value: v })} type="number" placeholder={form.kind === 'flat' ? '50' : '10'} />
            <Input label="Min Order (₹)" value={form.minOrder} onChange={(v) => setForm({ ...form, minOrder: v })} type="number" placeholder="0" />
            <Input label="Max Discount (₹, 0=none)" value={form.maxDiscount} onChange={(v) => setForm({ ...form, maxDiscount: v })} type="number" placeholder="0" />
            <Input label="Usage Limit (0=unlimited)" value={form.usageLimit} onChange={(v) => setForm({ ...form, usageLimit: v })} type="number" placeholder="0" />
            <Input label="Valid To (optional)" value={form.validTo} onChange={(v) => setForm({ ...form, validTo: v })} type="date" />
            <div className="md:col-span-2">
              <Input label="Description (optional)" value={form.description} onChange={(v) => setForm({ ...form, description: v })} placeholder="Shown on checkout page" />
            </div>
            <div className="md:col-span-2 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => { setForm(EMPTY); setShowForm(false) }} className="rounded-xl">Cancel</Button>
              <Button disabled={saving} type="submit" className="rounded-xl bg-pink-600 hover:bg-pink-700">
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />} Create Promo
              </Button>
            </div>
          </form>
        </CardContent></Card>
      )}

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-[10px] uppercase tracking-widest text-slate-500 font-bold bg-slate-50 border-b border-slate-200">
            <tr><th className="text-left px-4 py-3">Code</th><th className="text-left py-3">Discount</th><th className="text-left py-3">Min Order</th><th className="text-left py-3">Usage</th><th className="text-left py-3">Valid Till</th><th className="text-center py-3">Active</th><th className="text-right px-4 py-3">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {promos.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <div className="font-mono font-bold text-slate-900">{p.code}</div>
                  {p.description && <div className="text-[11px] text-slate-500 truncate max-w-[200px]">{p.description}</div>}
                </td>
                <td className="py-3 font-semibold text-emerald-700">
                  {p.kind === 'percent' ? `${p.value}% off` : `₹${p.value} off`}
                </td>
                <td className="py-3 text-xs text-slate-600">{p.minOrder ? '₹' + p.minOrder : '—'}</td>
                <td className="py-3 text-xs text-slate-600">{p.usedCount || 0}{p.usageLimit ? '/' + p.usageLimit : ''}</td>
                <td className="py-3 text-xs text-slate-500">{p.validTo ? new Date(p.validTo).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'No expiry'}</td>
                <td className="py-3 text-center">
                  <button onClick={() => toggle(p)} className="inline-flex items-center">
                    {p.active ? <ToggleRight className="h-6 w-6 text-emerald-600" /> : <ToggleLeft className="h-6 w-6 text-slate-300" />}
                  </button>
                </td>
                <td className="py-3 pr-4 text-right">
                  <Button variant="outline" size="sm" onClick={() => del(p)} className="rounded-lg h-8 text-xs text-red-700 border-red-200 hover:bg-red-50">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
            {promos.length === 0 && !loading && (
              <tr><td colSpan={7} className="py-12 text-center text-sm text-slate-500">No promo codes yet. Create your first one above.</td></tr>
            )}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}

function Input({ label, value, onChange, placeholder, type = 'text', mono }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className={cn('mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-pink-500 focus:ring-4 focus:ring-pink-100', mono && 'font-mono')} />
    </div>
  )
}
