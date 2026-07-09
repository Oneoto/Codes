'use client'

import { useEffect, useState } from 'react'
import { Settings, Save, Loader2, CheckCircle2, AlertCircle, Percent, IndianRupee, Power, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export default function AdminSettings() {
  const [values, setValues] = useState(null)
  const [initial, setInitial] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })

  async function load() {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/settings', { credentials: 'include' })
      const d = await res.json()
      if (d.ok) { setValues(d.settings); setInitial(d.settings) }
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const dirty = JSON.stringify(values) !== JSON.stringify(initial)

  async function save() {
    setSaving(true); setFlash({ type: '', msg: '' })
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const d = await res.json()
      if (!d.ok) { setFlash({ type: 'error', msg: d.error }); return }
      setInitial(d.settings); setValues(d.settings)
      setFlash({ type: 'success', msg: 'Platform settings updated.' })
    } finally { setSaving(false) }
  }

  if (loading || !values) return <div className="space-y-3">{Array.from({length:4}).map((_,i)=><div key={i} className="h-24 rounded-2xl bg-slate-100 animate-pulse" />)}</div>

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 inline-flex items-center gap-2">
            <Settings className="h-6 w-6 text-slate-700" /> Platform Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">Global toggles for pricing, taxes, and access control.</p>
        </div>
        <Button onClick={save} disabled={!dirty || saving} className="rounded-xl h-10 bg-blue-600 hover:bg-blue-700">
          {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />} Save Changes
        </Button>
      </div>

      {flash.msg && (
        <div className={cn('inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
          flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800')}>
          {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
          {flash.msg}
        </div>
      )}

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
        <SectionHeader title="Pricing Model" hint="Applies to future orders. Existing orders keep their snapshot." />
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <NumberField icon={Percent} label="Retailer Markup %" value={values.retailerMarkupPct} onChange={(v) => setValues({ ...values, retailerMarkupPct: v })} />
          <NumberField icon={Percent} label="Platform Commission %" value={values.platformCommissionPct} onChange={(v) => setValues({ ...values, platformCommissionPct: v })} />
        </div>
      </CardContent></Card>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
        <SectionHeader title="Fees & Taxes" hint="Applied to every retailer checkout." />
        <div className="grid md:grid-cols-3 gap-4 mt-4">
          <NumberField icon={Percent} label="GST %" value={values.gstPct} onChange={(v) => setValues({ ...values, gstPct: v })} />
          <NumberField icon={IndianRupee} label="Platform Fee (₹)" value={values.platformFeeInr} onChange={(v) => setValues({ ...values, platformFeeInr: v })} />
          <NumberField icon={IndianRupee} label="Handling Fee (₹)" value={values.handlingFeeInr} onChange={(v) => setValues({ ...values, handlingFeeInr: v })} />
        </div>
      </CardContent></Card>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
        <SectionHeader title="Order Rules" hint="Retailer checkout guardrails." />
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <NumberField label="Minimum Order Qty (pairs)" value={values.minOrderQty} onChange={(v) => setValues({ ...values, minOrderQty: v })} />
        </div>
      </CardContent></Card>

      <Card className="rounded-2xl border-slate-200"><CardContent className="p-6">
        <SectionHeader title="Access Control" hint="Instant kill-switches for platform-wide behaviour." />
        <div className="grid md:grid-cols-2 gap-4 mt-4">
          <Toggle icon={Power} label="Maintenance Mode" description="Show a maintenance banner to all non-admin users." value={values.maintenanceMode} onChange={(v) => setValues({ ...values, maintenanceMode: v })} />
          <Toggle icon={UserPlus} label="Registrations Open" description="Allow new manufacturers/retailers to sign up." value={values.registrationOpen} onChange={(v) => setValues({ ...values, registrationOpen: v })} />
        </div>
      </CardContent></Card>

      <div className="text-xs text-slate-500 text-center">Changes are applied immediately when saved.</div>
    </div>
  )
}

function SectionHeader({ title, hint }) {
  return (
    <div>
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      {hint && <p className="text-xs text-slate-500 mt-0.5">{hint}</p>}
    </div>
  )
}
function NumberField({ icon: Icon, label, value, onChange }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">{label}</label>
      <div className="mt-1 relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />}
        <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))}
          className={cn('w-full h-11 rounded-xl border border-slate-200 pr-3 text-sm font-mono focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100', Icon ? 'pl-9' : 'pl-3')} />
      </div>
    </div>
  )
}
function Toggle({ icon: Icon, label, description, value, onChange }) {
  return (
    <button type="button" onClick={() => onChange(!value)}
      className={cn('flex items-start gap-3 p-4 rounded-xl border-2 text-left transition',
        value ? 'border-emerald-500 bg-emerald-50/50' : 'border-slate-200 bg-white hover:border-slate-300')}>
      <div className={cn('h-10 w-10 rounded-xl grid place-items-center shrink-0', value ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-slate-900">{label}</div>
        <div className="text-xs text-slate-500 mt-0.5">{description}</div>
      </div>
      <div className={cn('h-6 w-11 rounded-full transition relative shrink-0', value ? 'bg-emerald-500' : 'bg-slate-300')}>
        <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition', value ? 'left-[22px]' : 'left-0.5')} />
      </div>
    </button>
  )
}
