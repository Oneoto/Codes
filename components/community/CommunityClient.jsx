'use client'
/**
 * Community page — interactive UI.
 *   Sections: Hero, Audience, Benefits, Pillars, Programmes, Upcoming Events
 *             (empty state), Registration Form, Guidelines, Stay Connected,
 *             FAQ, Final CTA.
 * Form posts to /api/community/register.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight, Users, Sparkles, CalendarClock, Mail, ShieldCheck, Send,
  CheckCircle2, AlertTriangle, Loader2, ChevronRight, Compass, MessagesSquare,
  Building2, Phone, MapPin, Globe, Clock, Store,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from '@/components/ui/select'
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionContent,
} from '@/components/ui/accordion'
import {
  AUDIENCES, BENEFITS, PILLARS, PROGRAMMES, GUIDELINES, FAQS,
  MEMBER_TYPES, PRIMARY_INTERESTS, EXPERIENCE_STAGES, CONTACT,
} from './data'

/* -------------------- helpers -------------------- */
function smoothScrollTo(id) {
  const el = document.getElementById(id)
  if (!el) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

/* -------------------- HERO -------------------- */
function Hero({ onJoin, onBenefits }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-cyan-500/25 blur-[140px]" />
        <div className="absolute -bottom-40 -right-40 h-[540px] w-[540px] rounded-full bg-purple-600/25 blur-[140px]" />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '30px 30px' }} />

      <div className="relative container pt-28 md:pt-36 pb-16 md:pb-24 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-cyan-200">
            <Users className="h-3 w-3" /> The Procur Community
          </div>
          <h1 className="mt-4 text-4xl md:text-6xl font-black tracking-tight leading-[1.05]">
            Commerce Grows <span className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-300 via-sky-300 to-purple-300">Stronger Together</span>
          </h1>
          <p className="mt-5 text-base md:text-lg text-slate-300 max-w-2xl leading-relaxed">
            Connect with manufacturers, retailers, D2C brands, creators and industry professionals. Exchange ideas, discover opportunities and help shape the future of B2B commerce.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={onJoin} className="h-12 px-6 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white font-bold shadow-lg shadow-cyan-600/25">
              Join the Community <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
            <button
              type="button"
              onClick={onBenefits}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 transition"
            >
              Explore Community Benefits
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          <HeroVisual />
        </div>
      </div>
    </section>
  )
}

/* Illustrative graphic — no fake member photographs. */
function HeroVisual() {
  const bubbles = [
    { Icon: Store,     tone: 'from-cyan-400 to-blue-500',    label: 'Retailer',       pos: 'top-4 left-4'    },
    { Icon: Building2, tone: 'from-emerald-400 to-teal-500', label: 'Manufacturer',   pos: 'top-8 right-4'   },
    { Icon: Sparkles,  tone: 'from-purple-400 to-pink-500',  label: 'Creator',        pos: 'bottom-24 left-2' },
    { Icon: Users,     tone: 'from-amber-400 to-orange-500', label: 'D2C Brand',      pos: 'bottom-4 right-6' },
    { Icon: MessagesSquare, tone: 'from-sky-400 to-indigo-500', label: 'Professional', pos: 'bottom-16 right-14' },
  ]
  return (
    <div className="relative aspect-square w-full max-w-md mx-auto">
      {/* Rings */}
      <div className="absolute inset-0 grid place-items-center">
        {[0.9, 0.7, 0.5, 0.3].map((s, i) => (
          <div key={i} className="absolute rounded-full border border-white/10"
               style={{ width: `${s * 100}%`, height: `${s * 100}%` }} />
        ))}
      </div>
      {/* Center Procur dot */}
      <div className="absolute inset-0 grid place-items-center">
        <div className="h-24 w-24 rounded-3xl bg-gradient-to-br from-white/20 to-white/5 border border-white/25 backdrop-blur grid place-items-center shadow-2xl">
          <div className="h-16 w-16 rounded-2xl bg-white grid place-items-center shadow-inner">
            <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
          </div>
        </div>
      </div>
      {/* Orbiting persona chips (static) */}
      {bubbles.map(({ Icon, tone, label, pos }) => (
        <div key={label} className={`absolute ${pos} rounded-2xl border border-white/15 bg-white/10 backdrop-blur px-3 py-2 flex items-center gap-2 shadow-lg`}>
          <div className={`h-8 w-8 rounded-lg bg-gradient-to-br ${tone} grid place-items-center text-white`}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="text-xs font-semibold text-white pr-1">{label}</span>
        </div>
      ))}
    </div>
  )
}

/* -------------------- AUDIENCE -------------------- */
function Audience() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
            <Compass className="h-3 w-3" /> Who’s Here
          </div>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">A Community Built for Every Part of Commerce</h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {AUDIENCES.map(({ Icon, title, body }) => (
            <div key={title} className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-blue-200 motion-reduce:transform-none motion-reduce:transition-none">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white grid place-items-center shadow-md">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- BENEFITS -------------------- */
function Benefits() {
  return (
    <section id="community-benefits" className="scroll-mt-24 bg-slate-50 py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
            <Sparkles className="h-3 w-3" /> Why Join?
          </div>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Learn, Connect and Build New Opportunities</h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map(({ Icon, title, body }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-md">
              <div className="h-10 w-10 rounded-lg bg-emerald-50 border border-emerald-100 grid place-items-center">
                <Icon className="h-5 w-5 text-emerald-700" />
              </div>
              <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- PILLARS -------------------- */
function Pillars() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">What We Build Together</h2>
          <p className="mt-3 text-slate-600">The four principles that guide how the Procur Community operates.</p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map(({ Icon, title, body }, i) => (
            <div key={title} className="relative rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 overflow-hidden">
              <div aria-hidden="true" className="absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/5 blur-2xl" />
              <div className="relative">
                <div className="text-[10px] font-bold uppercase tracking-[.24em] text-cyan-300">Pillar 0{i + 1}</div>
                <div className="mt-3 h-11 w-11 rounded-xl bg-white/10 border border-white/15 grid place-items-center">
                  <Icon className="h-5 w-5 text-cyan-300" />
                </div>
                <h3 className="mt-4 text-xl font-bold">{title}</h3>
                <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- PROGRAMMES -------------------- */
function Programmes({ onExpress }) {
  return (
    <section className="bg-slate-50 py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Community Programmes</h2>
          <p className="mt-3 text-slate-600">Recurring formats designed to help members learn, connect and collaborate.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROGRAMMES.map((p) => (
            <div key={p.key} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-md transition-shadow">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 border border-purple-100 text-purple-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest w-fit">
                Programme
              </div>
              <h3 className="mt-3 font-bold text-slate-900">{p.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed flex-1">{p.body}</p>
              <button
                type="button"
                onClick={() => onExpress(p.interest)}
                className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-300 hover:border-purple-400 hover:text-purple-700 h-10 px-4 text-sm font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 transition-colors w-fit"
              >
                Express Interest <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- UPCOMING EVENTS (empty state) -------------------- */
function UpcomingEvents({ onNotify }) {
  return (
    <section aria-labelledby="events-heading" className="bg-white py-16 md:py-24">
      <div className="container">
        <h2 id="events-heading" className="text-3xl md:text-4xl font-bold text-slate-900 tracking-tight max-w-2xl">Upcoming Community Events</h2>

        <div className="mt-10 rounded-3xl border-2 border-dashed border-slate-200 bg-gradient-to-br from-slate-50 to-white p-10 md:p-14 text-center">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-500 text-white grid place-items-center shadow-lg">
            <CalendarClock className="h-6 w-6" />
          </div>
          <h3 className="mt-5 text-xl md:text-2xl font-bold text-slate-900">New community events are being planned.</h3>
          <p className="mt-2 text-slate-600 max-w-xl mx-auto leading-relaxed">
            Join the Procur Community to receive updates when registrations open.
          </p>
          <div className="mt-6">
            <Button onClick={onNotify} className="h-11 rounded-full bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold px-6">
              Notify Me About Events <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------- REGISTRATION FORM -------------------- */
const INITIAL_FORM = {
  fullName: '', email: '', phone: '', organisation: '', city: '', state: '',
  website: '', memberType: '', primaryInterest: '', experienceStage: '',
  message: '', consent: false,
}

function RegistrationForm({ registerHook }) {
  const [values, setValues] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState('idle') // idle | submitting | success | error
  const [serverError, setServerError] = useState('')

  // Expose a way for parent (programme cards / events CTA) to preselect the interest.
  useEffect(() => {
    if (registerHook) registerHook.current = (interest) => {
      setValues((v) => ({ ...v, primaryInterest: interest }))
    }
  }, [registerHook])

  const setField = (name) => (event) => {
    const value = event?.target?.type === 'checkbox' ? event.target.checked : event?.target?.value ?? event
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e))
  }

  const validate = () => {
    const e = {}
    if (!values.fullName || values.fullName.trim().length < 2) e.fullName = 'Please enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))     e.email    = 'Please enter a valid email address.'
    const digits = values.phone.replace(/\D/g, '')
    if (!/^[6-9]\d{9}$/.test(digits.startsWith('91') && digits.length === 12 ? digits.slice(2) : digits)) {
      e.phone = 'Enter a 10-digit Indian mobile number.'
    }
    if (!values.city || values.city.trim().length < 2)         e.city     = 'Please enter your city.'
    if (!values.state || values.state.trim().length < 2)       e.state    = 'Please enter your state.'
    if (!MEMBER_TYPES.includes(values.memberType))             e.memberType = 'Please select who you are.'
    if (!PRIMARY_INTERESTS.includes(values.primaryInterest))   e.primaryInterest = 'Please select a primary interest.'
    if (!values.consent)                                       e.consent  = 'Consent is required to join the community.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const onSubmit = async (event) => {
    event.preventDefault()
    if (status === 'submitting') return
    setServerError('')
    if (!validate()) return
    setStatus('submitting')
    try {
      const res = await fetch('/api/community/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.ok) {
        setStatus('success')
        return
      }
      if (data.code === 'VALIDATION' && data.errors) {
        setErrors(data.errors)
        setStatus('idle')
        return
      }
      setServerError(data.error || 'We couldn’t submit your details right now. Please try again or contact us at D@procur.in.')
      setStatus('error')
    } catch {
      setServerError('We couldn’t submit your details right now. Please try again or contact us at D@procur.in.')
      setStatus('error')
    }
  }

  if (status === 'success') return <SuccessCard onReset={() => { setValues(INITIAL_FORM); setStatus('idle') }} />

  const busy = status === 'submitting'

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 md:grid-cols-2">
      <Field label="Full Name" required error={errors.fullName} id="c-fullName">
        <Input id="c-fullName" value={values.fullName} onChange={setField('fullName')} placeholder="Your full name" autoComplete="name" aria-invalid={!!errors.fullName} disabled={busy} />
      </Field>
      <Field label="Email Address" required error={errors.email} id="c-email">
        <Input id="c-email" type="email" value={values.email} onChange={setField('email')} placeholder="you@company.com" autoComplete="email" aria-invalid={!!errors.email} disabled={busy} />
      </Field>
      <Field label="Phone Number" required error={errors.phone} id="c-phone">
        <Input id="c-phone" inputMode="tel" value={values.phone} onChange={setField('phone')} placeholder="10-digit mobile number" autoComplete="tel-national" aria-invalid={!!errors.phone} disabled={busy} />
      </Field>
      <Field label="Business or Organisation Name" hint="Optional" id="c-org">
        <Input id="c-org" value={values.organisation} onChange={setField('organisation')} placeholder="Your business or organisation" autoComplete="organization" disabled={busy} />
      </Field>
      <Field label="City" required error={errors.city} id="c-city">
        <Input id="c-city" value={values.city} onChange={setField('city')} placeholder="e.g. Bengaluru" autoComplete="address-level2" aria-invalid={!!errors.city} disabled={busy} />
      </Field>
      <Field label="State" required error={errors.state} id="c-state">
        <Input id="c-state" value={values.state} onChange={setField('state')} placeholder="e.g. Karnataka" autoComplete="address-level1" aria-invalid={!!errors.state} disabled={busy} />
      </Field>
      <Field label="Website or LinkedIn Profile" hint="Optional" id="c-web">
        <Input id="c-web" value={values.website} onChange={setField('website')} placeholder="https://" autoComplete="url" disabled={busy} />
      </Field>

      <Field label="I am a" required error={errors.memberType} id="c-memberType">
        <Select value={values.memberType} onValueChange={(v) => setField('memberType')({ target: { value: v } })} disabled={busy}>
          <SelectTrigger id="c-memberType" aria-invalid={!!errors.memberType}><SelectValue placeholder="Select an option" /></SelectTrigger>
          <SelectContent>{MEMBER_TYPES.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
        </Select>
      </Field>

      <Field label="Primary Interest" required error={errors.primaryInterest} id="c-primaryInterest">
        <Select value={values.primaryInterest} onValueChange={(v) => setField('primaryInterest')({ target: { value: v } })} disabled={busy}>
          <SelectTrigger id="c-primaryInterest" aria-invalid={!!errors.primaryInterest}><SelectValue placeholder="What interests you most?" /></SelectTrigger>
          <SelectContent>{PRIMARY_INTERESTS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
        </Select>
      </Field>

      <Field label="Experience or Business Stage" hint="Optional" id="c-stage">
        <Select value={values.experienceStage} onValueChange={(v) => setField('experienceStage')({ target: { value: v } })} disabled={busy}>
          <SelectTrigger id="c-stage"><SelectValue placeholder="Select an option" /></SelectTrigger>
          <SelectContent>{EXPERIENCE_STAGES.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
        </Select>
      </Field>

      <div className="md:col-span-2">
        <Field label="Message" hint="Optional" id="c-message">
          <Textarea id="c-message" rows={4} value={values.message} onChange={setField('message')} placeholder="What would you like to learn, share or build with the community?" disabled={busy} />
        </Field>
      </div>

      <div className="md:col-span-2 flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4">
        <Checkbox id="c-consent" checked={values.consent} onCheckedChange={(v) => setField('consent')({ target: { checked: !!v } })} aria-invalid={!!errors.consent} disabled={busy} />
        <Label htmlFor="c-consent" className="text-sm text-slate-700 leading-relaxed font-normal cursor-pointer">
          I agree to Procur’s{' '}
          <Link href="/privacy-policy" className="font-semibold text-blue-700 underline underline-offset-2 hover:text-blue-900">Privacy Policy</Link>
          {' '}and consent to being contacted regarding community programmes and relevant updates.
        </Label>
      </div>
      {errors.consent && (
        <div className="md:col-span-2 -mt-3 flex items-center gap-1.5 text-xs text-red-600" role="alert">
          <AlertTriangle className="h-3.5 w-3.5" /> {errors.consent}
        </div>
      )}

      {serverError && (
        <div className="md:col-span-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-start gap-2" role="alert">
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
          <div>{serverError}</div>
        </div>
      )}

      <div className="md:col-span-2 pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs text-slate-500 leading-relaxed max-w-lg">
          Procur does not guarantee sales, leads, partnerships or event invitations. Membership is subject to community guidelines.
        </p>
        <Button type="submit" disabled={busy} className="h-12 min-w-[220px] rounded-full bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2">
          {busy
            ? (<><Loader2 className="h-4 w-4 animate-spin mr-2" /> Sending…</>)
            : (<>Join the Procur Community <Send className="h-4 w-4 ml-2" /></>)}
        </Button>
      </div>
    </form>
  )
}

function Field({ label, required, hint, error, id, children }) {
  return (
    <div>
      <Label htmlFor={id} className="text-xs font-semibold text-slate-700">
        {label} {required && <span className="text-red-500" aria-hidden="true">*</span>}
        {hint && <span className="ml-1 text-slate-400 font-normal">({hint})</span>}
      </Label>
      <div className="mt-1.5">{children}</div>
      {error && (
        <div className="mt-1.5 flex items-center gap-1.5 text-xs text-red-600" role="alert">
          <AlertTriangle className="h-3.5 w-3.5" /> {error}
        </div>
      )}
    </div>
  )
}

function SuccessCard({ onReset }) {
  return (
    <div className="rounded-3xl border border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-cyan-50 p-8 md:p-12 text-center">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white grid place-items-center shadow-lg">
        <CheckCircle2 className="h-7 w-7" />
      </div>
      <h3 className="mt-5 text-2xl md:text-3xl font-bold text-slate-900">Welcome to the Procur Community!</h3>
      <p className="mt-3 text-slate-600 max-w-xl mx-auto leading-relaxed">
        Thank you for introducing yourself. Our team will review your details and share relevant community updates and opportunities.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/#marketplace" className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold px-5 py-2.5 text-sm shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2">
          Explore the Marketplace <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/" className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 hover:bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2">
          Return to Home
        </Link>
        <button type="button" onClick={onReset} className="text-xs text-slate-500 underline underline-offset-2 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 rounded">
          Submit another registration
        </button>
      </div>
    </div>
  )
}

function FormSection({ registerHook }) {
  return (
    <section id="join-community" className="scroll-mt-24 bg-slate-50 py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-800 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
            <Users className="h-3 w-3" /> Join the Community
          </div>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Introduce Yourself to Procur</h2>
          <p className="mt-3 text-slate-600">Tell us a little about yourself and what you would like to explore through the Procur Community.</p>
        </div>
        <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 md:p-10 shadow-sm">
          <RegistrationForm registerHook={registerHook} />
        </div>
      </div>
    </section>
  )
}

/* -------------------- GUIDELINES -------------------- */
function Guidelines() {
  return (
    <section className="bg-white py-16 md:py-20">
      <div className="container">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-700">
              <ShieldCheck className="h-3 w-3" /> Guidelines
            </div>
            <h2 className="mt-3 text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Community Guidelines</h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              A short list of principles that keep the community safe, respectful and useful for everyone.
            </p>
          </div>
          <div className="lg:col-span-8">
            <ul className="grid sm:grid-cols-2 gap-3">
              {GUIDELINES.map((g) => (
                <li key={g} className="flex gap-3 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="shrink-0 h-8 w-8 rounded-lg bg-blue-50 border border-blue-100 grid place-items-center">
                    <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  </div>
                  <span className="text-sm text-slate-700 leading-relaxed">{g}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-slate-500">
              Procur may restrict participation when conduct creates safety, legal or community-integrity concerns.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------- STAY CONNECTED -------------------- */
function StayConnected() {
  return (
    <section className="bg-slate-50 py-16 md:py-20">
      <div className="container">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 md:p-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Stay Connected</h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Community members may receive relevant updates about Procur programmes, events, resources and collaboration opportunities.
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap gap-3 lg:justify-end">
            <a
              href="mailto:D@procur.in?subject=Procur%20Community%20Enquiry"
              className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2"
            >
              <Mail className="h-4 w-4" /> Email the Community Team
            </a>
            <Link
              href="/creator-connect"
              className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
            >
              <Sparkles className="h-4 w-4" /> Explore Creator Connect
            </Link>
            <Link
              href="/#marketplace"
              className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
            >
              <Store className="h-4 w-4" /> Explore the Marketplace
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------- FAQ -------------------- */
function FAQ() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
            <MessagesSquare className="h-3 w-3" /> FAQ
          </div>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Common questions</h2>
        </div>
        <div className="mt-8 max-w-3xl">
          <Accordion type="single" collapsible className="w-full">
            {FAQS.map((f, i) => (
              <AccordionItem key={i} value={`item-${i}`} className="border-b border-slate-200">
                <AccordionTrigger className="text-left font-semibold text-slate-900 hover:no-underline">{f.q}</AccordionTrigger>
                <AccordionContent className="text-slate-700 leading-relaxed">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  )
}

/* -------------------- FINAL CTA -------------------- */
function FinalCTA({ onJoin }) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-cyan-700 via-indigo-700 to-purple-700 text-white py-16 md:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-20"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '30px 30px' }} />
      <div className="relative container text-center max-w-3xl mx-auto">
        <h2 className="text-3xl md:text-5xl font-black tracking-tight">Let’s Build the Future of Commerce Together</h2>
        <p className="mt-4 text-blue-100 text-base md:text-lg leading-relaxed">
          Join a growing ecosystem of people working across manufacturing, retail, brands, technology, content and operations.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" onClick={onJoin} className="h-12 px-7 rounded-full bg-white text-cyan-800 hover:bg-cyan-50 font-bold shadow-xl">
            Join the Community <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
          <a href="mailto:D@procur.in?subject=Procur%20Community%20Enquiry" className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-6 text-sm font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:ring-offset-2 focus-visible:ring-offset-cyan-700">
            <Mail className="h-4 w-4" /> Contact Us
          </a>
        </div>
      </div>
    </section>
  )
}

/* -------------------- ROOT -------------------- */
export default function CommunityClient() {
  // A ref that the RegistrationForm registers, allowing parent sections to
  // preselect the Primary Interest before scrolling to the form.
  const preselectRef = useRef(null)

  const scrollToForm = useCallback(() => smoothScrollTo('join-community'), [])
  const scrollToBenefits = useCallback(() => smoothScrollTo('community-benefits'), [])

  const goToFormWithInterest = useCallback((interest) => {
    if (preselectRef.current) preselectRef.current(interest)
    // Give React a tick to apply the state update before scrolling.
    setTimeout(() => smoothScrollTo('join-community'), 40)
  }, [])

  return (
    <main id="community">
      <Hero onJoin={scrollToForm} onBenefits={scrollToBenefits} />
      <Audience />
      <Benefits />
      <Pillars />
      <Programmes onExpress={goToFormWithInterest} />
      <UpcomingEvents onNotify={() => goToFormWithInterest('Events and Workshops')} />
      <FormSection registerHook={preselectRef} />
      <Guidelines />
      <StayConnected />
      <FAQ />
      <FinalCTA onJoin={scrollToForm} />
    </main>
  )
}
