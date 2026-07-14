'use client'

/**
 * Bank / UPI Details Settings Panel
 * ---------------------------------
 * Used by both retailer (refunds) and manufacturer (payouts) settings pages.
 * Persists via PUT /api/account/bank-details. Reads current details via GET.
 */
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Landmark, Save, Loader2, CheckCircle2, AlertCircle, ShieldCheck, Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

const EMPTY = { accountHolderName: '', bankName: '', accountNumber: '', ifsc: '', upi: '' }

export default function BankDetailsPanel({
  role = 'retailer',              // 'retailer' or 'seller'
  title = 'Bank & UPI Details',
  helperText,
}) {
  const [values, setValues] = useState(EMPTY)
  const [initial, setInitial] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [flash, setFlash] = useState({ type: '', msg: '' })
  const [existingMasked, setExistingMasked] = useState(null)

  useEffect(() => {
    fetch('/api/account/bank-details', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.bankDetails) {
          const b = d.bankDetails
          setExistingMasked(b)
          const v = {
            accountHolderName: b.accountHolderName || '',
            bankName: b.bankName || '',
            accountNumber: '',        // do NOT prefill — user must retype for security
            ifsc: b.ifsc || '',
            upi: '',                  // do NOT prefill — user must retype for security
          }
          setValues(v); setInitial(v)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const dirty = JSON.stringify(values) !== JSON.stringify(initial)

  async function save() {
    setSaving(true); setFlash({ type: '', msg: '' })
    try {
      const res = await fetch('/api/account/bank-details', {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) { setFlash({ type: 'error', msg: data.error || 'Save failed.' }); return }
      setFlash({ type: 'success', msg: 'Bank details saved securely.' })
      setExistingMasked(data.bankDetails)
      setInitial(values)  // mark as clean
    } catch { setFlash({ type: 'error', msg: 'Network error.' }) }
    finally { setSaving(false) }
  }

  const helper = helperText || (
    role === 'seller'
      ? 'We use these details to send your weekly Friday payout after 10% platform commission.'
      : 'We use these details to process refunds if an order is rejected or returned.'
  )

  return (
    <Card className="rounded-2xl border-slate-200">
      <CardContent className="p-6 md:p-7">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 grid place-items-center shrink-0">
            <Landmark className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{helper}</p>
          </div>
          {existingMasked && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
              <ShieldCheck className="h-3 w-3" /> Saved
            </span>
          )}
        </div>

        {loading ? (
          <div className="mt-5 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-11 rounded-xl bg-slate-100 animate-pulse" />)}
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <Field label="Account Holder Name" value={values.accountHolderName}
              onChange={(v) => setValues({ ...values, accountHolderName: v })}
              placeholder="As printed on the passbook" />
            <Field label="Bank Name" value={values.bankName}
              onChange={(v) => setValues({ ...values, bankName: v })}
              placeholder="e.g. HDFC Bank" />
            <Field
              label={existingMasked?.accountNumberMasked ? `Account Number (currently: ${existingMasked.accountNumberMasked})` : 'Account Number'}
              value={values.accountNumber}
              onChange={(v) => setValues({ ...values, accountNumber: v.replace(/[^\d]/g, '') })}
              placeholder="9–18 digits"
              hint="For security, re-enter to update." />
            <Field label="IFSC Code" value={values.ifsc}
              onChange={(v) => setValues({ ...values, ifsc: v.toUpperCase() })}
              placeholder="e.g. HDFC0001234" mono />
            <div className="md:col-span-2">
              <Field
                label={existingMasked?.upiMasked ? `UPI ID (currently: ${existingMasked.upiMasked})` : 'UPI ID (optional)'}
                value={values.upi}
                onChange={(v) => setValues({ ...values, upi: v })}
                placeholder="e.g. yourname@okhdfcbank"
                hint={existingMasked?.hasUpi ? 'For security, re-enter to update.' : 'Provide either full bank details or UPI — both are supported.'} />
            </div>
          </div>
        )}

        {/* Flash */}
        <AnimatePresence>
          {flash.msg && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className={cn('mt-4 inline-flex items-start gap-2 rounded-xl border px-3 py-2 text-xs',
                flash.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800')}>
              {flash.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" /> : <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />}
              {flash.msg}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-6 flex items-center justify-between gap-3 flex-wrap">
          <div className="text-[11px] text-slate-500 inline-flex items-center gap-1">
            <Info className="h-3 w-3" /> Your details are encrypted at rest and never shown to other users.
          </div>
          <Button onClick={save} disabled={!dirty || saving}
            className="rounded-xl bg-blue-600 hover:bg-blue-700 h-10">
            {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Details
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function Field({ label, value, onChange, placeholder, hint, mono }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={cn(
          'mt-1 w-full h-11 rounded-xl border border-slate-200 px-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
          mono && 'font-mono'
        )} />
      {hint && <div className="mt-1 text-[10px] text-slate-400">{hint}</div>}
    </div>
  )
}
