'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Factory, ShoppingBag, Check, CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck,
  BadgeCheck, Lock, Headphones, Building2, Mail, Phone, MapPin, Globe, Users,
  Calendar, Package, Upload, FileText, Image as ImageIcon, Video, Camera, X,
  Sparkles, PartyPopper, LayoutDashboard, PackagePlus, Compass, UserPlus,
  Loader2, AlertCircle, ChevronRight, Home, LogIn, Zap, Trophy
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Checkbox } from '@/components/ui/checkbox'
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '@/components/ui/input-otp'
import { cn } from '@/lib/utils'

/* ------------------------------ DUPLICATE ACCOUNT MODAL ------------------------------ */
/**
 * Beautiful blocking modal shown whenever the backend rejects signup with
 * EMAIL_EXISTS / MOBILE_EXISTS / GSTIN_EXISTS.
 *
 * The primary CTA jumps the user straight to /login with the appropriate
 * identifier pre-filled — so it's genuinely one-tap.
 */
function DuplicateAccountModal({ dupe, onClose }) {
  if (!dupe) return null
  const { kind, identifier } = dupe
  const labels = {
    email:  { name: 'email address', icon: Mail },
    mobile: { name: 'mobile number', icon: Phone },
    gstin:  { name: 'GSTIN',         icon: FileText },
  }
  const { name, icon: Icon } = labels[kind] || labels.email
  // For GSTIN duplicates there's no direct GSTIN-based login, so we point
  // the user to the generic /login page. For email/mobile, we prefill.
  const loginHref =
    kind === 'email'  ? `/login?reason=duplicate&email=${encodeURIComponent(identifier || '')}`
  : kind === 'mobile' ? `/login?reason=duplicate&mobile=${encodeURIComponent(identifier || '')}`
                      : `/login?reason=duplicate`
  const buttonLabel =
    kind === 'mobile' ? 'Sign in with this mobile'
  : kind === 'email'  ? 'Sign in with this email'
                      : 'Sign in to the existing account'
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm grid place-items-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 12, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
      >
        <button type="button" onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 h-8 w-8 rounded-full grid place-items-center hover:bg-slate-100 text-slate-500">
          <X className="h-4 w-4" />
        </button>

        <div className="pt-8 pb-6 px-8 text-center bg-gradient-to-b from-amber-50 to-white border-b border-amber-100">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-amber-100 grid place-items-center ring-4 ring-amber-50">
            <ShieldCheck className="h-7 w-7 text-amber-700" />
          </div>
          <h3 className="mt-4 text-xl font-bold text-slate-900 tracking-tight">Duplicate account found</h3>
          <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
            A Procur account already exists for this {name}. You can only create one Procur account per email, mobile, and GSTIN — but you can sign in below.
          </p>
        </div>

        {identifier && (
          <div className="px-8 pt-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center gap-3">
              <div className="h-9 w-9 rounded-lg bg-white border border-slate-200 grid place-items-center shrink-0">
                <Icon className="h-4 w-4 text-slate-600" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Your {name}</div>
                <div className="font-semibold text-slate-900 text-sm truncate">{identifier}</div>
              </div>
            </div>
          </div>
        )}

        <div className="p-8 pt-5 space-y-3">
          <Link href={loginHref}>
            <Button type="button" size="lg"
              className="w-full h-12 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-base font-semibold shadow-lg shadow-blue-600/25">
              <LogIn className="h-5 w-5 mr-2" /> {buttonLabel}
            </Button>
          </Link>
          <button type="button" onClick={onClose}
            className="w-full text-center text-sm font-medium text-slate-600 hover:text-slate-900 py-2">
            Use a different {name}
          </button>
        </div>
      </motion.div>
    </motion.div>
  )
}

/* ------------------------------ CONSTANTS ------------------------------ */
const STORAGE_KEY = 'procur.onboarding.v1'

const INDIAN_STATES = [
  'Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Delhi','Goa','Gujarat',
  'Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra',
  'Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu',
  'Telangana','Tripura','Uttarakhand','Uttar Pradesh','West Bengal',
]

const MANUFACTURER_BENEFITS = [
  'Unlimited Product Listings','Receive Bulk Orders','Manage Inventory',
  'Analytics Dashboard','Secure Payments','Build Distribution Network',
]
const RETAILER_BENEFITS = [
  'Factory Direct Pricing','Thousands of Products','Compare Manufacturers',
  'Bulk Ordering','Order Tracking','Secure Transactions',
]

const FOOTWEAR_CATEGORIES = [
  'Sports Shoes','Casual Shoes','Formal Shoes','School Shoes',"Women's Footwear",
  'Kids Footwear','Sandals','Slippers','Boots','Safety Shoes',
]

const TRUST_BADGES = [
  { icon: BadgeCheck, label: 'Verified Businesses' },
  { icon: ShieldCheck, label: 'GST Enabled' },
  { icon: Lock, label: 'Secure Platform' },
  { icon: Headphones, label: 'Dedicated Support' },
]

const STEP_LABELS = ['Business Type', 'Business Info', 'Verification', 'Profile']
const MANUFACTURER_STEP_LABELS = ['Business Type', 'Business Info', 'Documents']
const getStepLabels = (role) => (role === 'manufacturer' ? MANUFACTURER_STEP_LABELS : STEP_LABELS)
const getTotalSteps = (role) => (role === 'manufacturer' ? 3 : 4)

/* ------------------------------ SCHEMAS ------------------------------ */
const passwordFields = {
  password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password too long'),
  confirmPassword: z.string(),
}
const withPasswordCheck = (schema) => schema.refine(
  (v) => v.password === v.confirmPassword,
  { message: 'Passwords do not match', path: ['confirmPassword'] },
)

const manufacturerSchema = withPasswordCheck(z.object({
  businessName: z.string().min(2, 'Business name is required'),
  gst: z.string().length(15, 'GST must be 15 characters').regex(/^[0-9A-Z]+$/, 'Invalid GST'),
  pan: z.string().length(10, 'PAN must be 10 characters'),
  ownerName: z.string().min(2, 'Owner name is required'),
  email: z.string().email('Invalid email address'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile'),
  address: z.string().min(5, 'Address is required'),
  state: z.string().min(2, 'State is required'),
  city: z.string().min(2, 'City is required'),
  // Slim onboarding — profile fields moved out to be captured later in the Seller
  // dashboard. Only core KYC data is required to go live.
  website: z.string().url('Invalid URL').optional().or(z.literal('')),
  ...passwordFields,
}))

const retailerSchema = withPasswordCheck(z.object({
  businessName: z.string().min(2, 'Business name is required'),
  gst: z.string().length(15, 'GST must be 15 characters').regex(/^[0-9A-Z]+$/, 'Invalid GST'),
  ownerName: z.string().min(2, 'Owner name is required'),
  email: z.string().email('Invalid email address'),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile'),
  address: z.string().min(5, 'Address is required'),
  state: z.string().min(2, 'State is required'),
  city: z.string().min(2, 'City is required'),
  storeType: z.enum(['Retail Store','Distributor','Chain Store','Wholesaler','Online Seller']),
  yearsInBusiness: z.string().min(1, 'Required'),
  monthlyVolume: z.string().min(1, 'Required'),
  preferredCategories: z.array(z.string()).min(1, 'Select at least one category'),
  ...passwordFields,
}))

/* ------------------------------ UI ATOMS ------------------------------ */
function FloatingInput({ label, error, icon: Icon, hint, className, ...props }) {
  const [focused, setFocused] = useState(false)
  const hasValue = props.value !== undefined && props.value !== ''
  const active = focused || hasValue
  return (
    <div className="relative">
      <motion.div
        animate={error ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        className={cn(
          'relative rounded-xl border bg-white transition-all duration-200',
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
            Icon ? 'pl-10 pr-3' : 'px-3.5',
            'pt-4 pb-1'
          )}
        />
        <label className={cn(
          'pointer-events-none absolute transition-all duration-200 text-slate-500',
          Icon ? 'left-10' : 'left-3.5',
          active ? 'top-1.5 text-[10px] font-semibold uppercase tracking-wider' : 'top-1/2 -translate-y-1/2 text-sm',
          focused && 'text-blue-600',
          error && 'text-red-600'
        )}>{label}</label>
      </motion.div>
      <div className="h-5 mt-1 px-1">
        {error ? (
          <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="text-xs text-red-600 flex items-center gap-1">
            <AlertCircle className="h-3 w-3" /> {error}
          </motion.div>
        ) : hint ? (
          <div className="text-xs text-slate-500">{hint}</div>
        ) : null}
      </div>
    </div>
  )
}

function FloatingSelect({ label, error, icon: Icon, options, hint, ...props }) {
  const [focused, setFocused] = useState(false)
  const hasValue = props.value !== undefined && props.value !== ''
  const active = focused || hasValue
  return (
    <div className="relative">
      <div className={cn('relative rounded-xl border bg-white transition-all', focused ? 'border-blue-600 ring-4 ring-blue-100' : 'border-slate-200', error && 'border-red-500 ring-4 ring-red-50')}>
        {Icon && <Icon className={cn('absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none', focused ? 'text-blue-600' : 'text-slate-400')} />}
        <select
          {...props}
          onFocus={(e) => { setFocused(true); props.onFocus?.(e) }}
          onBlur={(e) => { setFocused(false); props.onBlur?.(e) }}
          className={cn(
            'peer w-full bg-transparent outline-none text-sm text-slate-900 h-12 rounded-xl appearance-none',
            Icon ? 'pl-10 pr-8' : 'px-3.5 pr-8',
            'pt-4 pb-1'
          )}
        >
          <option value=""></option>
          {options.map((o) => (
            <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>
              {typeof o === 'string' ? o : o.label}
            </option>
          ))}
        </select>
        <label className={cn(
          'pointer-events-none absolute transition-all',
          Icon ? 'left-10' : 'left-3.5',
          active ? 'top-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500' : 'top-1/2 -translate-y-1/2 text-sm text-slate-500',
          focused && 'text-blue-600',
          error && 'text-red-600'
        )}>{label}</label>
        <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 rotate-90" />
      </div>
      <div className="h-5 mt-1 px-1">
        {error ? <div className="text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {error}</div> : hint ? <div className="text-xs text-slate-500">{hint}</div> : null}
      </div>
    </div>
  )
}

function TrustBadgeBar() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {TRUST_BADGES.map((b) => (
        <div key={b.label} className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 backdrop-blur px-3 py-1.5 shadow-sm">
          <b.icon className="h-3.5 w-3.5 text-blue-600" />
          <span className="text-xs font-medium text-slate-700">{b.label}</span>
        </div>
      ))}
    </div>
  )
}

/* ------------------------------ HEADER ------------------------------ */
function Header() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll(); window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header className={cn('fixed top-0 inset-x-0 z-50 transition-all duration-300', scrolled ? 'py-2' : 'py-4')}>
      <div className="container">
        <div className={cn('mx-auto flex items-center justify-between rounded-2xl px-4 md:px-6 transition-all', scrolled ? 'bg-white/80 backdrop-blur-xl border border-slate-200 shadow-sm py-2.5' : 'py-3')}>
          <Link href="/" className="flex items-center gap-2">
            <div className="h-14 w-14 rounded-2xl bg-white border border-slate-100 grid place-items-center shadow-sm overflow-hidden">
              <img src="/procur-logo.png" alt="Procur" className="h-11 w-11 object-contain" />
            </div>
          </Link>
          <div className="flex items-center gap-1 md:gap-2">
            <Link href="/" className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-blue-600 rounded-lg hover:bg-blue-50 transition">
              <Home className="h-4 w-4" /> Back to Home
            </Link>
            <Button asChild variant="outline" size="sm" className="rounded-xl h-9"><Link href="/login"><LogIn className="h-4 w-4 mr-1.5" /> Login</Link></Button>
          </div>
        </div>
      </div>
    </header>
  )
}

/* ------------------------------ HERO ------------------------------ */
function HeroBlock({ step, role }) {
  const total = getTotalSteps(role)
  return (
    <section className="pt-28 md:pt-32 pb-8 text-center relative">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 [background:radial-gradient(1000px_500px_at_50%_-10%,rgba(37,99,235,0.16),transparent_60%)]" />
      </div>
      <div className="container relative">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Badge className="bg-blue-50 text-blue-700 hover:bg-blue-50 rounded-full mb-4">
            <Sparkles className="h-3 w-3 mr-1" /> Get Started in {total} Steps
          </Badge>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-slate-900 max-w-3xl mx-auto">
            Welcome to India's Smart B2B <span className="text-blue-600">Footwear Marketplace</span>
          </h1>
          <p className="mt-4 text-slate-600 max-w-2xl mx-auto">
            Join thousands of verified manufacturers and retailers growing their business through a trusted wholesale platform.
          </p>
          <div className="mt-6"><TrustBadgeBar /></div>
        </motion.div>
      </div>
    </section>
  )
}

/* ------------------------------ PROGRESS ------------------------------ */
function StepProgress({ step, role }) {
  const labels = getStepLabels(role)
  const total = labels.length
  const pct = (step / total) * 100
  const cols = total === 3 ? 'grid-cols-3' : 'grid-cols-4'
  return (
    <div className="sticky top-[76px] z-40 backdrop-blur-xl bg-white/80 border-b border-slate-200">
      <div className="container py-4">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-semibold text-slate-500">STEP {step} OF {total}</div>
          <div className="text-xs font-semibold text-blue-600">{Math.round(pct)}% Complete</div>
        </div>
        <div className="relative">
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-green-500" />
          </div>
          <div className={cn('mt-3 grid gap-2', cols)}>
            {labels.map((label, i) => {
              const n = i + 1
              const done = n < step
              const active = n === step
              return (
                <div key={label} className="flex items-center gap-2 min-w-0">
                  <motion.div initial={false} animate={{ scale: active ? 1.05 : 1 }}
                    className={cn('h-6 w-6 rounded-full grid place-items-center text-[10px] font-bold shrink-0',
                      done ? 'bg-green-500 text-white' : active ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'bg-slate-200 text-slate-500')}>
                    {done ? <Check className="h-3 w-3" strokeWidth={3} /> : n}
                  </motion.div>
                  <span className={cn('text-xs font-medium truncate', active ? 'text-blue-600' : done ? 'text-green-600' : 'text-slate-500')}>{label}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------ STEP 1 ------------------------------ */
function Step1Role({ role, setRole, next }) {
  const cards = [
    { key: 'manufacturer', icon: Factory, title: 'Manufacturer', desc: 'Sell your footwear products directly to retailers across India.', benefits: MANUFACTURER_BENEFITS, cta: 'Start Selling', gradient: 'from-blue-600 to-blue-500' },
    { key: 'retailer', icon: ShoppingBag, title: 'Retailer', desc: 'Buy directly from verified manufacturers at wholesale prices.', benefits: RETAILER_BENEFITS, cta: 'Start Buying', gradient: 'from-green-500 to-emerald-500' },
  ]
  return (
    <motion.div key="step1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
      <div className="text-center mb-10">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Choose Your Business Type</h2>
        <p className="mt-2 text-slate-600">Pick the option that best describes your business.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-5 max-w-4xl mx-auto">
        {cards.map((c) => {
          const selected = role === c.key
          return (
            <motion.button
              key={c.key}
              type="button"
              onClick={() => setRole(c.key)}
              whileHover={{ y: -6 }}
              whileTap={{ scale: 0.99 }}
              className={cn(
                'group relative text-left rounded-3xl border-2 p-6 md:p-8 bg-white transition-all duration-300 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-100',
                selected ? 'border-blue-600 shadow-[0_20px_60px_-20px_rgba(37,99,235,0.45)]' : 'border-slate-200 hover:border-blue-300 hover:shadow-xl'
              )}
            >
              <AnimatePresence>
                {selected && (
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                    className="absolute top-5 right-5 h-9 w-9 rounded-full bg-blue-600 grid place-items-center shadow-lg shadow-blue-600/30">
                    <Check className="h-5 w-5 text-white" strokeWidth={3} />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className={cn('h-14 w-14 rounded-2xl grid place-items-center bg-gradient-to-br shadow-lg', c.gradient, selected ? 'scale-110' : '', 'transition-transform')}>
                <c.icon className="h-7 w-7 text-white" />
              </div>
              <h3 className="mt-5 text-xl font-bold text-slate-900">{c.title}</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">{c.desc}</p>
              <ul className="mt-5 grid grid-cols-1 gap-2">
                {c.benefits.map((b) => (
                  <li key={b} className="flex items-center gap-2 text-sm text-slate-700">
                    <div className={cn('h-5 w-5 rounded-full grid place-items-center shrink-0', selected ? 'bg-blue-600' : 'bg-green-100')}>
                      <Check className={cn('h-3 w-3', selected ? 'text-white' : 'text-green-600')} strokeWidth={3.5} />
                    </div>
                    {b}
                  </li>
                ))}
              </ul>
              <div className={cn('mt-6 inline-flex items-center gap-1 text-sm font-semibold transition-colors', selected ? 'text-blue-600' : 'text-slate-600')}>
                {c.cta} <ArrowRight className="h-4 w-4" />
              </div>
            </motion.button>
          )
        })}
      </div>

      <div className="mt-10 max-w-4xl mx-auto flex items-center justify-end gap-3">
        <Button onClick={next} disabled={!role} size="lg" className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-8 rounded-xl shadow-lg shadow-blue-600/20 disabled:opacity-40">
          Continue <ArrowRight className="h-4 w-4 ml-1.5" />
        </Button>
      </div>
    </motion.div>
  )
}

/* ------------------------------ STEP 2 ------------------------------ */
function Step2Info({ role, data, setData, next, prev, onDuplicate }) {
  const schema = role === 'manufacturer' ? manufacturerSchema : retailerSchema
  const {
    register, handleSubmit, watch, setValue, formState: { errors, isValid }, trigger,
  } = useForm({ resolver: zodResolver(schema), mode: 'onChange', defaultValues: data })

  const values = watch()

  // autosave
  useEffect(() => { setData(values) /* eslint-disable-next-line */ }, [JSON.stringify(values)])

  const [gstStatus, setGstStatus] = useState('idle') // idle | verifying | verified | invalid | not_found | source_down | error
  const [gstDetails, setGstDetails] = useState(null) // { legalName, tradeName, registrationStatus, address, state, city, pincode, taxpayerType, dateOfRegistration, provider, cached, verifiedAt }
  const [gstError, setGstError] = useState('')
  const [otpStatus, setOtpStatus] = useState('idle') // idle | sending | sent | verifying | verified
  const [otpCode, setOtpCode] = useState('')
  const [otpError, setOtpError] = useState('')

  // Reset verification if user edits the GSTIN after verifying
  useEffect(() => {
    if (gstStatus !== 'idle' && gstDetails && values.gst !== gstDetails.gstin) {
      setGstStatus('idle'); setGstDetails(null); setGstError('')
    }
    // eslint-disable-next-line
  }, [values.gst])

  async function verifyGst() {
    const gst = (values.gst || '').toUpperCase().trim()
    if (gst.length !== 15) return
    setGstStatus('verifying'); setGstError('')
    try {
      const r = await fetch('/api/onboarding/verify-gst', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gst }),
      })
      const j = await r.json()
      if (j.ok) {
        // Auto-populate form
        if (j.legalName) setValue('businessName', j.legalName, { shouldValidate: true })
        if (j.address) setValue('address', j.address, { shouldValidate: true })
        if (j.state) setValue('state', j.state, { shouldValidate: true })
        if (j.city) setValue('city', j.city, { shouldValidate: true })
        setGstDetails({
          gstin: j.gstin, legalName: j.legalName, tradeName: j.tradeName,
          registrationStatus: j.registrationStatus, address: j.address,
          state: j.state, city: j.city, pincode: j.pincode,
          taxpayerType: j.taxpayerType, constitutionOfBusiness: j.constitutionOfBusiness,
          dateOfRegistration: j.dateOfRegistration, natureOfBusiness: j.natureOfBusiness,
          provider: j.provider, cached: j.cached, verifiedAt: j.verifiedAt,
        })
        setGstStatus('verified')
      } else if (j.code === 'GSTIN_EXISTS' || r.status === 409) {
        // A Procur account already exists for this GSTIN — pop the
        // duplicate-account modal at the parent so the user can jump
        // straight into /login with the email prefilled.
        setGstStatus('idle')
        setGstError('')
        onDuplicate?.({ kind: 'gstin', identifier: gst })
      } else if (j.code === 'INVALID_FORMAT' || r.status === 400) {
        setGstStatus('invalid'); setGstError(j.error || 'Invalid GSTIN format or checksum.')
      } else if (j.code === 'NOT_FOUND' || r.status === 404) {
        setGstStatus('not_found'); setGstError(j.error || 'GSTIN not found in the GST network.')
      } else if (j.code === 'SOURCE_DOWN' || r.status === 503) {
        setGstStatus('source_down'); setGstError(j.error || 'GST source is temporarily unavailable.')
      } else {
        setGstStatus('error'); setGstError(j.error || 'Unable to verify GST. Please try again.')
      }
    } catch (e) { setGstStatus('error'); setGstError('Network error. Please try again.') }
  }

  async function sendOtp() {
    if (!/^[6-9]\d{9}$/.test(values.mobile || '')) { await trigger('mobile'); return }
    setOtpStatus('sending')
    await fetch('/api/onboarding/send-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mobile: values.mobile }) })
    setOtpStatus('sent')
  }
  async function verifyOtp() {
    setOtpError('')
    if (otpCode.length !== 6) { setOtpError('Enter the 6-digit code'); return }
    setOtpStatus('verifying')
    const r = await fetch('/api/onboarding/verify-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ otp: otpCode, mobile: values.mobile }) })
    const j = await r.json()
    if (j.ok) setOtpStatus('verified')
    else if (j.code === 'MOBILE_EXISTS' || r.status === 409) {
      // Mobile is already linked to another Procur account. The OTP itself
      // was valid — bubble to the parent modal so the user can log into
      // that existing account with a single tap.
      setOtpStatus('sent')
      onDuplicate?.({ kind: 'mobile', identifier: values.mobile })
    }
    else { setOtpStatus('sent'); setOtpError(j.error || 'Invalid OTP') }
  }

  function onSubmit(v) {
    if (gstStatus !== 'verified') return
    next({ ...v, mobileVerified: otpStatus === 'verified', gstVerified: true, gstDetails })
  }

  return (
    <motion.form key="step2" onSubmit={handleSubmit(onSubmit)} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Tell us about your business</h2>
        <p className="mt-2 text-slate-600">We use this to verify you and match you with the right partners.</p>
      </div>

      <div className="max-w-4xl mx-auto">
        {/* GST block */}
        <Card className="rounded-3xl border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <BadgeCheck className="h-5 w-5 text-blue-600" />
              <h3 className="font-semibold text-slate-900">GST Verification</h3>
              <Badge className="ml-auto bg-blue-50 text-blue-700 hover:bg-blue-50">Required</Badge>
            </div>
            <div className="grid md:grid-cols-[1fr,auto] gap-3 items-start">
              <FloatingInput label="GST Number (15 chars)" icon={ShieldCheck}
                {...register('gst')}
                value={values.gst || ''}
                onChange={(e) => setValue('gst', e.target.value.toUpperCase().slice(0, 15), { shouldValidate: true })}
                error={errors.gst?.message}
                hint="Format: 22AAAAA0000A1Z5"
              />
              <Button type="button" onClick={verifyGst} disabled={(values.gst || '').length !== 15 || gstStatus === 'verifying'} className="h-12 rounded-xl bg-blue-600 hover:bg-blue-700 md:mt-0">
                {gstStatus === 'verifying' ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Verifying</>
                  : gstStatus === 'verified' ? <><CheckCircle2 className="h-4 w-4 mr-1.5" /> Verified</>
                  : gstStatus === 'source_down' ? <>Retry <ArrowRight className="h-4 w-4 ml-1.5" /></>
                  : <>Verify GST <ArrowRight className="h-4 w-4 ml-1.5" /></>}
              </Button>
            </div>
            <AnimatePresence mode="wait">
              {gstStatus === 'verified' && gstDetails && (
                <motion.div key="verified" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="mt-4 rounded-2xl bg-gradient-to-br from-green-50 via-white to-emerald-50 border border-green-200 overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-3 border-b border-green-100 bg-white/60">
                    <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                      className="h-10 w-10 rounded-full bg-gradient-to-br from-green-500 to-emerald-600 grid place-items-center shadow-lg shadow-green-600/30">
                      <Check className="h-5 w-5 text-white" strokeWidth={3} />
                    </motion.div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-green-900">Verified GST</span>
                        <Badge className="bg-green-600 hover:bg-green-600 text-white rounded-full text-[10px]">
                          <CheckCircle2 className="h-3 w-3 mr-1" /> {gstDetails.registrationStatus || 'Active'}
                        </Badge>
                        {gstDetails.cached && <Badge variant="outline" className="text-[10px] border-green-300 text-green-700">Cached</Badge>}
                      </div>
                      <div className="text-[11px] text-green-700 font-mono truncate">{gstDetails.gstin}</div>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3 p-4 text-sm">
                    {[
                      ['Legal Name', gstDetails.legalName],
                      ['Trade Name', gstDetails.tradeName],
                      ['Registration Status', gstDetails.registrationStatus],
                      ['Taxpayer Type', gstDetails.taxpayerType],
                      ['Constitution', gstDetails.constitutionOfBusiness],
                      ['Registered On', gstDetails.dateOfRegistration],
                    ].filter(([, v]) => !!v).map(([k, v]) => (
                      <div key={k}>
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{k}</div>
                        <div className="text-slate-900 font-medium truncate">{v}</div>
                      </div>
                    ))}
                    {gstDetails.address && (
                      <div className="sm:col-span-2">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Business Address</div>
                        <div className="text-slate-900 font-medium">{gstDetails.address}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {[gstDetails.city, gstDetails.state, gstDetails.pincode].filter(Boolean).join(' \u00b7 ')}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between px-4 py-2 bg-white/60 border-t border-green-100 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-green-600" /> Verified via {gstDetails.provider || 'GST provider'}</span>
                    {gstDetails.verifiedAt && <span>{new Date(gstDetails.verifiedAt).toLocaleString('en-IN')}</span>}
                  </div>
                </motion.div>
              )}

              {gstStatus === 'invalid' && (
                <motion.div key="invalid" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                  className="mt-3 rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-red-900">Invalid GSTIN</div>
                    <div className="text-xs text-red-700">{gstError} Please check the 15-digit number and try again.</div>
                  </div>
                </motion.div>
              )}

              {gstStatus === 'not_found' && (
                <motion.div key="not_found" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-amber-900">GSTIN not found</div>
                    <div className="text-xs text-amber-700">{gstError} Please make sure the GST number is registered on the GST portal.</div>
                  </div>
                </motion.div>
              )}

              {gstStatus === 'source_down' && (
                <motion.div key="source_down" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="mt-3 rounded-xl bg-blue-50 border border-blue-200 p-3 flex items-start gap-2">
                  <Loader2 className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-blue-900">GST network temporarily unavailable</div>
                    <div className="text-xs text-blue-700">{gstError} Click <span className="font-semibold">Retry</span> in a moment — your data is safe and autosaved.</div>
                  </div>
                </motion.div>
              )}

              {gstStatus === 'error' && (
                <motion.div key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  className="mt-3 rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-red-900">Verification failed</div>
                    <div className="text-xs text-red-700">{gstError}</div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        <Card className="mt-5 rounded-3xl border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Building2 className="h-5 w-5 text-blue-600" /> Business Details</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <FloatingInput label="Business Name" icon={Building2} {...register('businessName')} value={values.businessName || ''} onChange={(e) => setValue('businessName', e.target.value, { shouldValidate: true })} error={errors.businessName?.message} />
              {role === 'manufacturer' && (
                <FloatingInput label="PAN Number" icon={FileText} {...register('pan')} value={values.pan || ''} onChange={(e) => setValue('pan', e.target.value.toUpperCase().slice(0, 10), { shouldValidate: true })} error={errors.pan?.message} />
              )}
              <FloatingInput label="Owner Name" icon={Users} {...register('ownerName')} value={values.ownerName || ''} onChange={(e) => setValue('ownerName', e.target.value, { shouldValidate: true })} error={errors.ownerName?.message} />
              <FloatingInput label="Email" type="email" icon={Mail} {...register('email')} value={values.email || ''} onChange={(e) => setValue('email', e.target.value, { shouldValidate: true })} error={errors.email?.message} />
            </div>
          </CardContent>
        </Card>

        {/* Mobile + OTP */}
        <Card className="mt-5 rounded-3xl border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Phone className="h-5 w-5 text-blue-600" /> Mobile Verification</h3>
            <div className="grid md:grid-cols-[1fr,auto] gap-3 items-start">
              <FloatingInput label="Mobile Number" icon={Phone} inputMode="numeric" {...register('mobile')} value={values.mobile || ''} onChange={(e) => setValue('mobile', e.target.value.replace(/\D/g, '').slice(0, 10), { shouldValidate: true })} error={errors.mobile?.message} hint="We will send you a one-time password (OTP)" />
              <Button type="button" onClick={sendOtp} disabled={otpStatus === 'verified' || otpStatus === 'sending'} variant={otpStatus === 'verified' ? 'outline' : 'default'} className="h-12 rounded-xl bg-blue-600 hover:bg-blue-700 md:mt-0">
                {otpStatus === 'verified' ? <><CheckCircle2 className="h-4 w-4 mr-1.5 text-green-600" /> Verified</>
                  : otpStatus === 'sending' ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Sending</>
                  : otpStatus === 'sent' ? 'Resend OTP' : 'Send OTP'}
              </Button>
            </div>
            <AnimatePresence>
              {(otpStatus === 'sent' || otpStatus === 'verifying') && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4">
                  <div className="text-xs text-slate-600 mb-2">Enter the 6-digit OTP sent to +91-{values.mobile}</div>
                  <div className="flex items-center gap-3">
                    <InputOTP maxLength={6} value={otpCode} onChange={setOtpCode}>
                      <InputOTPGroup>
                        <InputOTPSlot index={0} /><InputOTPSlot index={1} /><InputOTPSlot index={2} />
                      </InputOTPGroup>
                      <InputOTPSeparator />
                      <InputOTPGroup>
                        <InputOTPSlot index={3} /><InputOTPSlot index={4} /><InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                    <Button type="button" onClick={verifyOtp} disabled={otpCode.length !== 6} className="h-11 rounded-xl bg-green-600 hover:bg-green-700">
                      Verify
                    </Button>
                  </div>
                  {otpError && <div className="mt-2 text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {otpError}</div>}
                </motion.div>
              )}
              {otpStatus === 'verified' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 rounded-xl bg-green-50 border border-green-200 p-3 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <span className="text-sm text-green-900 font-semibold">Mobile number verified successfully</span>
                </motion.div>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>

        <Card className="mt-5 rounded-3xl border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Lock className="h-5 w-5 text-blue-600" /> Set your login password</h3>
            <p className="text-xs text-slate-500 mb-4">
              You&rsquo;ll use your email + this password to sign in on <span className="font-mono text-slate-700">/login</span> after signup. Minimum 8 characters.
            </p>
            <div className="grid md:grid-cols-2 gap-4">
              <FloatingInput
                label="Password"
                type="password"
                icon={Lock}
                {...register('password')}
                value={values.password || ''}
                onChange={(e) => setValue('password', e.target.value, { shouldValidate: true })}
                error={errors.password?.message}
                hint="At least 8 characters"
                autoComplete="new-password"
              />
              <FloatingInput
                label="Confirm password"
                type="password"
                icon={Lock}
                {...register('confirmPassword')}
                value={values.confirmPassword || ''}
                onChange={(e) => setValue('confirmPassword', e.target.value, { shouldValidate: true })}
                error={errors.confirmPassword?.message}
                autoComplete="new-password"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="mt-5 rounded-3xl border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><MapPin className="h-5 w-5 text-blue-600" /> {role === 'manufacturer' ? 'Factory Address' : 'Store Address'}</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <FloatingInput label={role === 'manufacturer' ? 'Full Factory Address' : 'Full Store Address'} icon={MapPin} {...register('address')} value={values.address || ''} onChange={(e) => setValue('address', e.target.value, { shouldValidate: true })} error={errors.address?.message} />
              </div>
              <FloatingSelect label="State" icon={MapPin} options={INDIAN_STATES} {...register('state')} value={values.state || ''} onChange={(e) => setValue('state', e.target.value, { shouldValidate: true })} error={errors.state?.message} />
              <FloatingInput label="City" {...register('city')} value={values.city || ''} onChange={(e) => setValue('city', e.target.value, { shouldValidate: true })} error={errors.city?.message} />
            </div>
          </CardContent>
        </Card>

        {role !== 'manufacturer' && (
        <Card className="mt-5 rounded-3xl border-slate-200 shadow-sm">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Package className="h-5 w-5 text-blue-600" /> Business Profile</h3>
            <div className="grid md:grid-cols-2 gap-4">
              {role === 'manufacturer' ? (
                <>
                  <FloatingSelect label="Business Type" options={['OEM','Manufacturer','Exporter','Brand Owner','Wholesaler']} {...register('businessType')} value={values.businessType || ''} onChange={(e) => setValue('businessType', e.target.value, { shouldValidate: true })} error={errors.businessType?.message} />
                  <FloatingSelect label="Years in Business" options={['<1 year','1-3 years','3-5 years','5-10 years','10+ years']} {...register('yearsInBusiness')} value={values.yearsInBusiness || ''} onChange={(e) => setValue('yearsInBusiness', e.target.value, { shouldValidate: true })} error={errors.yearsInBusiness?.message} />
                  <FloatingSelect label="Number of Employees" options={['1-10','11-50','51-200','201-500','500+']} {...register('employees')} value={values.employees || ''} onChange={(e) => setValue('employees', e.target.value, { shouldValidate: true })} error={errors.employees?.message} />
                  <FloatingSelect label="Monthly Production Capacity" options={['<1,000 pairs','1,000-10,000 pairs','10,000-50,000 pairs','50,000-100,000 pairs','100,000+ pairs']} {...register('capacity')} value={values.capacity || ''} onChange={(e) => setValue('capacity', e.target.value, { shouldValidate: true })} error={errors.capacity?.message} />
                  <div className="md:col-span-2">
                    <FloatingInput label="Website (Optional)" icon={Globe} {...register('website')} value={values.website || ''} onChange={(e) => setValue('website', e.target.value, { shouldValidate: true })} error={errors.website?.message} hint="E.g. https://yourcompany.com" />
                  </div>
                </>
              ) : (
                <>
                  <FloatingSelect label="Store Type" options={['Retail Store','Distributor','Chain Store','Wholesaler','Online Seller']} {...register('storeType')} value={values.storeType || ''} onChange={(e) => setValue('storeType', e.target.value, { shouldValidate: true })} error={errors.storeType?.message} />
                  <FloatingSelect label="Years in Business" options={['<1 year','1-3 years','3-5 years','5-10 years','10+ years']} {...register('yearsInBusiness')} value={values.yearsInBusiness || ''} onChange={(e) => setValue('yearsInBusiness', e.target.value, { shouldValidate: true })} error={errors.yearsInBusiness?.message} />
                  <FloatingSelect label="Avg. Monthly Purchase Volume" options={['<\u20B9 1L','\u20B9 1-5L','\u20B9 5-25L','\u20B9 25L-1Cr','\u20B9 1Cr+']} {...register('monthlyVolume')} value={values.monthlyVolume || ''} onChange={(e) => setValue('monthlyVolume', e.target.value, { shouldValidate: true })} error={errors.monthlyVolume?.message} />
                  <div />
                  <div className="md:col-span-2">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Preferred Footwear Categories</div>
                    <div className="flex flex-wrap gap-2">
                      {FOOTWEAR_CATEGORIES.map((cat) => {
                        const list = values.preferredCategories || []
                        const active = list.includes(cat)
                        return (
                          <button type="button" key={cat}
                            onClick={() => {
                              const next = active ? list.filter((x) => x !== cat) : [...list, cat]
                              setValue('preferredCategories', next, { shouldValidate: true })
                            }}
                            className={cn('inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-sm font-medium border transition-all',
                              active ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20' : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300')}>
                            {active && <Check className="h-3.5 w-3.5" />} {cat}
                          </button>
                        )
                      })}
                    </div>
                    {errors.preferredCategories && <div className="mt-2 text-xs text-red-600 flex items-center gap-1"><AlertCircle className="h-3 w-3" /> {errors.preferredCategories.message}</div>}
                  </div>
                </>
              )}
            </div>
          </CardContent>
        </Card>
        )}

        <div className="mt-8 flex items-center justify-between gap-3">
          <Button type="button" onClick={prev} variant="outline" size="lg" className="h-12 px-6 rounded-xl">
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
          </Button>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-3 w-3 text-green-500" /> Autosaved
          </div>
          <Button type="submit" disabled={!isValid || gstStatus !== 'verified'} size="lg" className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-8 rounded-xl shadow-lg shadow-blue-600/20 disabled:opacity-40">
            {gstStatus !== 'verified' ? <>Verify GST to Continue</> : <>Continue <ArrowRight className="h-4 w-4 ml-1.5" /></>}
          </Button>
        </div>
      </div>
    </motion.form>
  )
}

/* ------------------------------ STEP 3 ------------------------------ */
function UploadCard({ label, hint, icon: Icon, file, onFile, optional }) {
  const [drag, setDrag] = useState(false)
  const [progress, setProgress] = useState(0)
  const inputRef = useRef(null)

  function handleFile(f) {
    if (!f) return
    onFile(f)
    setProgress(0)
    const iv = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { clearInterval(iv); return 100 }
        return p + 10 + Math.random() * 12
      })
    }, 120)
  }

  return (
    <div className="relative">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files?.[0]) }}
        onClick={() => inputRef.current?.click()}
        className={cn('cursor-pointer rounded-2xl border-2 border-dashed p-5 transition-all bg-white hover:bg-blue-50/40',
          drag ? 'border-blue-600 bg-blue-50' : 'border-slate-200',
          file && 'border-green-400 bg-green-50/40')}
      >
        <input type="file" ref={inputRef} className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} accept="image/*,application/pdf,video/*" />
        <div className="flex items-start gap-3">
          <div className={cn('h-10 w-10 rounded-xl grid place-items-center shrink-0', file ? 'bg-green-100' : 'bg-blue-100')}>
            {file ? <CheckCircle2 className="h-5 w-5 text-green-600" /> : <Icon className="h-5 w-5 text-blue-600" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <div className="font-semibold text-sm text-slate-900 truncate">{label}</div>
              {optional && <Badge variant="outline" className="text-[10px] py-0">Optional</Badge>}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">{hint || 'PNG, JPG or PDF up to 10MB'}</div>
            {file && (
              <div className="mt-2">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-700 truncate max-w-[220px]">{file.name}</span>
                  <span className="text-slate-500">{Math.min(100, Math.round(progress))}%</span>
                </div>
                <Progress value={Math.min(100, progress)} className="h-1.5" />
              </div>
            )}
          </div>
          {file && (
            <button type="button" onClick={(e) => { e.stopPropagation(); onFile(null); setProgress(0) }} className="h-8 w-8 grid place-items-center rounded-lg hover:bg-slate-100">
              <X className="h-4 w-4 text-slate-500" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

function Step3Verify({ role, data, files, setFiles, next, prev, isFinal = false, saving = false }) {
  const checklist = [
    { key: 'mobile', label: 'Mobile OTP', done: !!data.mobileVerified },
    { key: 'email', label: 'Email Verification', done: !!data.email },
    { key: 'gst', label: 'GST Verification', done: !!data.gstVerified },
  ]
  const uploads = role === 'manufacturer' ? [
    { key: 'gstCert',        label: 'GST Certificate',   icon: FileText, optional: true, hint: 'Scanned copy of your GST certificate' },
    { key: 'panCard',        label: 'PAN Card',          icon: FileText, optional: true, hint: 'Business or Proprietor PAN' },
    { key: 'cancelledCheque',label: 'Cancelled Cheque',  icon: FileText, optional: true, hint: 'For bank account verification' },
  ] : [
    { key: 'gstCert', label: 'GST Certificate', icon: FileText, optional: true },
    { key: 'bizReg', label: 'Business Registration', icon: FileText, optional: true },
    { key: 'storePhoto', label: 'Store Photo', icon: Camera, optional: true },
    { key: 'companyLogo', label: 'Business Logo', icon: ImageIcon, optional: true },
    { key: 'visitingCard', label: 'Visiting Card', icon: FileText, optional: true },
  ]

  const completed = checklist.filter((c) => c.done).length
  const uploadCount = uploads.filter((u) => files[u.key]).length
  const totalPct = Math.round(((completed / checklist.length) * 60) + ((uploadCount / uploads.length) * 40))

  return (
    <motion.div key="step3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Verify Your Business</h2>
        <p className="mt-2 text-slate-600 max-w-2xl mx-auto">Verification increases trust and helps you connect with genuine buyers and sellers.</p>
      </div>

      <div className="max-w-4xl mx-auto grid lg:grid-cols-[1fr,320px] gap-6">
        <div className="space-y-5">
          <Card className="rounded-3xl border-slate-200">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <BadgeCheck className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-slate-900">Verification Checklist</h3>
              </div>
              <div className="space-y-3">
                {checklist.map((c) => (
                  <div key={c.key} className={cn('flex items-center gap-3 rounded-xl p-3 border', c.done ? 'bg-green-50 border-green-200' : 'bg-slate-50 border-slate-200')}>
                    <div className={cn('h-8 w-8 rounded-full grid place-items-center', c.done ? 'bg-green-500' : 'bg-slate-300')}>
                      <Check className="h-4 w-4 text-white" strokeWidth={3} />
                    </div>
                    <div className="font-medium text-sm text-slate-900">{c.label}</div>
                    <div className="ml-auto text-xs font-semibold" style={{ color: c.done ? '#16a34a' : '#94a3b8' }}>
                      {c.done ? 'Completed' : 'Pending'}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-3xl border-slate-200">
            <CardContent className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Upload className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-slate-900">Upload Documents</h3>
                <Badge className="ml-auto bg-slate-100 text-slate-600 hover:bg-slate-100">Optional</Badge>
              </div>
              <p className="text-xs text-slate-500 mb-4">Drag and drop files or click to browse. Uploads speed up verification.</p>
              <div className="grid sm:grid-cols-2 gap-3">
                {uploads.map((u) => (
                  <UploadCard key={u.key} label={u.label} icon={u.icon} optional={u.optional}
                    file={files[u.key]} onFile={(f) => setFiles({ ...files, [u.key]: f })} />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div>
          <Card className="rounded-3xl border-slate-200 sticky top-52">
            <CardContent className="p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Verification Progress</div>
              <div className="mt-3 text-4xl font-bold text-slate-900">{totalPct}%</div>
              <Progress value={totalPct} className="mt-3 h-2" />
              <div className="mt-4 space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Identity Verified</span><span className="font-semibold text-slate-900">{completed}/{checklist.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Documents Uploaded</span><span className="font-semibold text-slate-900">{uploadCount}/{uploads.length}</span>
                </div>
              </div>
              <div className="mt-5 rounded-xl bg-blue-50 border border-blue-100 p-3 text-xs text-blue-900">
                <div className="font-semibold mb-1 flex items-center gap-1"><Sparkles className="h-3 w-3" /> Pro tip</div>
                Businesses with 80%+ verification receive 3x more inquiries.
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="mt-8 max-w-4xl mx-auto flex items-center justify-between gap-3">
        <Button type="button" onClick={prev} variant="outline" size="lg" className="h-12 px-6 rounded-xl">
          <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
        </Button>
        <div className="flex items-center gap-3">
          <Button type="button" onClick={next} variant="ghost" size="lg" className="h-12 px-6 rounded-xl text-slate-600" disabled={saving}>
            Skip for Now
          </Button>
          <Button type="button" onClick={next} size="lg" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-8 rounded-xl shadow-lg shadow-blue-600/20 disabled:opacity-40">
            {isFinal ? (
              saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Finishing…</> : <>Finish Setup <Check className="h-4 w-4 ml-1.5" strokeWidth={3} /></>
            ) : (
              <>Continue <ArrowRight className="h-4 w-4 ml-1.5" /></>
            )}
          </Button>
        </div>
      </div>
    </motion.div>
  )
}

/* ------------------------------ STEP 4 ------------------------------ */
function Step4Profile({ role, profile, setProfile, next, prev, saving }) {
  const bind = (k) => ({ value: profile[k] || '', onChange: (e) => setProfile({ ...profile, [k]: e.target.value }) })

  return (
    <motion.div key="step4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.4 }}>
      <div className="text-center mb-8">
        <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">Complete Your Business Profile</h2>
        <p className="mt-2 text-slate-600">A rich profile helps you get discovered and build trust with partners.</p>
      </div>

      <div className="max-w-4xl mx-auto space-y-5">
        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><ImageIcon className="h-5 w-5 text-blue-600" /> Branding</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <UploadCard label={role === 'manufacturer' ? 'Company Logo' : 'Business Logo'} icon={ImageIcon} file={profile.logo} onFile={(f) => setProfile({ ...profile, logo: f })} hint="Square PNG recommended" />
              <UploadCard label={role === 'manufacturer' ? 'Cover Banner' : 'Store Images'} icon={ImageIcon} file={profile.banner} onFile={(f) => setProfile({ ...profile, banner: f })} hint="Wide format 1600x400" />
              {role === 'manufacturer' && (
                <>
                  <UploadCard label="Factory Images" icon={Camera} file={profile.factoryImages} onFile={(f) => setProfile({ ...profile, factoryImages: f })} />
                  <UploadCard label="Factory Video" icon={Video} file={profile.factoryVideo} onFile={(f) => setProfile({ ...profile, factoryVideo: f })} hint="MP4 up to 100MB" />
                  <UploadCard label="Product Catalogue (PDF)" icon={FileText} file={profile.catalogue} onFile={(f) => setProfile({ ...profile, catalogue: f })} />
                </>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl border-slate-200">
          <CardContent className="p-6">
            <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><FileText className="h-5 w-5 text-blue-600" /> About Your Business</h3>
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Business Description</label>
            <textarea rows={4} placeholder={role === 'manufacturer' ? 'Tell buyers what makes your factory unique...' : 'Tell manufacturers about your store and buying preferences...'}
              className="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm focus:outline-none focus:ring-4 focus:ring-blue-100 focus:border-blue-600 resize-none"
              {...bind('description')} />
            <p className="mt-1 text-xs text-slate-500">A short pitch (100-300 words) appears on your public profile.</p>
          </CardContent>
        </Card>

        {role === 'manufacturer' ? (
          <Card className="rounded-3xl border-slate-200">
            <CardContent className="p-6">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Package className="h-5 w-5 text-blue-600" /> Trade Terms</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <FloatingSelect label="Minimum Order Quantity (MOQ)" options={['50 pairs','100 pairs','250 pairs','500 pairs','1000+ pairs']} {...bind('moq')} />
                <FloatingSelect label="Payment Terms" options={['100% Advance','50% Advance / 50% on Delivery','30 days credit','60 days credit','LC / Bank Guarantee']} {...bind('paymentTerms')} />
                <FloatingSelect label="Dispatch Time" options={['Within 3 days','3-7 days','7-15 days','15-30 days','Made to order']} {...bind('dispatch')} />
                <FloatingInput label="Working Hours" icon={Calendar} {...bind('workingHours')} hint="E.g. Mon-Sat, 9:30 AM - 7:00 PM" />
                <div className="md:col-span-2">
                  <FloatingInput label="Social Links (comma separated)" icon={Globe} {...bind('socials')} hint="LinkedIn, Instagram, Facebook URLs" />
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="rounded-3xl border-slate-200">
            <CardContent className="p-6">
              <h3 className="font-semibold text-slate-900 mb-4 flex items-center gap-2"><Package className="h-5 w-5 text-blue-600" /> Buying Preferences</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <FloatingInput label="Preferred Brands" icon={Zap} {...bind('preferredBrands')} hint="E.g. Nike, Puma, Campus" />
                <FloatingSelect label="Team Size" options={['1-5','6-15','16-50','51-100','100+']} {...bind('teamSize')} />
                <div className="md:col-span-2">
                  <FloatingInput label="Warehouse Address" icon={MapPin} {...bind('warehouse')} hint="Where you receive bulk shipments" />
                </div>
                <div className="md:col-span-2">
                  <FloatingInput label="Delivery Address (if different)" icon={MapPin} {...bind('delivery')} hint="Leave blank if same as warehouse" />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-between gap-3">
          <Button type="button" onClick={prev} variant="outline" size="lg" className="h-12 px-6 rounded-xl">
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back
          </Button>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-3 w-3 text-green-500" /> Autosaved
          </div>
          <Button type="button" onClick={next} disabled={saving} size="lg" className="bg-blue-600 hover:bg-blue-700 text-white h-12 px-8 rounded-xl shadow-lg shadow-blue-600/20 disabled:opacity-40">
            {saving ? <><Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> Finalizing</> : <>Finish Setup <Sparkles className="h-4 w-4 ml-1.5" /></>}
          </Button>
        </div>
      </div>
    </motion.div>
  )
}

/* ------------------------------ CONFETTI ------------------------------ */
function Confetti() {
  const pieces = useMemo(() => Array.from({ length: 60 }).map((_, i) => ({
    id: i, x: Math.random() * 100, delay: Math.random() * 0.6, dur: 2 + Math.random() * 1.5,
    color: ['#2563EB','#22C55E','#F97316','#EAB308','#8B5CF6'][i % 5], rot: Math.random() * 360,
  })), [])
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -20, x: `${p.x}vw`, rotate: 0, opacity: 1 }}
          animate={{ y: '110vh', rotate: p.rot + 720, opacity: [1, 1, 0] }}
          transition={{ delay: p.delay, duration: p.dur, ease: 'easeIn' }}
          className="absolute top-0 h-2.5 w-2.5 rounded-sm"
          style={{ background: p.color }}
        />
      ))}
    </div>
  )
}

/* ------------------------------ COMPLETION ------------------------------ */
function Completion({ role, data }) {
  const router = useRouter()
  const checklist = role === 'manufacturer' ? [
    { label: 'Business Registered', done: true },
    { label: 'Upload Products', done: false },
    { label: 'Complete Profile', done: false },
    { label: 'Receive First Inquiry', done: false },
    { label: 'Get Verified Badge', done: false },
  ] : [
    { label: 'Business Registered', done: true },
    { label: 'Browse Products', done: false },
    { label: 'Save Manufacturers', done: false },
    { label: 'Place First Order', done: false },
    { label: 'Invite Team Members', done: false },
  ]
  const doneCount = checklist.filter((c) => c.done).length
  const pct = Math.round((doneCount / checklist.length) * 100)

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-white via-blue-50/40 to-white">
      <Confetti />
      <div className="container pt-32 pb-20 relative">
        <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}
          className="max-w-3xl mx-auto text-center">
          <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
            className="mx-auto h-24 w-24 rounded-full bg-gradient-to-br from-blue-600 to-green-500 grid place-items-center shadow-2xl shadow-blue-600/40">
            <Trophy className="h-12 w-12 text-white" strokeWidth={2} />
          </motion.div>

          <Badge className="mt-6 bg-green-50 text-green-700 hover:bg-green-50 rounded-full">
            <PartyPopper className="h-3 w-3 mr-1" /> Registration Complete
          </Badge>
          <h1 className="mt-4 text-4xl md:text-6xl font-bold tracking-tight text-slate-900">Welcome to the <span className="text-gradient bg-gradient-to-r from-blue-600 to-green-500 bg-clip-text text-transparent">Marketplace!</span></h1>
          <p className="mt-4 text-lg text-slate-600">Your account has been successfully created.</p>
          {data?.businessName && (
            <p className="mt-1 text-sm text-slate-500">Signed up as <span className="font-semibold text-slate-900">{data.businessName}</span> · {role === 'manufacturer' ? 'Manufacturer' : 'Retailer'}</p>
          )}

          <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Button size="lg" onClick={() => router.push('/')} className="bg-blue-600 hover:bg-blue-700 text-white h-13 px-8 rounded-xl shadow-lg shadow-blue-600/30 text-base">
              {role === 'manufacturer' ? <><LayoutDashboard className="h-4 w-4 mr-2" /> Go to Seller Dashboard</> : <><Compass className="h-4 w-4 mr-2" /> Explore Products</>}
            </Button>
            <Button size="lg" variant="outline" className="h-13 px-8 rounded-xl text-base">
              {role === 'manufacturer' ? <><PackagePlus className="h-4 w-4 mr-2" /> Upload Your First Product</> : <><UserPlus className="h-4 w-4 mr-2" /> Complete Your Profile</>}
            </Button>
          </div>

          <Card className="mt-12 text-left rounded-3xl border-slate-200 shadow-sm">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-slate-900">Onboarding Checklist</h3>
                  <p className="text-xs text-slate-500">Complete these to unlock the full platform</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-slate-900">{doneCount}/{checklist.length}</div>
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Completed</div>
                </div>
              </div>
              <Progress value={pct} className="h-2 mb-5" />
              <div className="space-y-2.5">
                {checklist.map((c, i) => (
                  <motion.div key={c.label} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 + i * 0.08 }}
                    className={cn('flex items-center gap-3 rounded-xl p-3 border', c.done ? 'bg-green-50 border-green-200' : 'bg-white border-slate-200')}>
                    <div className={cn('h-7 w-7 rounded-full grid place-items-center shrink-0', c.done ? 'bg-green-500' : 'bg-slate-200')}>
                      {c.done ? <Check className="h-4 w-4 text-white" strokeWidth={3} /> : <span className="h-2 w-2 rounded-full bg-slate-400" />}
                    </div>
                    <span className={cn('text-sm', c.done ? 'text-green-800 font-medium' : 'text-slate-700')}>{c.label}</span>
                    {!c.done && <span className="ml-auto text-xs text-blue-600 font-medium">Start →</span>}
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}

/* ------------------------------ MAIN PAGE ------------------------------ */
function GetStartedPage() {
  const [step, setStep] = useState(1)
  const [role, setRole] = useState('')
  const [info, setInfo] = useState({})
  const [files, setFiles] = useState({})
  const [profile, setProfile] = useState({})
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [savedId, setSavedId] = useState(null)
  // Duplicate-account state. When populated, a "Duplicate account found"
  // modal is shown with a one-tap "Sign in with this <kind>" button that
  // pre-fills the /login page.
  //   kind: 'email' | 'mobile' | 'gstin'
  //   identifier: the raw value the user just entered
  const [dupe, setDupe] = useState(null)

  // Load saved draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const s = JSON.parse(raw)
        if (s.role) setRole(s.role)
        if (s.info) setInfo(s.info)
        if (s.profile) setProfile(s.profile)
        if (s.step && !s.done) {
          // Clamp restored step to the max allowed for the selected role. A user
          // whose draft was saved on the legacy 4-step manufacturer flow would
          // otherwise land on a blank step 4 that no longer renders.
          const maxStep = getTotalSteps(s.role || '')
          setStep(Math.min(s.step, maxStep))
        }
        if (s.savedId) setSavedId(s.savedId)
      }
    } catch {}
  }, [])

  // Autosave
  useEffect(() => {
    const payload = { step, role, info, profile, savedId }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  }, [step, role, info, profile, savedId])

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }) }, [step, done])

  async function persist(partial) {
    try {
      const body = { id: savedId, role, info, profile, ...partial }
      const r = await fetch('/api/onboarding', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json()
      if (j.ok && j.id) setSavedId(j.id)
    } catch {}
  }

  async function finish() {
    setSaving(true)
    // Persist a final snapshot with completed status.
    await persist({ status: 'completed', completedAt: new Date().toISOString() })

    // Finalize: create real user account, copy KYC data, issue session so user
    // is auto-logged in. `info.password` was captured on Step 2 alongside the
    // rest of the business data.
    try {
      const r = await fetch('/api/onboarding/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: savedId,
          role,
          info,
          profile,
          password: info.password,
        }),
      })
      const j = await r.json()
      if (!r.ok || !j.ok) {
        setSaving(false)
        // Duplicate-account guard from the backend. Instead of a plain
        // alert(), pop the modal with a one-tap sign-in CTA so the user
        // doesn't get stuck at the last step.
        if (j.code === 'EMAIL_EXISTS')  return setDupe({ kind: 'email',  identifier: info?.email })
        if (j.code === 'MOBILE_EXISTS') return setDupe({ kind: 'mobile', identifier: info?.mobile })
        if (j.code === 'GSTIN_EXISTS')  return setDupe({ kind: 'gstin',  identifier: info?.gst })
        alert(j.error || 'Could not create your account. Please try again or contact support.')
        return
      }
      // Clear the local draft so a returning user doesn't see the wizard again.
      try { localStorage.removeItem(STORAGE_KEY) } catch {}
      setSaving(false)
      // Redirect straight to the role-specific dashboard so the new user
      // lands where they can actually work — the confetti "welcome" screen
      // was pretty but slowed manufacturers down from seeing their store.
      const target = j.redirect || (role === 'manufacturer' ? '/seller/dashboard' : '/retailer/explore')
      if (typeof window !== 'undefined') window.location.href = target
    } catch (e) {
      setSaving(false)
      alert('Network error while creating your account. Please try again.')
    }
  }

  if (done) return (
    <>
      <Header />
      <Completion role={role} data={info} />
    </>
  )

  return (
    <div className="min-h-screen bg-white">
      <Header />
      <HeroBlock step={step} role={role} />
      <StepProgress step={step} role={role} />

      <div className="container py-10 md:py-14">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <Step1Role key="s1" role={role} setRole={setRole} next={() => { persist({}); setStep(2) }} />
          )}
          {step === 2 && (
            <Step2Info key="s2" role={role} data={info} setData={setInfo}
              onDuplicate={setDupe}
              next={(v) => { setInfo(v); persist({ info: v }); setStep(3) }}
              prev={() => setStep(1)} />
          )}
          {step === 3 && (
            <Step3Verify key="s3" role={role} data={info} files={files} setFiles={setFiles}
              isFinal={role === 'manufacturer'}
              saving={saving}
              next={() => {
                if (role === 'manufacturer') {
                  finish()
                } else {
                  persist({})
                  setStep(4)
                }
              }}
              prev={() => setStep(2)} />
          )}
          {step === 4 && role !== 'manufacturer' && (
            <Step4Profile key="s4" role={role} profile={profile} setProfile={setProfile}
              saving={saving} next={finish} prev={() => setStep(3)} />
          )}
        </AnimatePresence>
      </div>

      {/* Mobile sticky nav */}
      <div className="md:hidden fixed bottom-4 left-4 right-4 z-40">
        <div className="rounded-2xl bg-white/95 backdrop-blur border border-slate-200 shadow-lg px-4 py-3 flex items-center justify-between">
          <div className="text-xs">
            <div className="font-semibold text-slate-900">Step {step} of {getTotalSteps(role)}</div>
            <div className="text-slate-500">{getStepLabels(role)[step - 1]}</div>
          </div>
          <div className="flex items-center gap-1">
            {Array.from({ length: getTotalSteps(role) }, (_, i) => i + 1).map((n) => (
              <div key={n} className={cn('h-1.5 w-6 rounded-full', n <= step ? 'bg-blue-600' : 'bg-slate-200')} />
            ))}
          </div>
        </div>
      </div>

      {/* Duplicate-account modal — global overlay, blocks the page until
          dismissed. Rendered here so it's above every step. */}
      <AnimatePresence>
        {dupe && <DuplicateAccountModal dupe={dupe} onClose={() => setDupe(null)} />}
      </AnimatePresence>
    </div>
  )
}

export default GetStartedPage
