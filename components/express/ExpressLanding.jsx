'use client'
/**
 * Procur Express — hyperlocal logistics landing page (client component).
 * All motion + interactivity lives here. Server wrapper (page.js) owns
 * <metadata> + JSON-LD.
 */
import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import {
  Zap, Truck, Leaf, MapPin, Clock, Package, ArrowRight, CheckCircle2,
  BatteryCharging, Route, Building2, Store, ShoppingBag, Radio, Timer,
  ShieldCheck, PackageCheck, Undo2, RefreshCcw, Boxes, Compass, Sparkles,
  Bike, Navigation, HeartHandshake,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const BENEFITS = [
  { icon: Timer,            title: 'Delivery in 30 Minutes',                  body: 'From warehouse to retailer in half an hour on our fastest lanes — where service is available.' },
  { icon: BatteryCharging,  title: '100% Electric Vehicle Fleet',             body: 'Procur-operated e-scooters and e-vans, purpose-built for last-mile B2B loads.' },
  { icon: Navigation,       title: 'Live GPS Tracking',                       body: 'Retailer + brand see the parcel move in real-time, from pickup to signature.' },
  { icon: Building2,        title: 'Hyperlocal Warehousing',                  body: 'Micro-fulfilment centres near demand clusters slash first-mile distance.' },
  { icon: PackageCheck,     title: 'Same-Day Fulfilment',                     body: 'Cut-off as late as 6 PM. Deliveries dispatched the same day, every day.' },
  { icon: Leaf,             title: 'Sustainable & Carbon-Conscious Delivery', body: 'Zero-emission last-mile that lets your brand ship greener without changing suppliers.' },
]

const STEPS = [
  { n: 1, title: 'Retailer places an order',        body: 'A retailer confirms the order on Procur.',                                icon: ShoppingBag },
  { n: 2, title: 'Inventory is allocated',           body: 'The nearest Procur warehouse or brand inventory is auto-matched.',        icon: Boxes },
  { n: 3, title: 'Pick, pack, invoice',              body: 'Warehouse staff pick, pack, and generate the GST-compliant invoice.',    icon: Package },
  { n: 4, title: 'EV rider collects the parcel',     body: 'A trained Procur Express partner picks up the parcel on an electric vehicle.', icon: Bike },
  { n: 5, title: 'Delivered in ~30 minutes',         body: 'The retailer receives it with live tracking — signature captured on the app.', icon: CheckCircle2 },
]

const SERVICES = [
  { icon: Zap,          title: 'Hyperlocal Delivery',      body: '30-minute last-mile on our EV fleet.' },
  { icon: Building2,    title: 'Warehouse Fulfilment',     body: 'Store inventory in Procur fulfilment centres.' },
  { icon: Clock,        title: 'Scheduled Deliveries',     body: 'Book a slot — morning, afternoon, evening.' },
  { icon: Truck,        title: 'Same-Day Bulk Delivery',   body: 'Cartons and pallets moved same-day.' },
  { icon: RefreshCcw,   title: 'Store-to-Store Transfers', body: 'Balance inventory between retailer stores.' },
  { icon: Undo2,        title: 'Returns Pickup',           body: 'Reverse pickup on the same EV network.' },
]

const FLEET = [
  { icon: BatteryCharging, title: '100% Electric Vehicles',   body: 'Zero-tailpipe emissions, quieter neighbourhoods, lower TCO.' },
  { icon: Navigation,      title: 'GPS Tracking',              body: 'Sub-minute location refresh on every parcel and every rider.' },
  { icon: HeartHandshake,  title: 'Trained Delivery Partners', body: 'Uniformed, verified, safety-trained — with retailer etiquette playbooks.' },
  { icon: Leaf,            title: 'Eco-Friendly Operations',   body: 'Battery-swap network + renewable-powered charging hubs.' },
]

const COMPARE = [
  { label: 'Faster fulfilment',              procur: '~30 min last-mile', legacy: '24–72 hours' },
  { label: 'Delays / re-attempts',           procur: 'Rare (same-day cutoff)', legacy: 'Common' },
  { label: 'Dedicated B2B logistics',        procur: 'Yes',              legacy: 'Consumer-first' },
  { label: 'Real-time visibility',           procur: 'Live GPS + status', legacy: 'Basic status pings' },
  { label: 'Sustainable delivery model',     procur: '100% EV, greener',  legacy: 'ICE fleets' },
  { label: 'Integrated with Procur',         procur: 'Native — zero setup', legacy: 'Manual handoffs' },
]

const TRACK_STATES = [
  { key: 'confirmed', label: 'Order Confirmed', body: 'Received at 14:02', icon: CheckCircle2 },
  { key: 'picked',    label: 'Picked',          body: 'Warehouse A-2, Kalyan',  icon: PackageCheck },
  { key: 'transit',   label: 'In Transit',      body: 'EV · 12 min away',       icon: Route },
  { key: 'arriving',  label: 'Arriving',        body: 'Riding to your store',   icon: Bike },
  { key: 'delivered', label: 'Delivered',       body: 'Signed by store manager', icon: HeartHandshake },
]

const COVERAGE_CITIES = [
  { name: 'Bengaluru', live: true },
  { name: 'Mumbai',    live: true },
  { name: 'Pune',      live: false },
  { name: 'Delhi NCR', live: false },
  { name: 'Hyderabad', live: false },
  { name: 'Chennai',   live: false },
  { name: 'Kolkata',   live: false },
  { name: 'Ahmedabad', live: false },
]

/* ------------------------------------------------------------------ */

export default function ExpressLanding() {
  return (
    <>
      <Hero />
      <Benefits />
      <HowItWorks />
      <Services />
      <Fleet />
      <LiveTracking />
      <Compare />
      <Coverage />
      <FinalCTA />
    </>
  )
}

/* -------- Hero -------- */

function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden pt-28 md:pt-32 pb-16 md:pb-24 bg-slate-950 text-white">
      <div aria-hidden="true" className="absolute inset-0">
        <div className="absolute inset-0 opacity-70"
          style={{ backgroundImage: 'radial-gradient(circle at 15% 20%, rgba(16,185,129,.45), transparent 45%), radial-gradient(circle at 85% 70%, rgba(59,130,246,.45), transparent 45%), radial-gradient(circle at 60% 40%, rgba(163,230,53,.25), transparent 55%)' }} />
        <div className="absolute inset-0 opacity-[.06]"
          style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)', backgroundSize: '52px 52px' }} />
      </div>
      <div className="container relative grid lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6">
          <motion.span initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
            className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 backdrop-blur border border-emerald-400/30 text-emerald-200 px-3 py-1 text-xs font-bold uppercase tracking-widest">
            <Zap className="h-3.5 w-3.5" /> New Service
          </motion.span>
          <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
            id="hero-heading" className="mt-4 text-4xl md:text-6xl font-black tracking-tight leading-[1.05]">
            30-Minute Footwear Delivery <span className="bg-gradient-to-r from-emerald-300 via-lime-300 to-cyan-300 bg-clip-text text-transparent">Powered by EVs.</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-5 text-lg text-slate-200/90 leading-relaxed max-w-xl">
            Procur Express helps footwear brands deliver products to retailers within 30 minutes using our dedicated electric vehicle fleet and strategically located warehouses.
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-8 flex flex-wrap gap-3">
            <a href="#final-cta" className="inline-flex items-center gap-1.5 h-12 px-6 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold shadow-[0_10px_30px_-8px_rgba(16,185,129,.6)] hover:-translate-y-0.5 transition-all">
              Start Delivering <ArrowRight className="h-4 w-4" />
            </a>
            <a href="mailto:express-partners@procur.in" className="inline-flex items-center gap-1.5 h-12 px-6 rounded-full border border-white/25 backdrop-blur text-white text-sm font-semibold hover:bg-white/10 transition-colors">
              Become a Logistics Partner
            </a>
          </motion.div>
          <motion.dl initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25, duration: 0.5 }}
            className="mt-10 grid grid-cols-3 gap-4 md:gap-6 max-w-md">
            {[
              { k: 'Delivery', v: '~30 min' },
              { k: 'Fleet',    v: '100% EV' },
              { k: 'Coverage', v: 'City-wide' },
            ].map((s) => (
              <div key={s.k} className="rounded-2xl bg-white/5 border border-white/10 backdrop-blur px-3 py-3">
                <dt className="text-[10px] uppercase tracking-widest text-slate-300">{s.k}</dt>
                <dd className="mt-0.5 text-xl font-bold">{s.v}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* Illustration card */}
        <div className="lg:col-span-6">
          <HeroIllustration />
        </div>
      </div>
    </section>
  )
}

function HeroIllustration() {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 }}
      className="relative aspect-[4/5] max-w-md mx-auto">
      <div className="absolute inset-0 rounded-[36px] bg-gradient-to-br from-white/10 to-white/0 backdrop-blur border border-white/15 overflow-hidden">
        <div className="absolute inset-4 rounded-[28px] bg-slate-900/70 overflow-hidden">
          {/* Sky background */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-800/60 to-emerald-950/30" />
          {/* Route line SVG */}
          <svg viewBox="0 0 400 500" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="routeGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            <path d="M60 420 C 90 320, 150 380, 200 260 S 320 200, 340 80"
              fill="none" stroke="url(#routeGrad)" strokeWidth="3" strokeDasharray="6 6"
              strokeLinecap="round" />
            <motion.circle r="5" fill="#a7f3d0"
              initial={{ offsetDistance: '0%' }}
              animate={{ offsetDistance: '100%' }}
              transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
              style={{ offsetPath: "path('M60 420 C 90 320, 150 380, 200 260 S 320 200, 340 80')" }}
            />
          </svg>

          {/* Warehouse pin */}
          <div className="absolute" style={{ left: '10%', bottom: '18%' }}>
            <PinBubble icon={<Building2 className="h-4 w-4 text-emerald-300" />} label="Warehouse" sub="Kalyan" />
          </div>
          {/* Retail pin */}
          <div className="absolute" style={{ right: '10%', top: '10%' }}>
            <PinBubble icon={<Store className="h-4 w-4 text-cyan-300" />} label="Retailer" sub="ETA 8 min" />
          </div>

          {/* Rider */}
          <motion.div
            initial={{ x: 40, y: 320 }}
            animate={{ x: [40, 200, 300], y: [320, 220, 90] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
            className="absolute"
          >
            <div className="h-12 w-12 rounded-2xl bg-emerald-500 grid place-items-center shadow-[0_10px_30px_-6px_rgba(16,185,129,.6)] ring-1 ring-emerald-300">
              <Bike className="h-6 w-6 text-slate-900" />
            </div>
          </motion.div>

          {/* Info card bottom */}
          <div className="absolute inset-x-4 bottom-4 rounded-2xl bg-white/95 backdrop-blur border border-white/60 shadow-lg p-3 text-slate-900">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-500/15 grid place-items-center">
                <BatteryCharging className="h-4 w-4 text-emerald-700" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] uppercase tracking-widest text-slate-500 font-bold">Procur EV · XPR-042</div>
                <div className="text-sm font-bold">Delivering 3 orders — 8 min ETA</div>
              </div>
              <div className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">LIVE</div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

function PinBubble({ icon, label, sub }) {
  return (
    <div className="rounded-xl bg-white/95 border border-white/60 shadow-md px-2 py-1.5 text-slate-900 backdrop-blur">
      <div className="flex items-center gap-1.5">
        <div className="h-6 w-6 rounded-md bg-slate-100 grid place-items-center">{icon}</div>
        <div>
          <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">{label}</div>
          <div className="text-xs font-bold leading-tight">{sub}</div>
        </div>
      </div>
    </div>
  )
}

/* -------- Benefits -------- */

function Benefits() {
  return (
    <section aria-labelledby="benefits-heading" className="container py-16 md:py-24">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">Benefits</span>
        <h2 id="benefits-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Everything the last mile has been missing.</h2>
        <p className="mt-4 text-slate-600 leading-relaxed">Purpose-built for B2B footwear — not repurposed from consumer delivery.</p>
      </div>
      <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {BENEFITS.map(({ icon: Icon, title, body }, i) => (
          <motion.article key={title}
            initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            transition={{ duration: 0.35, delay: (i % 3) * 0.05 }}
            className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-emerald-200 hover:shadow-lg hover:-translate-y-0.5 transition-all">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 grid place-items-center text-white shadow-sm">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

/* -------- How it works -------- */

function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="bg-slate-50 border-y border-slate-100">
      <div className="container py-16 md:py-24">
        <div className="max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">How it works</span>
          <h2 id="how-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Order to doorstep in five steps.</h2>
          <p className="mt-4 text-slate-600 leading-relaxed">Live tracking at every stage. Signature capture on delivery. Zero manual coordination.</p>
        </div>
        <ol className="mt-12 grid md:grid-cols-5 gap-4 relative">
          <div className="hidden md:block absolute top-6 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-emerald-200 via-teal-300 to-emerald-200" aria-hidden="true" />
          {STEPS.map(({ n, title, body, icon: Icon }, i) => (
            <motion.li key={n}
              initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ duration: 0.35, delay: i * 0.06 }}
              className="relative rounded-2xl border border-slate-200 bg-white p-5">
              <div className="relative mx-auto md:mx-0 h-12 w-12 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white grid place-items-center font-bold shadow-lg shadow-emerald-500/25">
                {n}
                <motion.span className="absolute inset-0 rounded-full bg-emerald-400/40"
                  animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
                  transition={{ duration: 2.4, delay: i * 0.4, repeat: Infinity }} />
              </div>
              <div className="mt-4 inline-flex items-center gap-1.5 text-slate-900">
                <Icon className="h-4 w-4 text-emerald-600" />
                <span className="font-bold text-sm">{title}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{body}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* -------- Services -------- */

function Services() {
  return (
    <section aria-labelledby="services-heading" className="container py-16 md:py-24">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">Services</span>
        <h2 id="services-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">More than 30-minute delivery.</h2>
      </div>
      <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SERVICES.map(({ icon: Icon, title, body }, i) => (
          <motion.div key={title}
            initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            transition={{ duration: 0.3, delay: (i % 3) * 0.04 }}
            className="group rounded-2xl bg-white border border-slate-200 p-5 hover:border-emerald-200 hover:shadow-md hover:-translate-y-0.5 transition-all">
            <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-700 grid place-items-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

/* -------- Fleet -------- */

function Fleet() {
  return (
    <section aria-labelledby="fleet-heading" className="bg-slate-950 text-white">
      <div className="container py-16 md:py-24 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">Our fleet</span>
          <h2 id="fleet-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight">A dedicated B2B EV network.</h2>
          <p className="mt-4 text-slate-300 leading-relaxed">Every kilometre covered by Procur Express is zero-tailpipe emission. We run our own fleet so we own uptime, safety, and quality.</p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 px-3 py-1 text-xs font-semibold">
            <Leaf className="h-3.5 w-3.5" /> 100% carbon-conscious last mile
          </div>
        </div>
        <ul className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
          {FLEET.map(({ icon: Icon, title, body }) => (
            <li key={title} className="rounded-2xl bg-slate-900 border border-slate-800 p-5 hover:border-emerald-500/40 transition-colors">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 text-emerald-300 grid place-items-center">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-white">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-400 leading-relaxed">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* -------- Live Tracking preview -------- */

function LiveTracking() {
  const [step, setStep] = useState(2)
  useEffect(() => {
    const t = setInterval(() => setStep((s) => (s + 1) % TRACK_STATES.length), 2200)
    return () => clearInterval(t)
  }, [])
  return (
    <section aria-labelledby="tracking-heading" className="container py-16 md:py-24 grid lg:grid-cols-12 gap-10 items-center">
      <div className="lg:col-span-5">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">Live tracking</span>
        <h2 id="tracking-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Watch every parcel move in real-time.</h2>
        <p className="mt-4 text-slate-600 leading-relaxed">Retailers and brands see the same live view — no more “where is my order?” calls.</p>
        <ul className="mt-6 space-y-2 text-sm text-slate-700">
          {['Sub-minute location refresh', 'Live ETA that updates dynamically', 'Push + email + SMS notifications', 'Delivery signature captured on-device'].map((x) => (
            <li key={x} className="inline-flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> {x}</li>
          ))}
        </ul>
      </div>

      <div className="lg:col-span-7">
        <div className="rounded-3xl bg-white ring-1 ring-slate-200 shadow-[0_1px_2px_rgba(15,23,42,.04),0_28px_60px_-25px_rgba(15,23,42,.24)] overflow-hidden">
          {/* Fake map */}
          <div className="relative h-48 md:h-56 bg-gradient-to-br from-emerald-50 via-white to-cyan-50 overflow-hidden">
            <div className="absolute inset-0 opacity-40"
              style={{ backgroundImage: 'linear-gradient(rgba(15,23,42,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,.08) 1px, transparent 1px)', backgroundSize: '36px 36px' }} />
            <svg viewBox="0 0 600 220" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <defs>
                <linearGradient id="routeMap" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              <path d="M40 170 C 150 120, 250 200, 340 100 S 500 60, 560 40" stroke="url(#routeMap)" strokeWidth="3" fill="none" strokeDasharray="6 6" strokeLinecap="round" />
              <motion.circle r="6" fill="#10b981"
                animate={{ offsetDistance: '100%' }}
                initial={{ offsetDistance: '0%' }}
                transition={{ duration: 5, repeat: Infinity, ease: 'linear' }}
                style={{ offsetPath: "path('M40 170 C 150 120, 250 200, 340 100 S 500 60, 560 40')" }} />
            </svg>
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700">
              <Radio className="h-3 w-3 text-emerald-600 animate-pulse" /> Live · 8 min ETA
            </div>
            <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700">
              <Bike className="h-3 w-3 text-emerald-600" /> XPR-042
            </div>
          </div>
          {/* Timeline */}
          <div className="p-5 md:p-6 space-y-3">
            {TRACK_STATES.map((s, i) => {
              const state = i < step ? 'done' : i === step ? 'active' : 'idle'
              const Icon = s.icon
              return (
                <div key={s.key} className="flex items-center gap-3">
                  <div className={cn(
                    'h-9 w-9 rounded-xl grid place-items-center shrink-0 transition-colors',
                    state === 'done' && 'bg-emerald-600 text-white',
                    state === 'active' && 'bg-emerald-100 text-emerald-700 ring-4 ring-emerald-500/20 animate-pulse',
                    state === 'idle' && 'bg-slate-100 text-slate-400',
                  )}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1">
                    <div className={cn('text-sm font-bold', state === 'idle' ? 'text-slate-500' : 'text-slate-900')}>{s.label}</div>
                    <div className="text-[11px] text-slate-500">{s.body}</div>
                  </div>
                  {state === 'done' && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------- Comparison -------- */

function Compare() {
  return (
    <section aria-labelledby="compare-heading" className="bg-slate-50 border-y border-slate-100">
      <div className="container py-16 md:py-24">
        <div className="max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">Why Procur Express</span>
          <h2 id="compare-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Procur Express vs. traditional logistics.</h2>
        </div>
        <div className="mt-10 rounded-3xl border border-slate-200 bg-white overflow-hidden">
          <div className="grid grid-cols-3 text-xs md:text-sm font-bold uppercase tracking-widest bg-slate-100 text-slate-600">
            <div className="px-4 py-3">Capability</div>
            <div className="px-4 py-3 text-emerald-700 bg-emerald-50 inline-flex items-center gap-1.5"><Zap className="h-3.5 w-3.5" /> Procur Express</div>
            <div className="px-4 py-3 text-slate-500">Traditional logistics</div>
          </div>
          {COMPARE.map((row, i) => (
            <div key={row.label} className={cn('grid grid-cols-3 text-sm', i !== 0 && 'border-t border-slate-100')}>
              <div className="px-4 py-3 font-semibold text-slate-900">{row.label}</div>
              <div className="px-4 py-3 bg-emerald-50/40 text-emerald-800 font-semibold inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> {row.procur}
              </div>
              <div className="px-4 py-3 text-slate-600">{row.legacy}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------- Coverage -------- */

function Coverage() {
  return (
    <section aria-labelledby="coverage-heading" className="container py-16 md:py-24">
      <div className="grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-5">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-600">Coverage</span>
          <h2 id="coverage-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Launching city by city across India.</h2>
          <p className="mt-4 text-slate-600 leading-relaxed">We stand up a Procur Express hub only when we can deliver the full 30-minute promise. Live in Bengaluru & Mumbai — more cities on the way.</p>
          <a href="mailto:express-partners@procur.in" className="mt-6 inline-flex items-center gap-1.5 h-11 px-6 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors">
            Request your city <ArrowRight className="h-4 w-4" />
          </a>
        </div>
        <div className="lg:col-span-7">
          <div className="relative rounded-3xl bg-gradient-to-br from-emerald-50 via-white to-cyan-50 border border-slate-200 overflow-hidden aspect-[16/10]">
            <div className="absolute inset-0 opacity-40"
              style={{ backgroundImage: 'linear-gradient(rgba(15,23,42,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(15,23,42,.06) 1px, transparent 1px)', backgroundSize: '44px 44px' }} />
            <div className="absolute inset-0 grid grid-cols-4 gap-3 p-4 md:p-6 content-center">
              {COVERAGE_CITIES.map((c) => (
                <div key={c.name}
                  className={cn(
                    'relative rounded-xl border p-3 backdrop-blur bg-white/85 transition-colors',
                    c.live ? 'border-emerald-300 shadow-sm' : 'border-slate-200',
                  )}>
                  <div className="flex items-center gap-1.5">
                    <MapPin className={cn('h-3.5 w-3.5', c.live ? 'text-emerald-600' : 'text-slate-400')} />
                    <span className="text-sm font-bold text-slate-900">{c.name}</span>
                  </div>
                  <div className={cn('mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest',
                    c.live ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500')}>
                    {c.live ? 'Live' : 'Soon'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------- Final CTA -------- */

function FinalCTA() {
  return (
    <section id="final-cta" aria-labelledby="cta-heading" className="container pb-24">
      <div className="relative overflow-hidden rounded-3xl bg-slate-950 text-white p-8 md:p-14">
        <div className="absolute inset-0 opacity-40 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 15% 30%, rgba(16,185,129,.55), transparent 45%), radial-gradient(circle at 85% 70%, rgba(59,130,246,.35), transparent 55%)' }} />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 backdrop-blur border border-emerald-400/30 text-emerald-200 px-3 py-1 text-xs font-bold uppercase tracking-widest">
            <Sparkles className="h-3.5 w-3.5" /> Ready when you are
          </span>
          <h2 id="cta-heading" className="mt-4 text-3xl md:text-4xl font-black tracking-tight">Deliver faster. Sell faster. Grow faster.</h2>
          <p className="mt-4 text-slate-300 leading-relaxed">Empower your business with Procur Express and delight your retail partners with rapid, reliable, and sustainable delivery.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="mailto:express@procur.in" className="inline-flex items-center gap-1.5 h-12 px-6 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold shadow-[0_10px_30px_-8px_rgba(16,185,129,.6)] hover:-translate-y-0.5 transition-all">
              Start Delivering <ArrowRight className="h-4 w-4" />
            </a>
            <a href="mailto:sales@procur.in" className="inline-flex items-center gap-1.5 h-12 px-6 rounded-full border border-white/25 backdrop-blur text-white text-sm font-semibold hover:bg-white/10 transition-colors">
              Talk to Sales
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
