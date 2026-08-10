'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Package, User, Phone, Mail, FileText, IndianRupee, Upload, CheckCircle2,
  AlertCircle, Loader2, ArrowRight, X, ImageIcon, ShieldCheck, Building2,
  Zap, Clock, ArrowLeft,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import Footer from '@/components/nav/Footer'

const MAX_IMAGES = 5
const MAX_IMAGE_SIZE = 8 * 1024 * 1024

export default function SubmitRequirementClient({ prefill = null, identity = null }) {
  const [values, setValues] = useState({
    retailerName:   prefill?.retailerName   || '',
    uploadedByName: prefill?.uploadedByName || '',
    phone:          prefill?.phone          || '',
    email:          prefill?.email          || '',
    gstin:          prefill?.gstin          || '',
    productWanted:  '',
    targetMrp:      '',
  })
  const [files, setFiles] = useState([])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(null)
  const [globalError, setGlobalError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const fileInputRef = useRef(null)

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }))

  function addFiles(newFiles) {
    setGlobalError('')
    const list = Array.from(newFiles || []).filter((f) => f && f.type?.startsWith('image/'))
    if (list.length === 0) return
    const remaining = MAX_IMAGES - files.length
    if (remaining <= 0) { setGlobalError(`You can attach at most ${MAX_IMAGES} images.`); return }
    for (const f of list.slice(0, remaining)) {
      if (f.size > MAX_IMAGE_SIZE) { setGlobalError(`${f.name} is larger than 8 MB.`); continue }
      const preview = URL.createObjectURL(f)
      setFiles((prev) => [...prev, { file: f, preview }])
    }
  }

  useEffect(() => {
    return () => files.forEach((f) => URL.revokeObjectURL(f.preview))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function removeFile(i) {
    setFiles((prev) => {
      const item = prev[i]
      if (item) URL.revokeObjectURL(item.preview)
      return prev.filter((_, idx) => idx !== i)
    })
  }

  async function submit(e) {
    e.preventDefault()
    if (submitting) return
    setErrors({}); setGlobalError('')
    setSubmitting(true)
    try {
      const fd = new FormData()
      for (const [k, v] of Object.entries(values)) fd.append(k, v)
      for (const f of files) fd.append('images', f.file, f.file.name)
      const res = await fetch('/api/submit-requirement', { method: 'POST', body: fd })
      const d = await res.json()
      if (!d.ok) {
        if (d.errors) setErrors(d.errors)
        setGlobalError(d.error || 'Submission failed. Please try again.')
        return
      }
      setSuccess({ code: d.requirement?.code || 'REQ-—' })
      setValues({ retailerName: '', uploadedByName: '', phone: '', email: '', gstin: '', productWanted: '', targetMrp: '' })
      files.forEach((f) => URL.revokeObjectURL(f.preview))
      setFiles([])
    } catch (err) {
      setGlobalError(err?.message || 'Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 overflow-x-hidden">
      <header className="sticky top-0 z-30 backdrop-blur bg-white/85 border-b border-slate-200">
        <div className="max-w-4xl mx-auto flex items-center justify-between px-4 py-3 gap-2">
          <Link href="/" className="inline-flex items-center gap-2 font-bold text-slate-900 shrink-0">
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 grid place-items-center text-white text-xs">P</span>
            <span className="tracking-tight">Procur</span>
          </Link>
          <Button asChild variant="outline" size="sm" className="rounded-xl shrink-0">
            <Link href="/"><ArrowLeft className="h-3.5 w-3.5 mr-1" /> Back</Link>
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6 md:py-10 space-y-6">
        <div className="rounded-3xl bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-600 text-white p-6 md:p-10 relative overflow-hidden">
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.4),transparent_50%)]" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur px-3 py-1 text-[11px] font-bold uppercase tracking-widest">
              <Zap className="h-3 w-3" /> Fast sourcing
            </div>
            <h1 className="mt-3 text-2xl md:text-4xl font-bold tracking-tight">Tell us what you need</h1>
            <p className="mt-2 text-sm md:text-base text-white/85 max-w-xl">
              Retailer? Send us the product you’re looking to source, your target price and a reference photo.
              Our team will hunt down verified manufacturers and get back to you within 24 hours.
            </p>

            {identity && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white/15 backdrop-blur border border-white/25 px-3 py-2 text-xs max-w-full">
                <div className="h-6 w-6 rounded-lg bg-white/25 grid place-items-center shrink-0 text-white font-bold">
                  {(identity.name || 'U')[0].toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold truncate">
                    Signed in as {identity.name}
                    {identity.verified && <span className="ml-1.5 inline-flex items-center gap-0.5 text-emerald-200"><ShieldCheck className="h-3 w-3" /> Verified</span>}
                  </div>
                  <div className="text-[10px] text-white/70 truncate">Form pre-filled from your profile — edit anything before submitting.</div>
                </div>
              </div>
            )}

            <div className="mt-5 grid grid-cols-3 gap-3 max-w-xl">
              <Stat icon={Clock}       label="24 hr response" />
              <Stat icon={ShieldCheck} label="Verified sellers" />
              <Stat icon={Zap}         label="Best MRP" />
            </div>
          </div>
        </div>

        {success ? (
          <SuccessCard code={success.code} onNew={() => setSuccess(null)} />
        ) : (
          <form onSubmit={submit} className="space-y-6">
            <Card className="rounded-3xl border-slate-200">
              <CardContent className="p-6 md:p-8 space-y-5">
                <SectionHeader icon={Building2} title="Retailer details" hint="Who is placing this request?" />
                <div className="grid md:grid-cols-2 gap-4">
                  <Field label="Retailer / Business name *" error={errors.retailerName}>
                    <TextInput value={values.retailerName} onChange={set('retailerName')} placeholder="e.g. Sharma Footwear, Karol Bagh" icon={Building2} />
                  </Field>
                  <Field label="Uploaded by (your name) *" error={errors.uploadedByName}>
                    <TextInput value={values.uploadedByName} onChange={set('uploadedByName')} placeholder="e.g. Rohit Sharma" icon={User} />
                  </Field>
                  <Field label="Phone number *" error={errors.phone}>
                    <TextInput type="tel" value={values.phone} onChange={set('phone')} placeholder="+91 98xxx xxxxx" icon={Phone} />
                  </Field>
                  <Field label="Email (optional)" error={errors.email}>
                    <TextInput type="email" value={values.email} onChange={set('email')} placeholder="you@example.com" icon={Mail} />
                  </Field>
                  <Field label="GSTIN (optional)" error={errors.gstin} hint="15 characters — helps us route to the right seller.">
                    <TextInput value={values.gstin} onChange={(e) => setValues((v) => ({ ...v, gstin: e.target.value.toUpperCase() }))}
                      placeholder="e.g. 27ABCDE1234F1Z5" icon={FileText} />
                  </Field>
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-3xl border-slate-200">
              <CardContent className="p-6 md:p-8 space-y-5">
                <SectionHeader icon={Package} title="Product you’re looking for" hint="Be as specific as you can — category, colour, style, quantity." />
                <Field label="Product description *" error={errors.productWanted}
                  hint="Example: “Men's black leather formal Oxford, size 7-10, 200 pairs needed”">
                  <textarea rows={4} value={values.productWanted}
                    onChange={set('productWanted')}
                    placeholder="Describe the product you need…"
                    className={cn(
                      'w-full rounded-xl border-2 p-3 text-sm focus:outline-none focus:ring-4 focus:ring-blue-100',
                      errors.productWanted ? 'border-red-300 focus:border-red-500' : 'border-slate-200 focus:border-blue-500',
                    )} />
                </Field>
                <Field label="Target sourcing price / MRP *" error={errors.targetMrp}
                  hint="Per pair, in ₹ — the price at which you’d like to source.">
                  <TextInput type="number" value={values.targetMrp} onChange={set('targetMrp')} placeholder="e.g. 450" icon={IndianRupee} />
                </Field>

                <div>
                  <label className="text-xs uppercase tracking-widest font-bold text-slate-500 inline-flex items-center gap-1.5 mb-2">
                    <ImageIcon className="h-3.5 w-3.5" /> Product image(s) · up to {MAX_IMAGES}
                  </label>
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files) }}
                    onClick={() => fileInputRef.current?.click()}
                    className={cn(
                      'rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition',
                      dragOver ? 'border-blue-500 bg-blue-50' : 'border-slate-300 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50',
                    )}
                  >
                    <input ref={fileInputRef} type="file" accept="image/*" multiple hidden
                      onChange={(e) => addFiles(e.target.files)} />
                    <Upload className="h-8 w-8 mx-auto text-slate-400" />
                    <div className="mt-2 text-sm text-slate-700 font-semibold">Drop images here or tap to upload</div>
                    <div className="text-[11px] text-slate-500 mt-1">JPG / PNG / WEBP · up to 8 MB each</div>
                  </div>

                  {files.length > 0 && (
                    <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {files.map((f, i) => (
                        <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 bg-white group">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={f.preview} alt="" className="h-full w-full object-cover" />
                          <button type="button" onClick={(e) => { e.stopPropagation(); removeFile(i) }}
                            className="absolute top-1 right-1 h-6 w-6 rounded-full bg-red-500 hover:bg-red-600 text-white grid place-items-center opacity-90 group-hover:opacity-100 transition">
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <input type="text" name="website" tabIndex={-1} autoComplete="off"
              className="hidden" onChange={() => {}} />

            {globalError && (
              <div className="rounded-2xl border border-red-200 bg-red-50 text-red-800 px-4 py-3 text-sm inline-flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> {globalError}
              </div>
            )}

            <div className="flex flex-col sm:flex-row justify-end gap-3 items-center pt-2">
              <div className="text-xs text-slate-500 flex-1">
                By submitting, you agree that Procur may contact you on the above phone/email with matching offers.
              </div>
              <Button type="submit" disabled={submitting} size="lg"
                className="w-full sm:w-auto rounded-xl h-14 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-base shadow-lg shadow-blue-500/30 px-8">
                {submitting
                  ? <><Loader2 className="h-5 w-5 mr-2 animate-spin" /> Submitting…</>
                  : <>Submit requirement <ArrowRight className="h-5 w-5 ml-2" /></>}
              </Button>
            </div>
          </form>
        )}
      </div>

      <div className="mt-8">
        <Footer />
      </div>
    </div>
  )
}

function SuccessCard({ code, onNew }) {
  return (
    <Card className="rounded-3xl border-emerald-200 bg-gradient-to-br from-emerald-50 to-white">
      <CardContent className="p-8 md:p-12 text-center">
        <div className="h-16 w-16 rounded-full bg-emerald-500 grid place-items-center mx-auto shadow-lg shadow-emerald-500/30">
          <CheckCircle2 className="h-8 w-8 text-white" />
        </div>
        <h2 className="mt-4 text-2xl md:text-3xl font-bold text-slate-900">Requirement received 🙌</h2>
        <p className="mt-2 text-sm md:text-base text-slate-600 max-w-md mx-auto">
          Our sourcing team has been notified and will call you within 24 hours with matching sellers.
        </p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 font-mono text-sm font-bold text-emerald-800">
          Reference: {code}
        </div>
        <div className="mt-6 flex flex-col sm:flex-row justify-center gap-2">
          <Button onClick={onNew} variant="outline" className="rounded-xl">Submit another</Button>
          <Button asChild className="rounded-xl bg-blue-600 hover:bg-blue-700">
            <Link href="/">Back to home <ArrowRight className="h-4 w-4 ml-2" /></Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function SectionHeader({ icon: Icon, title, hint }) {
  return (
    <div className="flex items-start gap-3">
      <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-100 grid place-items-center shrink-0">
        <Icon className="h-5 w-5 text-blue-600" />
      </div>
      <div>
        <div className="text-sm md:text-base font-bold text-slate-900">{title}</div>
        {hint && <div className="text-xs text-slate-500 mt-0.5">{hint}</div>}
      </div>
    </div>
  )
}

function Field({ label, hint, error, children }) {
  return (
    <div>
      <label className="text-[11px] uppercase tracking-widest font-bold text-slate-500">{label}</label>
      <div className="mt-1">{children}</div>
      {hint && !error && <div className="mt-1 text-[11px] text-slate-500">{hint}</div>}
      {error && <div className="mt-1 text-[11px] text-red-600 font-semibold inline-flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {error}</div>}
    </div>
  )
}

function TextInput({ icon: Icon, ...rest }) {
  return (
    <div className="relative">
      {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />}
      <input {...rest}
        className={cn(
          'w-full h-11 rounded-xl border-2 border-slate-200 pr-3 text-sm focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
          Icon ? 'pl-10' : 'pl-3',
        )} />
    </div>
  )
}

function Stat({ icon: Icon, label }) {
  return (
    <div className="rounded-xl bg-white/10 backdrop-blur px-3 py-2 border border-white/15">
      <Icon className="h-4 w-4" />
      <div className="mt-1 text-[11px] font-semibold">{label}</div>
    </div>
  )
}
