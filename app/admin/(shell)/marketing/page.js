'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Megaphone, Plus, Loader2, RefreshCw, ToggleLeft, ToggleRight, Trash2, Percent,
  IndianRupee, X, CheckCircle2, AlertCircle, Bell, Send, Users, Store, ShoppingBag,
  Sparkles, Info, AlertTriangle,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const TABS = [
  { k: 'promos',        l: 'Promo Codes',   icon: Sparkles },
  { k: 'notifications', l: 'Notifications', icon: Bell },
]

export default function AdminMarketing() {
  const [tab, setTab] = useState('promos')
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
          <Megaphone className="h-6 w-6 text-pink-600" /> Marketing
        </h1>
        <p className="mt-1 text-sm text-slate-500">Create promo codes and push notifications to retailers &amp; manufacturers.</p>
      </div>
      <div className="flex items-center gap-1.5">
        {TABS.map((tt) => {
          const Icon = tt.icon
          return (
            <button key={tt.k} onClick={() => setTab(tt.k)}
              className={cn('shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                tab === tt.k ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400')}>
              <Icon className="h-3.5 w-3.5" /> {tt.l}
            </button>
          )
        })}
      </div>
      {tab === 'promos'        && <PromosPanel />}
      {tab === 'notifications' && <NotificationsPanel />}
    </div>
  )
}

/* ================== PROMOS ================== */
const EMPTY = { code: '', kind: 'flat', value: '', minOrder: '', maxDiscount: '', validTo: '', usageLimit: '', description: '' }

function PromosPanel() {
  const [promos, setPromos] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })

  async function load() {
    setLoading(true)
    try { const r = await fetch('/api/admin/marketing/promos', { credentials: 'include' }); const d = await r.json(); if (d.ok) setPromos(d.promos) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function submit(e) {
    e.preventDefault(); setSaving(true); setFlash({ type: '', msg: '' })
    try {
      const r = await fetch('/api/admin/marketing/promos', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      })
      const d = await r.json()
      if (!d.ok) { setFlash({ type: 'error', msg: d.error }); return }
      setFlash({ type: 'success', msg: `Promo ${d.promo.code} created.` })
      setForm(EMPTY); setShowForm(false); load()
    } finally { setSaving(false) }
  }
  async function toggle(p) {
    const r = await fetch(`/api/admin/marketing/promos/${p.id}/toggle`, { method: 'POST', credentials: 'include' })
    const d = await r.json(); if (d.ok) setPromos((prev) => prev.map((x) => (x.id === p.id ? d.promo : x)))
  }
  async function del(p) {
    if (!confirm(`Delete promo code ${p.code}?`)) return
    const r = await fetch(`/api/admin/marketing/promos/${p.id}`, { method: 'DELETE', credentials: 'include' })
    const d = await r.json(); if (d.ok) setPromos((prev) => prev.filter((x) => x.id !== p.id))
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="text-sm text-slate-500">{promos.length} promo code{promos.length === 1 ? '' : 's'}</div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={load} className="rounded-xl h-10"><RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /></Button>
          <Button onClick={() => setShowForm((v) => !v)} className="rounded-xl h-10 bg-pink-600 hover:bg-pink-700">
            {showForm ? <X className="h-4 w-4 mr-1.5" /> : <Plus className="h-4 w-4 mr-1.5" />} {showForm ? 'Cancel' : 'New Promo'}
          </Button>
        </div>
      </div>
      <Flash flash={flash} onClose={() => setFlash({ type: '', msg: '' })} />
      {showForm && (
        <Card className="rounded-2xl border-pink-200 bg-pink-50/30"><CardContent className="p-6">
          <form onSubmit={submit} className="grid md:grid-cols-2 gap-4">
            <Input label="Code" value={form.code} onChange={(v) => setForm({ ...form, code: v.toUpperCase() })} placeholder="e.g. WELCOME10" mono focusTone="pink" />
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
            <Input label={`Value (${form.kind === 'flat' ? '\u20b9' : '%'})`} value={form.value} onChange={(v) => setForm({ ...form, value: v })} type="number" focusTone="pink" />
            <Input label="Min Order (\u20b9)" value={form.minOrder} onChange={(v) => setForm({ ...form, minOrder: v })} type="number" placeholder="0" focusTone="pink" />
            <Input label="Max Discount (\u20b9, 0=none)" value={form.maxDiscount} onChange={(v) => setForm({ ...form, maxDiscount: v })} type="number" placeholder="0" focusTone="pink" />
            <Input label="Usage Limit (0=unlimited)" value={form.usageLimit} onChange={(v) => setForm({ ...form, usageLimit: v })} type="number" placeholder="0" focusTone="pink" />
            <Input label="Valid To (optional)" value={form.validTo} onChange={(v) => setForm({ ...form, validTo: v })} type="date" focusTone="pink" />
            <div className="md:col-span-2">
              <Input label="Description (optional)" value={form.description} onChange={(v) => setForm({ ...form, description: v })} placeholder="Shown on checkout page" focusTone="pink" />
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
                <td className="py-3 font-semibold text-emerald-700">{p.kind === 'percent' ? `${p.value}% off` : `\u20b9${p.value} off`}</td>
                <td className="py-3 text-xs text-slate-600">{p.minOrder ? '\u20b9' + p.minOrder : '\u2014'}</td>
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
              <tr><td colSpan={7} className="py-12 text-center text-sm text-slate-500">No promo codes yet.</td></tr>
            )}
          </tbody>
        </table>
      </CardContent></Card>
    </div>
  )
}

/* ================== NOTIFICATIONS ================== */
const AUDIENCES = [
  { k: 'all',           l: 'Everyone',      icon: Users,       tone: 'from-slate-500 to-slate-700' },
  { k: 'retailers',     l: 'Retailers',     icon: ShoppingBag, tone: 'from-emerald-500 to-teal-600' },
  { k: 'manufacturers', l: 'Manufacturers', icon: Store,       tone: 'from-blue-500 to-indigo-600' },
]
const TONES = [
  { k: 'info',    l: 'Info',    icon: Info,          class: 'bg-blue-50 text-blue-700 border-blue-100' },
  { k: 'success', l: 'Success', icon: CheckCircle2,  class: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
  { k: 'warning', l: 'Warning', icon: AlertTriangle, class: 'bg-amber-50 text-amber-700 border-amber-100' },
  { k: 'promo',   l: 'Promo',   icon: Sparkles,      class: 'bg-pink-50 text-pink-700 border-pink-100' },
]

function NotificationsPanel() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })
  const [form, setForm] = useState({ title: '', message: '', audience: 'all', tone: 'info', ctaLabel: '', ctaHref: '' })

  async function load() {
    setLoading(true)
    try { const r = await fetch('/api/admin/marketing/notifications', { credentials: 'include' }); const d = await r.json(); if (d.ok) setItems(d.notifications) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  async function submit(e) {
    e.preventDefault(); setSaving(true); setFlash({ type: '', msg: '' })
    try {
      const r = await fetch('/api/admin/marketing/notifications', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
      })
      const d = await r.json()
      if (!d.ok) { setFlash({ type: 'error', msg: d.error }); return }
      setFlash({ type: 'success', msg: `Notification sent to ${d.notification.deliveredCount} user(s).` })
      setForm({ title: '', message: '', audience: 'all', tone: 'info', ctaLabel: '', ctaHref: '' })
      load()
    } finally { setSaving(false) }
  }
  async function del(n) {
    if (!confirm(`Delete notification "${n.title}"?`)) return
    const r = await fetch(`/api/admin/marketing/notifications/${n.id}`, { method: 'DELETE', credentials: 'include' })
    const d = await r.json(); if (d.ok) setItems((prev) => prev.filter((x) => x.id !== n.id))
  }

  return (
    <div className="grid lg:grid-cols-[420px,minmax(0,1fr)] gap-6">
      <Card className="rounded-2xl border-slate-200 h-fit"><CardContent className="p-6">
        <h3 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2"><Send className="h-5 w-5 text-indigo-600" /> Send Notification</h3>
        <p className="text-xs text-slate-500 mt-0.5">Delivered instantly to the audience&apos;s dashboard bell.</p>
        <form onSubmit={submit} className="mt-5 space-y-4">
          <div>
            <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Audience</label>
            <div className="mt-1 grid grid-cols-3 gap-2">
              {AUDIENCES.map((a) => {
                const active = form.audience === a.k, Icon = a.icon
                return (
                  <button type="button" key={a.k} onClick={() => setForm({ ...form, audience: a.k })}
                    className={cn('flex flex-col items-center gap-1 rounded-xl border-2 p-3 transition',
                      active ? 'border-indigo-500 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-300')}>
                    <div className={cn('h-8 w-8 rounded-lg bg-gradient-to-br grid place-items-center text-white shadow-sm', a.tone)}><Icon className="h-4 w-4" /></div>
                    <div className="text-[11px] font-bold text-slate-900">{a.l}</div>
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Tone</label>
            <div className="mt-1 grid grid-cols-4 gap-2">
              {TONES.map((t) => {
                const active = form.tone === t.k, Icon = t.icon
                return (
                  <button type="button" key={t.k} onClick={() => setForm({ ...form, tone: t.k })}
                    className={cn('inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition',
                      active ? t.class : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300')}>
                    <Icon className="h-3 w-3" /> {t.l}
                  </button>
                )
              })}
            </div>
          </div>
          <Input label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} placeholder="e.g. Diwali Sale Live!" max={120} focusTone="indigo" />
          <div>
            <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">Message</label>
            <textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })}
              rows={3} maxLength={500} placeholder="What do you want your users to know?"
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" />
            <div className="text-[10px] text-slate-400 text-right mt-0.5">{form.message.length}/500</div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="CTA Label (optional)" value={form.ctaLabel} onChange={(v) => setForm({ ...form, ctaLabel: v })} placeholder="Explore now" focusTone="indigo" />
            <Input label="CTA Link (optional)" value={form.ctaHref} onChange={(v) => setForm({ ...form, ctaHref: v })} placeholder="/retailer/explore" focusTone="indigo" />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving || !form.title.trim() || !form.message.trim()} className="rounded-xl bg-indigo-600 hover:bg-indigo-700">
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />} Send Now
            </Button>
          </div>
        </form>
      </CardContent></Card>

      <div className="space-y-4">
        <Flash flash={flash} onClose={() => setFlash({ type: '', msg: '' })} />
        <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 inline-flex items-center gap-2"><Bell className="h-5 w-5 text-slate-700" /> Sent Notifications</h3>
            <Button variant="outline" size="sm" onClick={load} className="rounded-lg h-8"><RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} /></Button>
          </div>
          {items.length === 0 && !loading ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-10 text-center">
              <Bell className="h-8 w-8 text-slate-300 mx-auto" />
              <div className="mt-2 text-sm text-slate-500">No notifications sent yet.</div>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {items.map((n) => {
                const tone = TONES.find((t) => t.k === n.tone) || TONES[0]
                const aud  = AUDIENCES.find((a) => a.k === n.audience) || AUDIENCES[0]
                const ToneIcon = tone.icon, AudIcon = aud.icon
                return (
                  <div key={n.id} className="rounded-xl border border-slate-200 p-4 flex items-start gap-3">
                    <div className={cn('h-10 w-10 rounded-xl border grid place-items-center shrink-0', tone.class)}>
                      <ToneIcon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 truncate">{n.title}</span>
                        <span className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider bg-white">
                          <AudIcon className="h-2.5 w-2.5" /> {aud.l}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-600 line-clamp-2">{n.message}</div>
                      <div className="mt-1.5 text-[10px] text-slate-400 font-mono">
                        Delivered to {n.deliveredCount} users · {new Date(n.sentAt).toLocaleString('en-IN')}
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => del(n)} className="rounded-lg h-8 text-xs text-red-700 border-red-200 hover:bg-red-50 shrink-0">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent></Card>
      </div>
    </div>
  )
}

/* ================== primitives ================== */
function Flash({ flash, onClose }) {
  return (
    <AnimatePresence>
      {flash.msg && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className={cn('inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
            flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800')}>
          {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
          <span className="flex-1">{flash.msg}</span>
          <button onClick={onClose} className="opacity-50 hover:opacity-100"><X className="h-3.5 w-3.5" /></button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
function Input({ label, value, onChange, placeholder, type = 'text', mono, max, focusTone = 'blue' }) {
  const focus = {
    pink:   'focus:border-pink-500 focus:ring-pink-100',
    indigo: 'focus:border-indigo-500 focus:ring-indigo-100',
    blue:   'focus:border-blue-500 focus:ring-blue-100',
  }[focusTone]
  return (
    <div>
      <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={max}
        className={cn('mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:ring-4', focus, mono && 'font-mono')} />
    </div>
  )
}
