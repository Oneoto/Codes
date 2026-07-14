'use client'
/**
 * Creator Registration Form
 * --------------------------
 * A single, five-section card powered by React Hook Form + Zod.
 * Uploads (portfolio images, media kit PDF) hit /api/uploads with the
 * appropriate `kind`. Submission POSTs the normalised payload to
 * /api/creator/register and shows a friendly success animation with the
 * assigned creator code.
 */
import { useState, useMemo, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Loader2, CheckCircle2, User, Mail, Phone, MapPin, Calendar, Globe, Link as LinkIcon,
  Users, Sparkles, Palette, Award, Upload, FileText, ImagePlus, X, AlertCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { PLATFORM_OPTIONS, LANGUAGE_OPTIONS, CREATOR_CATEGORIES } from './config'

const URL_RE = /^https?:\/\/.+/i

const schema = z.object({
  fullName: z.string().min(2, 'Please enter your full name.').max(120),
  email:    z.string().email('Enter a valid email address.').max(200),
  phone:    z.string().regex(/^\d{10}$/, 'Enter a 10-digit mobile number.'),
  city:     z.string().min(2, 'City is required.').max(80),
  state:    z.string().min(2, 'State is required.').max(80),
  dob:      z.string().optional().or(z.literal('')),

  primaryPlatform: z.string().min(1, 'Choose a primary platform.'),
  profileUrl:      z.string().regex(URL_RE, 'Provide a full profile URL (https://…)'),
  followers:       z.coerce.number().min(0, 'Followers must be zero or more.').max(1_000_000_000),
  monthlyReach:    z.coerce.number().min(0).max(1_000_000_000),
  engagementRate:  z.coerce.number().min(0).max(100),
  contentLanguage: z.string().min(1),
  contentCategory: z.string().min(1, 'Pick a content category.'),
  yearsExperience: z.coerce.number().min(0).max(60),

  previousBrands:   z.string().max(800).optional().or(z.literal('')),
  portfolioWebsite: z.string().max(300).optional().or(z.literal('')),

  aboutYou: z.string().min(40, 'Tell us at least a couple of sentences (min 40 chars).').max(2000),

  confirmAccurate: z.boolean().refine((v) => v === true, 'You must confirm the information is accurate.'),
  acceptTerms:     z.boolean().refine((v) => v === true, 'Please accept the Terms & Privacy Policy.'),
})

const defaults = {
  fullName: '', email: '', phone: '', city: '', state: '', dob: '',
  primaryPlatform: 'instagram', profileUrl: '',
  followers: 0, monthlyReach: 0, engagementRate: 0,
  contentLanguage: 'English', contentCategory: 'instagram_creator',
  yearsExperience: 0,
  previousBrands: '', portfolioWebsite: '',
  aboutYou: '',
  confirmAccurate: false, acceptTerms: false,
}

export default function RegistrationForm() {
  const [portfolio, setPortfolio] = useState([])   // [{ key, url, name }]
  const [mediaKit,  setMediaKit]  = useState(null) // { key, url, name }
  const [uploading, setUploading] = useState({ portfolio: false, mediaKit: false })
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(null)   // { code, fullName, email }

  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm({
    resolver: zodResolver(schema), defaultValues: defaults, mode: 'onBlur',
  })

  const values = watch()
  const aboutCount = String(values.aboutYou || '').length

  async function onSubmit(data) {
    setServerError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/creator/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          portfolioUrls: portfolio.map((p) => p.url),
          mediaKitUrl: mediaKit?.url || null,
        }),
      })
      const d = await res.json().catch(() => ({}))
      if (!res.ok || !d.ok) {
        setServerError(d.error || 'Something went wrong. Please try again.')
        return
      }
      setSuccess(d.creator)
      window.scrollTo({ top: document.getElementById('registration-form')?.offsetTop - 100, behavior: 'smooth' })
    } catch (e) {
      setServerError(e.message || 'Network error. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  if (success) return <SuccessCard creator={success} />

  return (
    <form
      id="registration-form"
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-3xl bg-white/95 backdrop-blur ring-1 ring-slate-200 shadow-[0_1px_2px_rgba(15,23,42,.04),0_28px_60px_-25px_rgba(15,23,42,.24)] overflow-hidden"
    >
      <div className="p-6 md:p-10 space-y-10">
        <FormSection num={1} title="Personal details" icon={User}>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Full name *" error={errors.fullName?.message}>
              <input {...register('fullName')} placeholder="e.g. Aarohi Sharma" className={inputCls(errors.fullName)} />
            </Field>
            <Field label="Email *" error={errors.email?.message} icon={Mail}>
              <input type="email" {...register('email')} placeholder="you@domain.com" className={inputCls(errors.email)} />
            </Field>
            <Field label="Mobile (10 digit) *" error={errors.phone?.message} icon={Phone}>
              <input inputMode="numeric" maxLength={10}
                {...register('phone')} placeholder="9876543210"
                onInput={(e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10) }}
                className={inputCls(errors.phone)} />
            </Field>
            <Field label="City *" error={errors.city?.message} icon={MapPin}>
              <input {...register('city')} placeholder="Bengaluru" className={inputCls(errors.city)} />
            </Field>
            <Field label="State *" error={errors.state?.message}>
              <input {...register('state')} placeholder="Karnataka" className={inputCls(errors.state)} />
            </Field>
            <Field label="Date of birth (optional)" icon={Calendar}>
              <input type="date" {...register('dob')} className={inputCls()} />
            </Field>
          </div>
        </FormSection>

        <FormSection num={2} title="Creator details" icon={Sparkles}>
          <div className="grid md:grid-cols-2 gap-4">
            <Field label="Primary platform *" error={errors.primaryPlatform?.message} icon={Globe}>
              <select {...register('primaryPlatform')} className={inputCls(errors.primaryPlatform)}>
                {PLATFORM_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </Field>
            <Field label="Profile URL *" error={errors.profileUrl?.message} icon={LinkIcon}>
              <input {...register('profileUrl')} placeholder="https://instagram.com/you" className={inputCls(errors.profileUrl)} />
            </Field>
            <Field label="Followers *" error={errors.followers?.message} icon={Users}>
              <input type="number" min={0} {...register('followers')} placeholder="50000" className={inputCls(errors.followers)} />
            </Field>
            <Field label="Average monthly reach" error={errors.monthlyReach?.message}>
              <input type="number" min={0} {...register('monthlyReach')} placeholder="150000" className={inputCls(errors.monthlyReach)} />
            </Field>
            <Field label="Average engagement rate (%)" error={errors.engagementRate?.message}>
              <input type="number" step="0.1" min={0} max={100} {...register('engagementRate')} placeholder="4.2" className={inputCls(errors.engagementRate)} />
            </Field>
            <Field label="Years of experience" error={errors.yearsExperience?.message}>
              <input type="number" min={0} max={60} {...register('yearsExperience')} placeholder="3" className={inputCls(errors.yearsExperience)} />
            </Field>
            <Field label="Content language" error={errors.contentLanguage?.message}>
              <select {...register('contentLanguage')} className={inputCls(errors.contentLanguage)}>
                {LANGUAGE_OPTIONS.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
            <Field label="Content category *" error={errors.contentCategory?.message} icon={Palette}>
              <select {...register('contentCategory')} className={inputCls(errors.contentCategory)}>
                {CREATOR_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </Field>
          </div>
        </FormSection>

        <FormSection num={3} title="Portfolio" icon={ImagePlus}>
          <p className="text-sm text-slate-500 -mt-1">Upload up to 6 sample images and an optional media kit PDF (max 16MB).</p>

          <PortfolioUploader
            files={portfolio}
            setFiles={setPortfolio}
            busy={uploading.portfolio}
            setBusy={(b) => setUploading((u) => ({ ...u, portfolio: b }))}
          />

          <MediaKitUploader
            file={mediaKit}
            setFile={setMediaKit}
            busy={uploading.mediaKit}
            setBusy={(b) => setUploading((u) => ({ ...u, mediaKit: b }))}
          />

          <div className="grid md:grid-cols-2 gap-4 pt-2">
            <Field label="Previous brand collaborations" error={errors.previousBrands?.message}>
              <textarea rows={2} {...register('previousBrands')} placeholder="e.g. Nike India, Puma, Bata, Adidas" className={inputCls(errors.previousBrands, 'resize-none')} />
            </Field>
            <Field label="Portfolio website (optional)" icon={Globe} error={errors.portfolioWebsite?.message}>
              <input {...register('portfolioWebsite')} placeholder="https://yourportfolio.com" className={inputCls(errors.portfolioWebsite)} />
            </Field>
          </div>
        </FormSection>

        <FormSection num={4} title="About you" icon={Award}>
          <Field label={`Pitch (min 40 chars) — ${aboutCount} typed`} error={errors.aboutYou?.message}>
            <textarea rows={5} {...register('aboutYou')} placeholder="Tell us about yourself and why brands should collaborate with you." className={inputCls(errors.aboutYou, 'resize-none')} />
          </Field>
        </FormSection>

        <FormSection num={5} title="Agreement" icon={CheckCircle2}>
          <div className="space-y-3">
            <Check {...register('confirmAccurate')} error={errors.confirmAccurate?.message}
              label="I confirm the information above is accurate." />
            <Check {...register('acceptTerms')} error={errors.acceptTerms?.message}
              label={<>I agree to the <a href="/legal/terms" className="text-blue-700 hover:underline">Terms</a> and <a href="/legal/privacy" className="text-blue-700 hover:underline">Privacy Policy</a>.</>} />
          </div>
        </FormSection>

        {serverError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex items-start gap-2 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="pt-2">
          <motion.button
            whileHover={{ scale: submitting ? 1 : 1.01 }}
            whileTap={{ scale: submitting ? 1 : 0.99 }}
            type="submit"
            disabled={submitting || uploading.portfolio || uploading.mediaKit}
            className={cn(
              'w-full h-14 rounded-2xl text-white font-bold text-base transition-all inline-flex items-center justify-center gap-2',
              'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700',
              'shadow-[0_1px_2px_rgba(37,99,235,.35),0_18px_36px_-14px_rgba(37,99,235,.6)]',
              'disabled:opacity-60 disabled:cursor-not-allowed',
            )}
          >
            {submitting ? <><Loader2 className="h-5 w-5 animate-spin" /> Submitting…</> : <>Become a Procur Creator <Sparkles className="h-4 w-4" /></>}
          </motion.button>
          <p className="mt-3 text-center text-xs text-slate-500">Application review typically takes 2–3 business days.</p>
        </div>
      </div>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/*  Sub components                                                    */
/* ------------------------------------------------------------------ */

function FormSection({ num, title, icon: Icon, children }) {
  return (
    <section>
      <header className="flex items-center gap-3 mb-4">
        <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 grid place-items-center text-white text-sm font-bold shadow-sm">
          {num}
        </div>
        <div>
          <div className="text-[11px] uppercase tracking-widest text-slate-500 font-bold">Step {num}</div>
          <div className="text-lg md:text-xl font-bold text-slate-900 inline-flex items-center gap-1.5">{Icon && <Icon className="h-4 w-4 text-blue-600" />} {title}</div>
        </div>
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function Field({ label, error, icon: Icon, children }) {
  return (
    <label className="block">
      <span className="text-[11px] font-bold uppercase tracking-widest text-slate-600 inline-flex items-center gap-1.5">
        {Icon && <Icon className="h-3 w-3 text-slate-400" />} {label}
      </span>
      <div className="mt-1.5">{children}</div>
      {error && <div className="mt-1 text-[11px] text-red-600 inline-flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {error}</div>}
    </label>
  )
}

function inputCls(err, extra) {
  return cn(
    'w-full h-11 rounded-xl border bg-white px-3 text-sm outline-none transition',
    err ? 'border-red-300 bg-red-50 focus:ring-4 focus:ring-red-100' : 'border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100',
    extra,
  )
}

const Check = ({ label, error, ...rest }) => (
  <div>
    <label className="flex items-start gap-2 cursor-pointer">
      <input type="checkbox" {...rest}
        className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-4 focus:ring-blue-100" />
      <span className="text-sm text-slate-700 leading-relaxed">{label}</span>
    </label>
    {error && <div className="mt-1 text-[11px] text-red-600 pl-6">{error}</div>}
  </div>
)

/* ------------------------------------------------------------------ */
/*  Uploaders                                                         */
/* ------------------------------------------------------------------ */

async function uploadFiles(files, { kind = 'image' } = {}) {
  const fd = new FormData()
  for (const f of files) fd.append('files', f)
  fd.append('kind', kind)
  fd.append('prefix', kind === 'document' ? 'creators/docs' : 'creators/portfolio')
  const res = await fetch('/api/uploads', { method: 'POST', credentials: 'include', body: fd })
  const d = await res.json().catch(() => ({}))
  if (!res.ok || !d.ok) throw new Error(d.error || 'Upload failed.')
  return d.files
}

function PortfolioUploader({ files, setFiles, busy, setBusy }) {
  const inputRef = useRef(null)
  const [err, setErr] = useState('')

  async function onChange(e) {
    const picked = Array.from(e.target.files || [])
    if (files.length + picked.length > 6) { setErr('You can upload up to 6 portfolio images.'); return }
    setErr('')
    setBusy(true)
    try {
      const uploaded = await uploadFiles(picked, { kind: 'image' })
      setFiles([...files, ...uploaded])
    } catch (e) { setErr(e.message || 'Upload failed.') }
    finally { setBusy(false); if (inputRef.current) inputRef.current.value = '' }
  }

  return (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-widest text-slate-600 inline-flex items-center gap-1.5">
        <ImagePlus className="h-3 w-3 text-slate-400" /> Portfolio images ({files.length}/6)
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {files.map((f) => (
          <div key={f.key} className="relative h-20 w-20 rounded-xl overflow-hidden ring-1 ring-slate-200 bg-slate-100">
            <img src={f.url} alt={f.name} className="h-full w-full object-cover" />
            <button type="button" onClick={() => setFiles(files.filter((x) => x.key !== f.key))}
              className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-black/60 text-white grid place-items-center hover:bg-black">
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {files.length < 6 && (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
            className="h-20 w-20 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/50 grid place-items-center text-slate-500 hover:text-blue-600 transition-colors disabled:opacity-50">
            {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={onChange} />
      {err && <div className="mt-1 text-[11px] text-red-600 inline-flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {err}</div>}
    </div>
  )
}

function MediaKitUploader({ file, setFile, busy, setBusy }) {
  const inputRef = useRef(null)
  const [err, setErr] = useState('')

  async function onChange(e) {
    const picked = Array.from(e.target.files || [])
    if (picked.length === 0) return
    setErr('')
    setBusy(true)
    try {
      const [uploaded] = await uploadFiles(picked, { kind: 'document' })
      setFile(uploaded)
    } catch (e) { setErr(e.message || 'Upload failed.') }
    finally { setBusy(false); if (inputRef.current) inputRef.current.value = '' }
  }

  return (
    <div>
      <div className="text-[11px] font-bold uppercase tracking-widest text-slate-600 inline-flex items-center gap-1.5">
        <FileText className="h-3 w-3 text-slate-400" /> Media kit (PDF, optional)
      </div>
      <div className="mt-2">
        {file ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <FileText className="h-5 w-5 text-emerald-700 shrink-0" />
            <div className="min-w-0 flex-1">
              <a href={file.url} target="_blank" rel="noopener" className="text-sm font-semibold text-emerald-900 hover:underline truncate block">{file.name}</a>
              <div className="text-[11px] text-emerald-800">Uploaded successfully.</div>
            </div>
            <button type="button" onClick={() => setFile(null)}
              className="h-7 w-7 rounded-md text-emerald-700 hover:bg-emerald-100 grid place-items-center">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy}
            className="w-full h-16 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/50 grid place-items-center text-slate-500 hover:text-blue-600 transition-colors disabled:opacity-50">
            {busy ? <div className="inline-flex items-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Uploading…</div> :
              <div className="inline-flex items-center gap-2 text-sm font-semibold"><Upload className="h-4 w-4" /> Upload media kit PDF</div>}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" hidden onChange={onChange} />
      {err && <div className="mt-1 text-[11px] text-red-600 inline-flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {err}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Success state                                                     */
/* ------------------------------------------------------------------ */

function SuccessCard({ creator }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-blue-50 ring-1 ring-emerald-100 shadow-[0_1px_2px_rgba(15,23,42,.04),0_28px_60px_-25px_rgba(15,23,42,.24)] p-8 md:p-14 text-center"
    >
      <motion.div
        initial={{ scale: 0 }} animate={{ scale: 1 }}
        transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.1 }}
        className="mx-auto h-20 w-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center shadow-lg shadow-emerald-500/30"
      >
        <CheckCircle2 className="h-10 w-10 text-white" strokeWidth={3} />
      </motion.div>
      <h3 className="mt-6 text-2xl md:text-3xl font-bold text-slate-900">Welcome to Procur Creator Connect!</h3>
      <p className="mt-3 text-slate-600 max-w-xl mx-auto">
        Thanks, <strong>{creator.fullName.split(' ')[0]}</strong>. Your application is with our team now — we typically respond within 2–3 business days at <strong>{creator.email}</strong>.
      </p>
      <div className="mt-8 inline-block rounded-2xl bg-white ring-1 ring-slate-200 px-6 py-4">
        <div className="text-[11px] uppercase tracking-widest text-slate-500 font-bold">Your Creator ID</div>
        <div className="mt-1 text-2xl font-black font-mono text-blue-700 tracking-wider">{creator.code}</div>
        <div className="mt-1 text-[11px] text-slate-500">Status: <span className="font-semibold text-amber-700">Pending Review</span></div>
      </div>
      <div className="mt-8 flex flex-wrap gap-3 justify-center">
        <a href="/" className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full border border-slate-200 text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors">Back to home</a>
        <a href="mailto:hello@procur.in" className="inline-flex items-center gap-1.5 h-11 px-6 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">Contact team</a>
      </div>
    </motion.div>
  )
}
