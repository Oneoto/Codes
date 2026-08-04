'use client'
export const dynamic = 'force-dynamic';

import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, BadgeCheck, TrendingUp,
  Loader2, AlertCircle, CheckCircle2, Phone, Smartphone, Sparkles
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '@/components/ui/input-otp'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { cn } from '@/lib/utils'

/* ------------------------------ schemas ------------------------------ */
const emailSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  remember: z.boolean().optional(),
})

const mobileSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile'),
})

/* ------------------------------ FLOATING INPUT ------------------------------ */
function FloatingInput({ label, icon: Icon, right, error, className, ...props }) {
  const [focused, setFocused] = useState(false)
  const active = focused || (props.value !== undefined && props.value !== '')
  return (
    <div>
      <motion.div
        animate={error ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className={cn(
          'relative rounded-xl border bg-white transition-all',
          focused ? 'border-blue-600 ring-4 ring-blue-100' : 'border-slate-200',
          error && 'border-red-500 ring-4 ring-red-50',
          className,
        )}
      >
        {Icon && <Icon className={cn('absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4', focused ? 'text-blue-600' : 'text-slate-400')} />}
        <input
          {...props}
          onFocus={(e) => { setFocused(true); props.onFocus?.(e) }}
          onBlur={(e) => { setFocused(false); props.onBlur?.(e) }}
          placeholder=" "
          className={cn(
            'peer w-full bg-transparent outline-none text-sm text-slate-900 h-12 rounded-xl',
            Icon ? 'pl-10' : 'pl-3.5',
            right ? 'pr-11' : 'pr-3.5',
            'pt-4 pb-1'
          )}
        />
        <label className={cn(
          'pointer-events-none absolute transition-all',
          Icon ? 'left-10' : 'left-3.5',
          active ? 'top-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500' : 'top-1/2 -translate-y-1/2 text-sm text-slate-500',
          focused && 'text-blue-600',
          error && 'text-red-600'
        )}>{label}</label>
        {right}
      </motion.div>
      <div className="h-5 mt-1 px-1">
        {error && <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {error}</motion.div>}
      </div>
    </div>
  )
}

/* ------------------------------ TABS ------------------------------ */
function ModeTabs({ mode, setMode }) {
  return (
    <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 mb-6">
      {[
        { id: 'email', label: 'Email' },
        { id: 'mobile', label: 'Mobile OTP' },
      ].map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => setMode(t.id)}
          className={cn(
            'relative px-3 py-2 text-sm font-medium rounded-lg transition-colors',
            mode === t.id ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
          )}
        >
          {mode === t.id && (
            <motion.div layoutId="tab-pill" className="absolute inset-0 bg-white rounded-lg shadow-sm" transition={{ type: 'spring', stiffness: 380, damping: 30 }} />
          )}
          <span className="relative flex items-center justify-center gap-1.5">
            {t.id === 'email' ? <Mail className="h-3.5 w-3.5" /> : <Smartphone className="h-3.5 w-3.5" />}
            {t.label}
          </span>
        </button>
      ))}
    </div>
  )
}

/* ------------------------------ EMAIL FORM ------------------------------ */
function EmailForm({ onSuccess, initialEmail = '' }) {
  const [showPwd, setShowPwd] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  const { register, handleSubmit, watch, formState: { errors, isValid } } = useForm({
    resolver: zodResolver(emailSchema), mode: 'onChange',
    defaultValues: { email: initialEmail, password: '', remember: true },
  })
  const values = watch()

  async function onSubmit(v) {
    setServerError(''); setSubmitting(true)
    try {
      const r = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(v) })
      const j = await r.json()
      if (!r.ok || !j.ok) { setServerError(j.error || 'Sign-in failed'); return }
      onSuccess(j.user)
    } catch (e) { setServerError('Network error. Please try again.') }
    finally { setSubmitting(false) }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-1" noValidate>
      <FloatingInput
        label="Email address" icon={Mail} type="email" autoComplete="email"
        {...register('email')} value={values.email} error={errors.email?.message}
      />
      <FloatingInput
        label="Password" icon={Lock} autoComplete="current-password"
        type={showPwd ? 'text' : 'password'}
        right={<button type="button" onClick={() => setShowPwd((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-100 text-slate-500" aria-label={showPwd ? 'Hide password' : 'Show password'}>{showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>}
        {...register('password')} value={values.password} error={errors.password?.message}
      />

      <div className="flex items-center justify-between pb-3">
        <label className="flex items-center gap-2 cursor-pointer">
          <Checkbox {...register('remember')} defaultChecked className="h-4 w-4" />
          <span className="text-xs text-slate-600 font-medium">Remember me</span>
        </label>
        <a href="/forgot-password" className="text-xs font-semibold text-blue-600 hover:text-blue-700">Forgot password?</a>
      </div>

      <AnimatePresence>
        {serverError && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-3">
            <Alert variant="destructive" className="rounded-xl border-red-200 bg-red-50 text-red-700">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      <Button type="submit" disabled={!isValid || submitting} size="lg"
        className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-base font-semibold shadow-lg shadow-blue-600/25 disabled:opacity-50">
        {submitting ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Signing in…</> : <>Sign In <ArrowRight className="ml-2 h-4 w-4" /></>}
      </Button>
    </form>
  )
}

/* ------------------------------ MOBILE FORM ------------------------------ */
function MobileForm({ onSuccess, initialMobile = '' }) {
  const [step, setStep] = useState('phone') // phone | otp
  const [mobile, setMobile] = useState(initialMobile || '')
  const [otp, setOtp] = useState('')
  const [sending, setSending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')
  const [countdown, setCountdown] = useState(0)
  const timer = useRef(null)

  const phoneForm = useForm({ resolver: zodResolver(mobileSchema), mode: 'onChange', defaultValues: { mobile: initialMobile || '' } })

  useEffect(() => () => { if (timer.current) clearInterval(timer.current) }, [])

  function startCountdown() {
    setCountdown(30)
    if (timer.current) clearInterval(timer.current)
    timer.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(timer.current); return 0 }
        return c - 1
      })
    }, 1000)
  }

  async function sendOtp(values) {
    setError(''); setSending(true)
    try {
      const m = values?.mobile || mobile
      setMobile(m)
      const r = await fetch('/api/auth/otp-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mobile: m }) })
      const j = await r.json()
      if (!r.ok || !j.ok) { setError(j.error || 'Unable to send OTP'); return }
      setStep('otp'); startCountdown()
    } catch { setError('Network error. Please try again.') }
    finally { setSending(false) }
  }

  async function verifyOtp() {
    if (otp.length !== 6) { setError('Enter the 6-digit code'); return }
    setError(''); setVerifying(true)
    try {
      const r = await fetch('/api/auth/otp-verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ mobile, otp }) })
      const j = await r.json()
      if (!r.ok || !j.ok) { setError(j.error || 'OTP verification failed'); return }
      onSuccess(j.user)
    } catch { setError('Network error. Please try again.') }
    finally { setVerifying(false) }
  }

  if (step === 'phone') {
    return (
      <form onSubmit={phoneForm.handleSubmit(sendOtp)} className="space-y-1" noValidate>
        <FloatingInput
          label="Mobile Number" icon={Phone} inputMode="numeric" maxLength={10}
          {...phoneForm.register('mobile')}
          value={phoneForm.watch('mobile')}
          onChange={(e) => phoneForm.setValue('mobile', e.target.value.replace(/\D/g, '').slice(0, 10), { shouldValidate: true })}
          error={phoneForm.formState.errors.mobile?.message}
        />
        <p className="text-xs text-slate-500 -mt-3 mb-3">We&apos;ll text you a 6-digit code to verify · <span className="font-mono text-slate-600">+91</span></p>

        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-3">
              <Alert variant="destructive" className="rounded-xl border-red-200 bg-red-50 text-red-700">
                <AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription>
              </Alert>
            </motion.div>
          )}
        </AnimatePresence>

        <Button type="submit" disabled={!phoneForm.formState.isValid || sending} size="lg"
          className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-base font-semibold shadow-lg shadow-blue-600/25 disabled:opacity-50">
          {sending ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending OTP…</> : <>Send OTP <ArrowRight className="ml-2 h-4 w-4" /></>}
        </Button>
      </form>
    )
  }

  return (
    <motion.div initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}>
      <div className="text-center mb-5">
        <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 grid place-items-center mb-3">
          <Smartphone className="h-5 w-5 text-blue-600" />
        </div>
        <div className="text-sm text-slate-700 font-medium">Enter the 6-digit code sent to</div>
        <div className="text-sm text-slate-900 font-semibold font-mono mt-0.5">+91-{mobile}</div>
        <button type="button" onClick={() => setStep('phone')} className="text-xs text-blue-600 hover:text-blue-700 mt-1 font-medium">Change number</button>
      </div>

      <div className="flex justify-center mb-4">
        <InputOTP maxLength={6} value={otp} onChange={setOtp} autoFocus>
          <InputOTPGroup><InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} /></InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup><InputOTPSlot index={3} /><InputOTPSlot index={4} /><InputOTPSlot index={5} /></InputOTPGroup>
        </InputOTP>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mb-3">
            <Alert variant="destructive" className="rounded-xl border-red-200 bg-red-50 text-red-700">
              <AlertCircle className="h-4 w-4" /><AlertDescription>{error}</AlertDescription>
            </Alert>
          </motion.div>
        )}
      </AnimatePresence>

      <Button type="button" onClick={verifyOtp} disabled={otp.length !== 6 || verifying} size="lg"
        className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-base font-semibold shadow-lg shadow-blue-600/25 disabled:opacity-50">
        {verifying ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Verifying…</> : <>Verify &amp; Continue <ArrowRight className="ml-2 h-4 w-4" /></>}
      </Button>

      <div className="mt-4 text-center text-xs text-slate-500">
        {countdown > 0 ? (
          <>Resend OTP in <span className="font-semibold text-slate-800">{countdown}s</span></>
        ) : (
          <button type="button" onClick={() => sendOtp({ mobile })} disabled={sending} className="font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50">
            {sending ? 'Sending…' : 'Resend OTP'}
          </button>
        )}
      </div>
    </motion.div>
  )
}

/* ------------------------------ SOCIAL BUTTONS ------------------------------ */
function SocialButton({ provider, icon, label, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="group relative w-full h-11 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-sm font-medium text-slate-700 transition-all"
      aria-label={`Continue with ${label}`}
    >
      {icon}
      <span>Continue with {label}</span>
      {disabled && (
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-semibold uppercase tracking-wider text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">Soon</span>
      )}
    </button>
  )
}

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
    <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.4-1.7 4.1-5.5 4.1-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.9 3.7 14.6 2.7 12 2.7 6.9 2.7 2.7 6.9 2.7 12s4.2 9.3 9.3 9.3c5.4 0 8.9-3.8 8.9-9.1 0-.6-.1-1.1-.2-1.6H12z"/>
  </svg>
)
const MicrosoftIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
    <rect x="2" y="2" width="9" height="9" fill="#F25022"/>
    <rect x="13" y="2" width="9" height="9" fill="#7FBA00"/>
    <rect x="2" y="13" width="9" height="9" fill="#00A4EF"/>
    <rect x="13" y="13" width="9" height="9" fill="#FFB900"/>
  </svg>
)

/* ------------------------------ LEFT PANEL ------------------------------ */
function LeftPanel() {
  const cards = [
    { icon: BadgeCheck, title: 'Verified Businesses', desc: 'Connect only with verified manufacturers and retailers.' },
    { icon: ShieldCheck, title: 'Secure Transactions', desc: 'Enterprise-grade authentication and secure payments.' },
    { icon: TrendingUp, title: 'Grow Your Network', desc: 'Expand your wholesale business with trusted partners.' },
  ]
  return (
    <div className="relative hidden lg:flex lg:w-[55%] xl:w-[55%] flex-col justify-between p-10 xl:p-14 text-white overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-800" />
      <div className="absolute inset-0 [background:radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.12),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(34,197,94,0.18),transparent_55%)]" />

      {/* Floating shapes */}
      <motion.div animate={{ y: [0, -18, 0], x: [0, 10, 0] }} transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-16 right-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
      <motion.div animate={{ y: [0, 14, 0], x: [0, -8, 0] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-24 left-10 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
      <motion.div animate={{ rotate: [0, 30, 0] }} transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        className="absolute top-1/3 left-1/2 h-32 w-32 -translate-x-1/2 rounded-3xl border border-white/15 bg-white/5 backdrop-blur-sm" />

      <div className="relative">
        <Link href="/" className="inline-flex items-center gap-2">
          <div className="h-14 w-14 rounded-2xl bg-white border border-white/30 grid place-items-center overflow-hidden">
            <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
          </div>
        </Link>
      </div>

      <div className="relative">
        <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
          className="text-4xl xl:text-5xl font-bold tracking-tight leading-[1.05]">Welcome<br />Back</motion.h1>
        <motion.p initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1, duration: 0.6 }}
          className="mt-4 text-blue-100 max-w-lg leading-relaxed">
          Log in to manage your business, explore products, track orders, and grow with India&apos;s next-generation B2B footwear marketplace.
        </motion.p>

        <div className="mt-8 grid gap-3 max-w-md">
          {cards.map((c, i) => (
            <motion.div key={c.title}
              initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.08 }}
              className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur-md p-4 flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl bg-white/15 grid place-items-center shrink-0">
                <c.icon className="h-5 w-5 text-white" />
              </div>
              <div>
                <div className="font-semibold text-white text-sm">{c.title}</div>
                <div className="text-xs text-blue-100 mt-0.5 leading-relaxed">{c.desc}</div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div className="relative flex items-center gap-2 text-xs text-blue-100/80">
        <Sparkles className="h-3.5 w-3.5" />
        Trusted by the next generation of footwear businesses.
      </div>
    </div>
  )
}

/* ------------------------------ PAGE ------------------------------ */
export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center bg-slate-950 text-slate-400 text-sm">Loading…</div>}>
      <LoginInner />
    </Suspense>
  )
}

function LoginInner() {
  const router = useRouter()
  const params = useSearchParams()
  const prefillEmail  = params.get('email')  || ''
  const prefillMobile = params.get('mobile') || ''
  const reason        = params.get('reason') || ''
  // Auto-switch to the mobile tab when the caller has provided a mobile.
  const [mode, setMode] = useState(prefillMobile ? 'mobile' : 'email')
  const next = params.get('next')

  function onSuccess(user) {
    const dest = next || (user.role === 'manufacturer' ? '/seller/dashboard' : user.role === 'admin' ? '/admin/dashboard' : '/retailer/dashboard')
    window.location.replace(dest)
  }

  const oauthDisabled = true

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <LeftPanel />

      <div className="flex-1 flex flex-col">
        {/* Mobile-only hero strip */}
        <div className="lg:hidden relative overflow-hidden bg-gradient-to-br from-blue-700 to-indigo-700 text-white px-6 pt-10 pb-8">
          <div className="absolute inset-0 [background:radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.12),transparent_50%)]" />
          <div className="relative">
            <Link href="/" className="inline-flex">
              <div className="h-12 w-12 rounded-xl bg-white grid place-items-center overflow-hidden">
                <img src="/procur-logo.png" alt="Procur" className="h-9 w-9 object-contain" />
              </div>
            </Link>
            <h1 className="mt-4 text-2xl font-bold leading-tight">Welcome Back</h1>
            <p className="mt-1 text-sm text-blue-100">Sign in to your Procur account.</p>
          </div>
        </div>

        <div className="flex-1 grid place-items-center p-6 md:p-10">
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[440px]"
          >
            <div className="rounded-[24px] bg-white border border-slate-100 shadow-[0_20px_60px_-20px_rgba(2,6,23,0.15)] p-7 md:p-8">
              <div className="hidden lg:block text-center mb-6">
                <Link href="/" className="inline-flex">
                  <div className="h-14 w-14 rounded-2xl bg-white border border-slate-100 shadow-sm grid place-items-center overflow-hidden">
                    <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
                  </div>
                </Link>
              </div>

              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Sign in to your account</h2>
                <p className="mt-1 text-sm text-slate-500">Welcome back! Please enter your credentials.</p>
              </div>

              {/* Friendly banner when the user arrived here from a
                  "Duplicate account found" callout during signup. */}
              {reason === 'duplicate' && (prefillEmail || prefillMobile) && (
                <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                  className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-3">
                  <div className="h-9 w-9 rounded-xl bg-amber-100 grid place-items-center shrink-0">
                    <ShieldCheck className="h-5 w-5 text-amber-700" />
                  </div>
                  <div className="flex-1 text-sm">
                    <div className="font-semibold text-amber-900">You already have a Procur account</div>
                    <div className="text-amber-800 mt-0.5">
                      We&apos;ve pre-filled your {prefillMobile ? 'mobile number' : 'email'} below —
                      just enter your {prefillMobile ? 'OTP' : 'password'} to sign in.
                    </div>
                  </div>
                </motion.div>
              )}

              <ModeTabs mode={mode} setMode={setMode} />

              <AnimatePresence mode="wait">
                {mode === 'email' ? (
                  <motion.div key="email" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                    <EmailForm onSuccess={onSuccess} initialEmail={prefillEmail} />
                  </motion.div>
                ) : (
                  <motion.div key="mobile" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                    <MobileForm onSuccess={onSuccess} initialMobile={prefillMobile} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-400 font-semibold">
                <div className="h-px flex-1 bg-slate-200" /> or <div className="h-px flex-1 bg-slate-200" />
              </div>

              <div className="grid gap-2">
                <SocialButton provider="google" icon={<GoogleIcon />} label="Google" disabled={oauthDisabled} onClick={() => {}} />
                <SocialButton provider="microsoft" icon={<MicrosoftIcon />} label="Microsoft" disabled={oauthDisabled} onClick={() => {}} />
              </div>

              <p className="mt-6 text-center text-sm text-slate-600">
                Don&apos;t have an account?{' '}
                <Link href="/get-started" className="font-semibold text-blue-600 hover:text-blue-700">
                  Create an Account <ArrowRight className="inline h-3.5 w-3.5" />
                </Link>
              </p>
            </div>

            <div className="mt-6 text-center text-xs text-slate-500">
              By continuing you agree to our <Link href="/terms-and-conditions" className="underline hover:text-slate-700">Terms</Link> and <Link href="/privacy-policy" className="underline hover:text-slate-700">Privacy Policy</Link>.
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
