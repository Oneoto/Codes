'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Warehouse, Truck, Shield, Zap, PackageCheck, MapPin, BarChart3, ArrowRight,
  Clock, Sparkles, IndianRupee, Boxes, ScanBarcode, ThermometerSnowflake,
  ChevronDown, CheckCircle2, Layers, Building2, Rocket,
} from 'lucide-react'
import WarehouseForm from './WarehouseForm'
import { CITIES, BENEFITS, HOW_STEPS, FEATURES, PRICING, TESTIMONIALS, FAQ } from './config'

const fadeUp = { initial: { opacity: 0, y: 20 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-80px' }, transition: { duration: 0.5, ease: 'easeOut' } }

export default function WarehouseLanding() {
  return (
    <>
      <Hero />
      <Benefits />
      <HowItWorks />
      <FeaturesGrid />
      <CitiesServed />
      <Pricing />
      <Testimonials />
      <FAQSection />
      <FormSection />
    </>
  )
}

/* -------------------- Hero -------------------- */

function Hero() {
  return (
    <section className="relative overflow-hidden bg-slate-950 text-white pt-28 md:pt-36 pb-20">
      {/* Ambient gradient */}
      <div className="absolute inset-0 opacity-70"
        style={{ backgroundImage: 'radial-gradient(circle at 15% 20%, rgba(37,99,235,.55), transparent 50%), radial-gradient(circle at 85% 90%, rgba(124,58,237,.55), transparent 55%)' }} />
      <div className="absolute inset-0 opacity-[0.05]"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />

      <div className="container relative grid lg:grid-cols-2 gap-12 items-center">
        <motion.div {...fadeUp}>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur border border-white/15 px-3 py-1.5 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" /> Powered by Procur Express · 30-min hyperlocal delivery
          </div>
          <h1 className="mt-4 text-4xl md:text-6xl font-black leading-[1.05] tracking-tight">
            Warehouse your <span className="bg-gradient-to-r from-blue-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">inventory</span>.
            <br /> Deliver in minutes.
          </h1>
          <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-lg">
            Full-service storage + last-mile fulfillment for footwear manufacturers. Pay per SKU per day. Zero lock-in. Live dashboard.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#warehouse-form" className="inline-flex items-center gap-2 rounded-full bg-white text-slate-900 px-6 h-12 font-semibold text-sm shadow-lg shadow-blue-600/30 hover:-translate-y-0.5 transition-all">
              Get a warehousing quote <ArrowRight className="h-4 w-4" />
            </a>
            <a href="#how-it-works" className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 backdrop-blur px-6 h-12 font-semibold text-sm hover:bg-white/10 transition-all">
              See how it works
            </a>
          </div>
          <div className="mt-8 grid grid-cols-3 gap-4 max-w-md">
            {[
              { k: '12+',    v: 'Cities live' },
              { k: '30 min', v: 'Hyperlocal SLA' },
              { k: '99.4%',  v: 'Pick accuracy' },
            ].map((s) => (
              <div key={s.k}>
                <div className="text-2xl md:text-3xl font-black bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">{s.k}</div>
                <div className="mt-0.5 text-xs text-slate-400">{s.v}</div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="relative">
          <div className="relative rounded-3xl overflow-hidden shadow-2xl ring-1 ring-white/10">
            <img src="https://images.pexels.com/photos/10697106/pexels-photo-10697106.jpeg" alt="Procur Warehouse" className="w-full h-[440px] object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/10 to-transparent" />
            {/* Floating stat card */}
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 p-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/20 grid place-items-center">
                  <PackageCheck className="h-5 w-5 text-emerald-300" />
                </div>
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">Live orders picked</div>
                  <div className="text-lg font-bold">1,284 today</div>
                </div>
              </div>
              <div className="h-3 w-3 rounded-full bg-emerald-400 shadow-[0_0_16px_rgba(52,211,153,.9)] animate-pulse" />
            </div>
          </div>

          {/* Corner badge */}
          <div className="absolute -top-4 -left-4 rounded-2xl bg-white text-slate-900 shadow-xl px-4 py-3 flex items-center gap-2">
            <Truck className="h-5 w-5 text-blue-600" />
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Express</div>
              <div className="text-sm font-bold leading-tight">30-min delivery</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* -------------------- Benefits -------------------- */

function Benefits() {
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="container">
        <motion.div {...fadeUp} className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 text-xs font-semibold">
            <Boxes className="h-3.5 w-3.5" /> Why manufacturers choose us
          </div>
          <h2 className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
            Ship faster.<br />Store smarter.
          </h2>
          <p className="mt-4 text-lg text-slate-600 max-w-2xl">
            Every unit that comes into a Procur warehouse is unlocked for the fastest B2B delivery network in India.
          </p>
        </motion.div>

        <div className="mt-12 grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {BENEFITS.map((b, i) => (
            <motion.div key={b.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }}
              className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-blue-200 hover:shadow-lg transition-all">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-white grid place-items-center shadow-md group-hover:scale-105 transition-transform">
                <b.Icon className="h-5 w-5" />
              </div>
              <div className="mt-4 font-bold text-slate-900">{b.title}</div>
              <div className="mt-1 text-sm text-slate-600 leading-relaxed">{b.body}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- How It Works -------------------- */

function HowItWorks() {
  return (
    <section id="how-it-works" className="py-16 md:py-24 bg-slate-50">
      <div className="container">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <motion.div {...fadeUp}>
            <div className="inline-flex items-center gap-2 rounded-full bg-purple-50 border border-purple-100 text-purple-700 px-3 py-1 text-xs font-semibold">
              <Rocket className="h-3.5 w-3.5" /> Onboarding in 72 hours
            </div>
            <h2 className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">How it works</h2>
            <p className="mt-4 text-slate-600 text-lg">From your factory to your retailer’s doorstep — four seamless steps, one operating team.</p>

            <ol className="mt-8 space-y-5">
              {HOW_STEPS.map((s, idx) => (
                <motion.li key={s.title} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: idx * 0.1 }}
                  className="flex gap-4">
                  <div className="shrink-0 h-10 w-10 rounded-full bg-white border-2 border-blue-500 grid place-items-center font-black text-blue-700">{idx + 1}</div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-2"><s.Icon className="h-4 w-4 text-blue-600" /> {s.title}</div>
                    <div className="mt-1 text-sm text-slate-600 leading-relaxed">{s.body}</div>
                  </div>
                </motion.li>
              ))}
            </ol>
          </motion.div>

          <motion.div initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.6 }} className="relative">
            <div className="relative rounded-3xl overflow-hidden shadow-xl ring-1 ring-slate-900/5">
              <img src="https://images.pexels.com/photos/4483941/pexels-photo-4483941.jpeg" alt="Warehouse operations" className="w-full h-[520px] object-cover" />
              <div className="absolute inset-0 bg-gradient-to-tr from-blue-900/40 via-transparent to-purple-900/30" />
            </div>
            <div className="absolute -bottom-5 -right-5 bg-white rounded-2xl shadow-2xl p-4 flex items-center gap-3">
              <div className="h-11 w-11 rounded-xl bg-emerald-50 grid place-items-center">
                <ScanBarcode className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Realtime</div>
                <div className="font-bold text-slate-900">Barcode-scan inventory</div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}

/* -------------------- Features Grid -------------------- */

function FeaturesGrid() {
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="container">
        <motion.div {...fadeUp} className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 px-3 py-1 text-xs font-semibold">
            <Layers className="h-3.5 w-3.5" /> Enterprise-grade operations
          </div>
          <h2 className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">Everything you’d expect — and more</h2>
          <p className="mt-4 text-lg text-slate-600">Built for footwear-first supply chains. Purpose-built rack layouts. SKU-aware picking. Live audit trail.</p>
        </motion.div>

        <div className="mt-14 grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f, i) => (
            <motion.div key={f.title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.05 }}
              className="rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 p-6 hover:shadow-lg transition-all">
              <f.Icon className="h-6 w-6 text-blue-600" />
              <div className="mt-4 font-bold text-slate-900">{f.title}</div>
              <div className="mt-1.5 text-sm text-slate-600 leading-relaxed">{f.body}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- Cities Served -------------------- */

function CitiesServed() {
  return (
    <section className="py-16 md:py-24 bg-slate-950 text-white overflow-hidden relative">
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle at 30% 40%, rgba(59,130,246,.5), transparent 45%), radial-gradient(circle at 70% 60%, rgba(168,85,247,.4), transparent 45%)' }} />
      <div className="container relative">
        <motion.div {...fadeUp} className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <MapPin className="h-3.5 w-3.5" /> Serving 12+ cities · more launching monthly
          </div>
          <h2 className="mt-4 text-3xl md:text-5xl font-black tracking-tight">Warehouses where your buyers are</h2>
          <p className="mt-4 text-lg text-slate-300">Every Procur warehouse is co-located with Procur Express hyperlocal fleet — the fastest 100 sq km around it are yours.</p>
        </motion.div>

        <div className="mt-12 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {CITIES.map((c, i) => (
            <motion.div key={c.name} initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.03 }}
              className="rounded-2xl bg-white/5 backdrop-blur border border-white/10 px-4 py-4 hover:bg-white/10 transition-colors">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{c.name}</span>
                {c.status === 'live' ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Live
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 text-amber-300 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider">Soon</span>
                )}
              </div>
              <div className="mt-1 text-xs text-slate-400">{c.zone}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- Pricing -------------------- */

function Pricing() {
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="container">
        <motion.div {...fadeUp} className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 px-3 py-1 text-xs font-semibold">
            <IndianRupee className="h-3.5 w-3.5" /> Zero lock-in · Pay as you scale
          </div>
          <h2 className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">Simple, unit-based pricing</h2>
          <p className="mt-4 text-lg text-slate-600">No fixed rent. No security deposit. Only pay for the SKUs actually stored + the orders actually shipped.</p>
        </motion.div>

        <div className="mt-14 grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {PRICING.map((p, i) => (
            <motion.div key={p.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }}
              className={
                p.featured
                  ? 'relative rounded-3xl bg-gradient-to-br from-slate-950 to-blue-950 text-white p-8 shadow-2xl ring-1 ring-white/10 scale-105'
                  : 'relative rounded-3xl bg-white border border-slate-200 p-8 hover:shadow-lg transition-all'
              }>
              {p.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-emerald-500 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 shadow-lg">Most popular</div>
              )}
              <div className={p.featured ? 'text-[11px] font-bold uppercase tracking-wider text-blue-300' : 'text-[11px] font-bold uppercase tracking-wider text-blue-700'}>{p.tag}</div>
              <div className="mt-2 text-2xl font-black">{p.title}</div>
              <div className="mt-3">
                <span className="text-4xl font-black">{p.price}</span>
                <span className={p.featured ? 'text-slate-300 text-sm ml-1' : 'text-slate-500 text-sm ml-1'}>{p.unit}</span>
              </div>
              <ul className="mt-6 space-y-2">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className={p.featured ? 'h-4 w-4 text-emerald-400 mt-0.5 shrink-0' : 'h-4 w-4 text-emerald-600 mt-0.5 shrink-0'} />
                    <span className={p.featured ? 'text-slate-200' : 'text-slate-700'}>{f}</span>
                  </li>
                ))}
              </ul>
              <a href="#warehouse-form" className={
                p.featured
                  ? 'mt-7 inline-flex items-center justify-center gap-2 w-full h-11 rounded-full bg-white text-slate-900 font-semibold text-sm hover:-translate-y-0.5 transition-all'
                  : 'mt-7 inline-flex items-center justify-center gap-2 w-full h-11 rounded-full bg-slate-900 text-white font-semibold text-sm hover:bg-slate-800 transition-all'
              }>
                Get started <ArrowRight className="h-4 w-4" />
              </a>
            </motion.div>
          ))}
        </div>

        <div className="mt-8 text-center text-xs text-slate-500">All prices exclusive of GST. Volume rebates available above 5,000 SKUs.</div>
      </div>
    </section>
  )
}

/* -------------------- Testimonials -------------------- */

function Testimonials() {
  return (
    <section className="py-16 md:py-24 bg-slate-50">
      <div className="container">
        <motion.div {...fadeUp} className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-100 text-amber-700 px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" /> Trusted by 240+ footwear brands
          </div>
          <h2 className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">Manufacturers love the difference</h2>
        </motion.div>

        <div className="mt-12 grid md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t, i) => (
            <motion.figure key={t.name} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }}
              className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm">
              <div className="flex items-center gap-1 text-amber-500">
                {'★★★★★'.split('').map((s, k) => <span key={k}>{s}</span>)}
              </div>
              <blockquote className="mt-3 text-slate-800 leading-relaxed">“{t.quote}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 pt-4 border-t border-slate-100">
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white grid place-items-center font-bold">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <div className="font-bold text-slate-900">{t.name}</div>
                  <div className="text-xs text-slate-500">{t.role}</div>
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- FAQ -------------------- */

function FAQSection() {
  const [open, setOpen] = useState(0)
  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="container max-w-3xl">
        <motion.div {...fadeUp} className="text-center">
          <h2 className="text-3xl md:text-5xl font-black text-slate-900 tracking-tight">Frequently asked</h2>
          <p className="mt-3 text-slate-600">Still curious? Drop your question in the form below and our team will call you back.</p>
        </motion.div>
        <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200">
          {FAQ.map((q, i) => {
            const isOpen = open === i
            return (
              <div key={q.q}>
                <button onClick={() => setOpen(isOpen ? -1 : i)} className="w-full text-left py-5 flex items-start justify-between gap-4 group">
                  <span className="font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">{q.q}</span>
                  <ChevronDown className={`h-5 w-5 text-slate-400 shrink-0 mt-0.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="pb-5 text-slate-600 leading-relaxed">
                    {q.a}
                  </motion.div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* -------------------- Form section -------------------- */

function FormSection() {
  return (
    <section id="warehouse-form" className="relative py-16 md:py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800" />
      <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }} />
      <div className="container relative grid lg:grid-cols-2 gap-12 items-center">
        <motion.div {...fadeUp} className="text-white">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Warehouse className="h-3.5 w-3.5" /> Book a slot
          </div>
          <h2 className="mt-4 text-3xl md:text-5xl font-black leading-tight tracking-tight">
            Let’s warehouse<br/>your winners.
          </h2>
          <p className="mt-4 text-lg text-blue-100 leading-relaxed max-w-md">
            Tell us a bit about your brand and inventory. Our warehousing team will send you a customised proposal within <strong>1 business day</strong>.
          </p>
          <ul className="mt-6 space-y-2 text-blue-100 text-sm">
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> No security deposit</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> Migrate existing SKUs at no cost</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-300" /> Free integration with Procur Marketplace</li>
          </ul>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
          <div className="rounded-3xl bg-white shadow-2xl p-6 md:p-8">
            <WarehouseForm />
          </div>
        </motion.div>
      </div>
    </section>
  )
}
