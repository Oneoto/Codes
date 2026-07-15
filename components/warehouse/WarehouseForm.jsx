'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Building2, Mail, Phone, MapPin, Boxes, FileText,
  Loader2, ArrowRight, CheckCircle2, AlertCircle, User,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full name.'),
  email:    z.string().email('Enter a valid email.'),
  phone:    z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number.'),
  gst:      z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{1}[Z]{1}[A-Z0-9]{1}$/, 'Enter a valid 15-character GSTIN.'),
  city:     z.string().min(2, 'Enter your registered city.'),
  skuCount: z.coerce.number({ invalid_type_error: 'Enter a number.' }).int().positive('Must be > 0').max(5_000_000, 'That seems too high.'),
})

export default function WarehouseForm() {
  const [status, setStatus] = useState({ ok: false, code: null, msg: '', ref: null })
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, watch } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { fullName: '', email: '', phone: '', gst: '', city: '', skuCount: '' },
  })

  async function onSubmit(values) {
    setStatus({ ok: false, msg: '' })
    try {
      // GSTIN is uppercase in our backend regex.
      const payload = { ...values, gst: String(values.gst || '').toUpperCase().trim() }
      const res = await fetch('/api/warehouse/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const d = await res.json()
      if (d.ok) {
        setStatus({ ok: true, msg: 'We received your inquiry — check your inbox for a confirmation.', ref: d.inquiry?.code })
        reset()
      } else if (d.code === 'VALIDATION' && d.errors) {
        const first = Object.values(d.errors)[0]
        setStatus({ ok: false, msg: first || 'Please recheck the highlighted fields.' })
      } else if (d.code === 'RATE_LIMITED') {
        setStatus({ ok: false, msg: d.error || 'Too many submissions. Try again in a bit.' })
      } else {
        setStatus({ ok: false, msg: d.error || 'Something went wrong. Please try again.' })
      }
    } catch (e) {
      setStatus({ ok: false, msg: 'Network error. Please try again.' })
    }
  }

  if (status.ok) {
    return (
      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-6">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-100 grid place-items-center mb-4">
          <CheckCircle2 className="h-7 w-7 text-emerald-600" />
        </div>
        <div className="text-xl font-bold text-slate-900">Thank you!</div>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">{status.msg}</p>
        {status.ref && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-100 px-3 py-2 text-xs">
            <span className="font-bold uppercase tracking-wider text-blue-700">Reference</span>
            <span className="font-mono font-bold text-slate-900">{status.ref}</span>
          </div>
        )}
        <button onClick={() => setStatus({ ok: false, msg: '' })} className="mt-6 text-sm font-semibold text-blue-700 hover:text-blue-900">Submit another inquiry →</button>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="text-lg font-bold text-slate-900">Book your warehouse slot</div>
      <p className="text-sm text-slate-500 -mt-2">All fields are required.</p>

      <Field label="Manufacturer / brand name" Icon={User} error={errors.fullName?.message}>
        <input {...register('fullName')} placeholder="e.g. Steppe & Stride Pvt. Ltd." className="input-base" autoComplete="organization" />
      </Field>

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Business email" Icon={Mail} error={errors.email?.message}>
          <input {...register('email')} type="email" placeholder="you@company.com" className="input-base" autoComplete="email" />
        </Field>
        <Field label="Mobile" Icon={Phone} error={errors.phone?.message}>
          <input {...register('phone')} inputMode="numeric" placeholder="98765 43210" className="input-base" autoComplete="tel" maxLength={10} />
        </Field>
      </div>

      <Field label="GSTIN" Icon={FileText} error={errors.gst?.message}>
        <input {...register('gst')} placeholder="29ABCDE1234F1Z5" className="input-base uppercase tracking-wider font-mono" maxLength={15} />
      </Field>

      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Business registered city" Icon={MapPin} error={errors.city?.message}>
          <input {...register('city')} placeholder="e.g. Bengaluru" className="input-base" autoComplete="address-level2" />
        </Field>
        <Field label="Approx. no. of SKUs" Icon={Boxes} error={errors.skuCount?.message}>
          <input {...register('skuCount')} type="number" min="1" placeholder="e.g. 250" className="input-base" />
        </Field>
      </div>

      <AnimatePresence>
        {status.msg && !status.ok && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
            className="flex items-start gap-2 rounded-xl bg-rose-50 text-rose-900 border border-rose-200 px-3 py-2.5 text-sm">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{status.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-12 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <><ArrowRight className="h-4 w-4" /> Submit inquiry</>}
      </button>
      <p className="text-[11px] text-slate-500 text-center">
        By submitting, you agree to receive a proposal from the Procur Warehousing team. We don’t spam.
      </p>

      <style jsx>{`
        .input-base {
          width: 100%;
          height: 46px;
          border-radius: 12px;
          border: 1px solid #e2e8f0;
          padding: 0 14px 0 40px;
          font-size: 14px;
          outline: none;
          transition: all .18s ease;
          background: #fff;
          color: #0f172a;
        }
        .input-base:focus {
          border-color: #3b82f6;
          box-shadow: 0 0 0 4px rgba(59,130,246,.15);
        }
        .input-base::placeholder { color: #94a3b8; }
      `}</style>
    </form>
  )
}

function Field({ label, Icon, error, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">{label}</label>
      <div className="relative">
        {Icon && <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />}
        {children}
      </div>
      {error && <div className="mt-1 text-xs text-rose-600 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {error}</div>}
    </div>
  )
}
