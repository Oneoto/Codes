'use client'
/**
 * Client-side interactive shell for the Creator Connect landing page.
 * Rendered inside a server component wrapper that owns SEO metadata + JSON-LD.
 */
import { motion } from 'framer-motion'
import {
  Sparkles, ArrowRight, Star, Rocket, Instagram, Award, BadgeCheck, Handshake, Camera,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import RegistrationForm from './RegistrationForm'
import FAQAccordion from './FAQAccordion'
import {
  WHY_JOIN, BENEFITS, HOW_IT_WORKS, CREATOR_CATEGORIES, FAQS,
} from './config'

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } }
const fadeUp    = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } } }

export default function CreatorConnectLanding() {
  return (
    <>
      <Hero />
      <WhyJoin />
      <Benefits />
      <HowItWorks />
      <Categories />
      <FormSection />
      <FAQ />
      <FinalCTA />
    </>
  )
}

/* -------------------- Hero -------------------- */

function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden pt-28 md:pt-32 pb-16 md:pb-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-indigo-700 to-purple-800" />
        <div className="absolute inset-0 opacity-40 mix-blend-screen"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(59,130,246,.65), transparent 45%), radial-gradient(circle at 80% 80%, rgba(168,85,247,.55), transparent 50%), radial-gradient(circle at 60% 30%, rgba(236,72,153,.35), transparent 55%)' }} />
        {/* Floating blobs */}
        {[
          { top: '10%', left: '8%',  size: 120, delay: 0 },
          { top: '18%', right: '10%', size: 160, delay: 0.4 },
          { bottom: '18%', left: '20%', size: 90,  delay: 0.8 },
        ].map((b, i) => (
          <motion.div key={i}
            initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 0.15, scale: 1 }}
            transition={{ duration: 1.2, delay: b.delay }}
            className="absolute rounded-full bg-white/20 blur-2xl"
            style={{ ...b, height: b.size, width: b.size }}
          />
        ))}
      </div>

      <div className="container relative grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <motion.div variants={container} initial="hidden" animate="show" className="text-white">
          <motion.span variants={fadeUp} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur border border-white/20 px-3 py-1 text-xs font-semibold">
            <Rocket className="h-3.5 w-3.5" /> Procur Creator Network
          </motion.span>
          <motion.h1 variants={fadeUp} id="hero-heading" className="mt-4 text-4xl md:text-6xl font-black tracking-tight leading-[1.05]">
            Turn your creativity into <span className="bg-gradient-to-r from-amber-300 to-pink-300 bg-clip-text text-transparent">brand collaborations.</span>
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-5 text-lg text-blue-100/90 max-w-xl leading-relaxed">
            Join India&apos;s growing network of creators and collaborate with footwear brands, manufacturers, and emerging businesses looking for authentic content creators.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
            <a href="#registration-form" className="inline-flex items-center gap-1.5 h-12 px-6 rounded-full bg-white text-blue-800 text-sm font-bold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all">
              Become a Creator <ArrowRight className="h-4 w-4" />
            </a>
            <a href="#why" className="inline-flex items-center gap-1.5 h-12 px-6 rounded-full border border-white/30 backdrop-blur text-white text-sm font-semibold hover:bg-white/10 transition-colors">
              Explore Opportunities
            </a>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-10 flex flex-wrap items-center gap-4 text-xs text-blue-100/90">
            <span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-emerald-300" /> Verified creator badge</span>
            <span className="inline-flex items-center gap-1.5"><Handshake className="h-4 w-4 text-amber-300" /> Repeat collaborations</span>
            <span className="inline-flex items-center gap-1.5"><Star className="h-4 w-4 text-yellow-300" /> Early access</span>
          </motion.div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}
          className="relative order-first lg:order-last">
          <div className="relative aspect-[4/5] w-full max-w-md mx-auto">
            <div className="absolute inset-0 rounded-[36px] bg-gradient-to-br from-white/20 to-white/5 backdrop-blur border border-white/25 overflow-hidden">
              <div className="absolute inset-4 rounded-[28px] bg-slate-950/50 grid place-items-center overflow-hidden">
                <div className="absolute inset-0 opacity-80"
                  style={{ backgroundImage: 'radial-gradient(circle at 30% 30%, #f472b6 0%, transparent 40%), radial-gradient(circle at 70% 70%, #38bdf8 0%, transparent 45%)' }} />
                <div className="relative z-10 text-center px-6">
                  <div className="h-28 w-28 mx-auto rounded-full bg-white/10 backdrop-blur border border-white/30 grid place-items-center">
                    <Camera className="h-14 w-14 text-white" />
                  </div>
                  <div className="mt-4 text-white/90 text-sm font-semibold">Record. Post. Get paid.</div>
                </div>
              </div>
            </div>

            {/* Floating cards */}
            <FloatingCard style={{ top: '4%', left: '-10%' }} delay={0.4}
              icon={<Instagram className="h-4 w-4 text-fuchsia-500" />}
              title="Instagram Reel" subtitle="340K views" />
            <FloatingCard style={{ top: '38%', right: '-14%' }} delay={0.6}
              icon={<Rocket className="h-4 w-4 text-amber-500" />}
              title="New Campaign" subtitle="Puma India" />
            <FloatingCard style={{ bottom: '10%', left: '-6%' }} delay={0.8}
              icon={<BadgeCheck className="h-4 w-4 text-emerald-500" />}
              title="Creator Verified" subtitle="CR-A9F31C" />
            <FloatingCard style={{ bottom: '30%', right: '-8%' }} delay={1.0}
              icon={<Handshake className="h-4 w-4 text-blue-500" />}
              title="Brand Collab" subtitle="3rd this month" />
          </div>
        </motion.div>
      </div>
    </section>
  )
}

function FloatingCard({ style, delay, icon, title, subtitle }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay, ease: [0.16, 1, 0.3, 1] }}
      className="absolute rounded-2xl bg-white/95 backdrop-blur border border-white/60 px-3 py-2 shadow-lg flex items-center gap-2 text-slate-900"
      style={style}
    >
      <div className="h-8 w-8 rounded-lg bg-slate-100 grid place-items-center">{icon}</div>
      <div>
        <div className="text-xs font-bold leading-tight">{title}</div>
        <div className="text-[10px] text-slate-500 leading-tight">{subtitle}</div>
      </div>
    </motion.div>
  )
}

/* -------------------- Why Join -------------------- */

function WhyJoin() {
  return (
    <section id="why" aria-labelledby="why-heading" className="container py-16 md:py-24">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Why creators join</span>
        <h2 id="why-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Why creators join Procur.</h2>
        <p className="mt-4 text-slate-600 leading-relaxed">Not another influencer database — a real marketplace of brand partners who need your voice.</p>
      </div>
      <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {WHY_JOIN.map(({ key, icon: Icon, tone, title, body }, i) => (
          <motion.article key={key}
            initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.05 }}
            className="group rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-lg hover:-translate-y-0.5 transition-all">
            <div className={cn('h-11 w-11 rounded-xl grid place-items-center', tone)}>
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

/* -------------------- Benefits -------------------- */

function Benefits() {
  return (
    <section aria-labelledby="benefits-heading" className="bg-slate-50 border-y border-slate-100">
      <div className="container py-16 md:py-24">
        <div className="max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Benefits</span>
          <h2 id="benefits-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">More than just paid collaborations.</h2>
          <p className="mt-4 text-slate-600 leading-relaxed">Everything you need to build a professional creator business — not a side hustle.</p>
        </div>
        <ul className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {BENEFITS.map(({ icon: Icon, title, body }, i) => (
            <motion.li key={title}
              initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ duration: 0.35, delay: (i % 4) * 0.05 }}
              className="group rounded-2xl bg-white border border-slate-200 p-5 hover:border-blue-200 hover:shadow-md hover:-translate-y-0.5 transition-all">
              <div className="h-10 w-10 rounded-lg bg-blue-50 text-blue-700 grid place-items-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* -------------------- How it works timeline -------------------- */

function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className="container py-16 md:py-24">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">How it works</span>
        <h2 id="how-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">From application to first collab.</h2>
        <p className="mt-4 text-slate-600 leading-relaxed">A simple, transparent four-step process. Most creators go live within a week.</p>
      </div>
      <ol className="mt-12 relative grid md:grid-cols-4 gap-6">
        <div className="hidden md:block absolute top-6 left-[12.5%] right-[12.5%] h-0.5 bg-gradient-to-r from-blue-200 via-indigo-300 to-blue-200" aria-hidden="true" />
        {HOW_IT_WORKS.map(({ step, title, body, icon: Icon }, i) => (
          <motion.li key={step}
            initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08 }}
            className="relative rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <div className="relative mx-auto md:mx-0 h-12 w-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white grid place-items-center font-bold shadow-lg shadow-blue-500/25">
              {step}
              <motion.span className="absolute inset-0 rounded-full bg-blue-500/40"
                animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 2.4, delay: i * 0.5, repeat: Infinity }} />
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-slate-900">
              <Icon className="h-4 w-4 text-blue-600" />
              <span className="font-bold">{title}</span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{body}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  )
}

/* -------------------- Creator categories -------------------- */

function Categories() {
  return (
    <section aria-labelledby="categories-heading" className="bg-slate-50 border-y border-slate-100">
      <div className="container py-16 md:py-24">
        <div className="max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Categories</span>
          <h2 id="categories-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Creators of every kind welcome.</h2>
          <p className="mt-4 text-slate-600 leading-relaxed">Whether you shoot on a phone or a full RED rig — if you tell great stories, Procur has brands looking for you.</p>
        </div>
        <div className="mt-10 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4">
          {CREATOR_CATEGORIES.map(({ value, label, icon: Icon, tone, body }) => (
            <motion.div key={value}
              whileHover={{ y: -4 }}
              className="group rounded-2xl bg-white border border-slate-200 p-4 md:p-5 hover:shadow-lg transition-all">
              <div className={cn('h-11 w-11 rounded-xl grid place-items-center text-white bg-gradient-to-br', tone)}>
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-sm md:text-base font-bold text-slate-900">{label}</h3>
              <p className="mt-1 text-[11px] md:text-xs text-slate-500 leading-relaxed">{body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* -------------------- Registration Form -------------------- */

function FormSection() {
  return (
    <section aria-labelledby="apply-heading" className="container py-16 md:py-24">
      <div className="grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 lg:sticky lg:top-32 self-start">
          <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">Apply</span>
          <h2 id="apply-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Become a Procur creator.</h2>
          <p className="mt-4 text-slate-600 leading-relaxed">Fill in a quick profile. Our team reviews every application manually. Approved creators get first access to campaigns.</p>
          <ul className="mt-6 space-y-2 text-sm text-slate-700">
            {['5-minute application', 'Personal review by our team', 'Free forever — no fees'].map((x) => (
              <li key={x} className="inline-flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-emerald-600 shrink-0" /> {x}
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-8">
          <RegistrationForm />
        </div>
      </div>
    </section>
  )
}

/* -------------------- FAQ -------------------- */

function FAQ() {
  return (
    <section aria-labelledby="faq-heading" className="bg-slate-50 border-y border-slate-100">
      <div className="container py-16 md:py-24 max-w-3xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-[0.16em] text-blue-600">FAQ</span>
        <h2 id="faq-heading" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight text-slate-900">Questions creators ask us most.</h2>
        <div className="mt-8">
          <FAQAccordion items={FAQS} />
        </div>
      </div>
    </section>
  )
}

/* -------------------- Final CTA -------------------- */

function FinalCTA() {
  return (
    <section aria-labelledby="cta-heading" className="container py-16 md:py-24">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-700 via-indigo-700 to-purple-800 p-8 md:p-14 text-white">
        <div className="absolute inset-0 opacity-30 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(59,130,246,.65), transparent 50%), radial-gradient(circle at 80% 70%, rgba(236,72,153,.4), transparent 55%)' }} />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 backdrop-blur border border-white/20 px-3 py-1 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5" /> Join the network
          </span>
          <h2 id="cta-heading" className="mt-4 text-3xl md:text-4xl font-black tracking-tight">Ready to grow as a creator?</h2>
          <p className="mt-4 text-blue-100/90 leading-relaxed">Join Procur Creator Connect and build meaningful partnerships with footwear brands across India.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#registration-form" className="inline-flex items-center gap-1.5 h-12 px-6 rounded-full bg-white text-blue-800 text-sm font-bold shadow-lg hover:-translate-y-0.5 transition-all">
              Apply Now <ArrowRight className="h-4 w-4" />
            </a>
            <a href="mailto:creators@procur.in" className="inline-flex items-center gap-1.5 h-12 px-6 rounded-full border border-white/30 text-white text-sm font-semibold hover:bg-white/10 transition-colors">
              Contact Team
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
