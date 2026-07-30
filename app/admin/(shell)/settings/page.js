'use client'

import { useEffect, useState } from 'react'
import { Settings, Save, Loader2, CheckCircle2, AlertCircle, Percent, IndianRupee, Power, UserPlus, Trash2, ShieldAlert, Database, Wrench, Play, Eye } from 'lucide-react'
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

      <DataMigrations />

      <DangerZone />

      <div className="text-xs text-slate-500 text-center">Changes are applied immediately when saved.</div>
    </div>
  )
}

/* ---------- Data Migrations: Backfill legacy order fees ---------- */
function DataMigrations() {
  const [loading, setLoading] = useState(false)
  const [running, setRunning] = useState(false)
  const [preview, setPreview] = useState(null)   // { eligibleCount, totalDeltaRupees, settings, ... }
  const [result, setResult] = useState(null)     // { updated, skipped, totalRevenueDelta, ... }
  const [error, setError] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const currency = (n) => '₹' + Number(n || 0).toLocaleString('en-IN')

  async function loadPreview() {
    setLoading(true); setError(''); setResult(null)
    try {
      const res = await fetch('/api/admin/backfill-order-fees', { credentials: 'include' })
      const d = await res.json()
      if (!res.ok || !d.ok) { setError(d.error || 'Failed to preview.'); return }
      setPreview(d)
    } catch (e) {
      setError(e.message || 'Network error.')
    } finally { setLoading(false) }
  }

  async function runBackfill() {
    setRunning(true); setError(''); setResult(null)
    try {
      const res = await fetch('/api/admin/backfill-order-fees', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'BACKFILL-FEES' }),
      })
      const d = await res.json()
      if (!res.ok || !d.ok) { setError(d.error || 'Backfill failed.'); return }
      setResult(d); setConfirmOpen(false)
      // Refresh preview to reflect zero remaining eligible.
      loadPreview()
    } catch (e) {
      setError(e.message || 'Network error.')
    } finally { setRunning(false) }
  }

  return (
    <>
      <Card className="rounded-2xl border-blue-200 bg-blue-50/30">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 grid place-items-center shrink-0">
              <Database className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-slate-900">Data Migrations</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                One-time backfills for legacy data. Safe to run repeatedly — every run is idempotent.
              </p>

              <div className="mt-4 rounded-xl bg-white border border-blue-200 p-4">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-blue-700" />
                      <span className="text-sm font-semibold text-slate-900">Backfill Platform & Handling Fees on Legacy Orders</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Adds the current <span className="font-mono font-semibold">Platform Fee</span> and
                      <span className="font-mono font-semibold"> Handling Fee</span> (from the settings above)
                      to older orders that were placed before these fees existed. GST snapshot is preserved.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      onClick={loadPreview}
                      disabled={loading || running}
                      variant="outline"
                      className="rounded-xl h-10 border-blue-300 text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                    >
                      {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Eye className="h-4 w-4 mr-2" />}
                      Preview
                    </Button>
                    <Button
                      onClick={() => setConfirmOpen(true)}
                      disabled={!preview || preview.eligibleCount === 0 || loading || running}
                      className="rounded-xl h-10 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Play className="h-4 w-4 mr-2" /> Run Backfill
                    </Button>
                  </div>
                </div>

                {/* Preview panel */}
                {preview && (
                  <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3">
                    <MigrationStat label="Total Orders" value={preview.totalOrdersInDb} />
                    <MigrationStat label="Eligible for Backfill" value={preview.eligibleCount} highlight={preview.eligibleCount > 0} />
                    <MigrationStat label="Already OK / Stamped" value={preview.alreadyOkCount + preview.alreadyStamped} />
                    <MigrationStat label="Total Fee Δ" value={currency(preview.totalDeltaRupees)} />
                  </div>
                )}

                {preview && preview.eligibleCount === 0 && (
                  <div className="mt-4 inline-flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>All orders already carry Platform & Handling fees. Nothing to backfill.</span>
                  </div>
                )}

                {/* Result panel */}
                {result && (
                  <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-xs text-emerald-800">
                    <div className="inline-flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                      <span className="font-semibold">
                        Backfill complete — updated {result.updated} order{result.updated === 1 ? '' : 's'},
                        stamped {result.stampedOk} already-OK order{result.stampedOk === 1 ? '' : 's'},
                        added {currency(result.totalRevenueDelta)} to platform revenue.
                      </span>
                    </div>
                    {result.sample?.length > 0 && (
                      <div className="mt-3 max-h-40 overflow-y-auto rounded-lg bg-white border border-emerald-100 divide-y divide-emerald-50">
                        {result.sample.slice(0, 8).map((s) => (
                          <div key={s.id} className="px-3 py-1.5 flex items-center justify-between font-mono text-[11px] text-slate-700">
                            <span>{s.orderNumber}</span>
                            <span>{currency(s.oldTotal)} → <span className="font-bold text-emerald-700">{currency(s.newTotal)}</span> (+{currency(s.delta)})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {error && (
                  <div className="mt-4 inline-flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Confirmation modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
             role="dialog" aria-modal="true" onClick={() => !running && setConfirmOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200"
               onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-100 flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-blue-100 text-blue-700 grid place-items-center shrink-0">
                <Wrench className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h4 className="text-lg font-bold text-slate-900">Backfill legacy order fees?</h4>
                <p className="text-xs text-slate-600 mt-1">
                  This will update <span className="font-semibold">{preview?.eligibleCount || 0}</span> legacy
                  order{preview?.eligibleCount === 1 ? '' : 's'} to include the current
                  Platform Fee ({currency(preview?.settings?.platformFeeInr)}) and Handling Fee
                  ({currency(preview?.settings?.handlingFeeInr)}). Total revenue delta:
                  <span className="font-semibold text-emerald-700"> {currency(preview?.totalDeltaRupees)}</span>.
                </p>
                <p className="text-[11px] text-slate-500 mt-2">
                  Every touched order gets a history entry + <span className="font-mono">feesBackfilledAt</span> stamp so this cannot double-apply.
                </p>
              </div>
            </div>
            <div className="p-6 pt-4 flex items-center justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={running} className="rounded-xl h-10">Cancel</Button>
              <Button onClick={runBackfill} disabled={running} className="rounded-xl h-10 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50">
                {running ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Applying…</> : <><Play className="h-4 w-4 mr-2" /> Apply Backfill</>}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
function MigrationStat({ label, value, highlight = false }) {
  return (
    <div className={cn('rounded-xl border p-3',
      highlight ? 'border-blue-300 bg-blue-50' : 'border-slate-200 bg-slate-50')}>
      <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500">{label}</div>
      <div className={cn('mt-1 text-lg font-bold font-mono', highlight ? 'text-blue-700' : 'text-slate-900')}>{value}</div>
    </div>
  )
}

/* ---------- Danger Zone: Reset Demo Data ---------- */
function DangerZone() {
  const [open, setOpen] = useState(false)
  const [confirmText, setConfirmText] = useState('')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState(null)  // { ok, message?, error?, deleted? }

  async function runReset() {
    setRunning(true); setResult(null)
    try {
      const res = await fetch('/api/admin/reset-demo-data', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE-ALL' }),
      })
      const d = await res.json()
      if (!res.ok || !d.ok) {
        setResult({ ok: false, error: d.error || 'Reset failed.' })
      } else {
        setResult({ ok: true, message: d.message, deleted: d.deleted })
        setConfirmText('')
        setTimeout(() => setOpen(false), 3500)
      }
    } catch (e) {
      setResult({ ok: false, error: e.message || 'Network error.' })
    } finally { setRunning(false) }
  }

  const canRun = confirmText === 'DELETE-ALL' && !running

  return (
    <>
      <Card className="rounded-2xl border-red-200 bg-red-50/30">
        <CardContent className="p-6">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-red-100 text-red-700 grid place-items-center shrink-0">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-slate-900">Danger Zone</h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Irreversible actions. Please read the description carefully before proceeding.
              </p>

              <div className="mt-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 rounded-xl bg-white border border-red-200 p-4">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">Reset Demo Data</div>
                  <div className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Wipes ALL products, orders, seller orders, RFQs, bargains, notifications,
                    warehouse inquiries, promo redemptions and creators — plus resets their
                    counters. <span className="font-semibold">Admin, Super Admin and Demo login
                    accounts are preserved.</span>
                  </div>
                </div>
                <Button
                  onClick={() => { setOpen(true); setResult(null); setConfirmText('') }}
                  variant="outline"
                  className="rounded-xl h-10 border-red-300 text-red-700 hover:bg-red-100 hover:text-red-800 shrink-0"
                >
                  <Trash2 className="h-4 w-4 mr-2" /> Reset Demo Data
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Confirmation Modal */}
      {open && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
             role="dialog" aria-modal="true" onClick={() => !running && setOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200"
               onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-100 flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-red-100 text-red-700 grid place-items-center shrink-0">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div className="min-w-0">
                <h4 className="text-lg font-bold text-slate-900">Reset all demo data?</h4>
                <p className="text-xs text-slate-600 mt-1">
                  This will permanently delete every product, order, seller order, RFQ, bargain,
                  notification, warehouse inquiry, promo redemption and creator profile in the
                  database. Login accounts (admin / demo users) will be preserved.
                </p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">
                  Type <span className="font-mono text-red-600">DELETE-ALL</span> to confirm
                </label>
                <input
                  type="text"
                  autoFocus
                  disabled={running}
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="DELETE-ALL"
                  className="mt-1 w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:border-red-500 focus:ring-4 focus:ring-red-100 disabled:bg-slate-50"
                />
              </div>

              {result?.error && (
                <div className="inline-flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 w-full">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{result.error}</span>
                </div>
              )}
              {result?.ok && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  <div className="inline-flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span className="font-semibold">{result.message}</span>
                  </div>
                  {result.deleted && (
                    <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] font-mono">
                      {Object.entries(result.deleted)
                        .filter(([, v]) => v > 0)
                        .map(([k, v]) => (
                          <div key={k} className="flex justify-between">
                            <span className="text-emerald-700">{k}</span>
                            <span className="font-bold">−{v}</span>
                          </div>
                        ))}
                      {Object.values(result.deleted).every((v) => v === 0) && (
                        <div className="col-span-2 text-emerald-700">Nothing to delete — DB was already empty.</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-6 pt-0 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={running}
                className="rounded-xl h-10"
              >
                Cancel
              </Button>
              <Button
                onClick={runReset}
                disabled={!canRun}
                className="rounded-xl h-10 bg-red-600 hover:bg-red-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {running ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Deleting…</>
                ) : (
                  <><Trash2 className="h-4 w-4 mr-2" /> Delete Everything</>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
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
