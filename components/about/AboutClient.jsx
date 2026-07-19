'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { motion, useScroll, useTransform, useInView, useReducedMotion } from 'framer-motion'
import {
  Compass, Target, HeartHandshake, ArrowRight, Store, Factory,
  MapPin, ShieldCheck, Sparkles, ChevronRight, Play, Quote,
  Linkedin, Building2, User,
} from 'lucide-react'
import {
  PILLARS, RETAILER_BENEFITS, MANUFACTURER_BENEFITS, VALUES,
  TEAM, BACKERS, CITIES, IMPACT,
} from './content'

/* -------------------- Reveal helper -------------------- */
const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
}
const stagger = {
  hidden: {},
  show:   { transition: { staggerChildren: 0.08 } },
}

/* -------------------- Animated counter -------------------- */
function Counter({ to, prefix = '', suffix = '', durationMs = 1400 }) {
  const [n, setN] = useState(0)
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  const reduced = useReducedMotion()
  useEffect(() => {
    if (!inView) return
    if (reduced) { setN(to); return }
    const start = performance.now()
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / durationMs)
      // easeOutQuart
      const eased = 1 - Math.pow(1 - t, 4)
      setN(Math.round(to * eased))
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, to, durationMs, reduced])
  return <span ref={ref}>{prefix}{n}{suffix}</span>
}

/* ============================================================ */
/*  MAIN                                                        */
/* ============================================================ */

export default function AboutClient() {
  return (
    <main id="about" className="[&_p]:text-justify [&_p]:hyphens-auto">
      <Hero />
      <Manifesto />
      <Pillars />
      <LeadershipTeam />
      <FundedBy />
      <SplitAudience />
      <Values />
      <Impact />
      <PresenceMap />
      <FinalCTA />
    </main>
  )
}

/* -------------------- Hero -------------------- */

function Hero() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y1 = useTransform(scrollYProgress, [0, 1], ['0%', '30%'])
  const y2 = useTransform(scrollYProgress, [0, 1], ['0%', '-20%'])

  return (
    <section
      ref={ref}
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-slate-950 text-white pt-28 md:pt-36 pb-24 md:pb-32"
    >
      {/* Animated gradient blobs */}
      <motion.div style={{ y: y1 }} className="pointer-events-none absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full opacity-50"
        aria-hidden="true"
        animate={{ scale: [1, 1.15, 1], rotate: [0, 40, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="h-full w-full rounded-full bg-blue-600 blur-[110px]" />
      </motion.div>
      <motion.div style={{ y: y2 }} className="pointer-events-none absolute top-32 -right-32 h-[440px] w-[440px] rounded-full opacity-50"
        aria-hidden="true"
        animate={{ scale: [1, 1.2, 1], rotate: [0, -30, 0] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="h-full w-full rounded-full bg-purple-600 blur-[120px]" />
      </motion.div>
      <div className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '30px 30px' }} />

      <div className="container relative">
        {/* Breadcrumb */}
        <motion.nav
          initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
          aria-label="Breadcrumb" className="text-xs text-slate-400 mb-8"
        >
          <ol className="flex items-center gap-1.5">
            <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
            <li aria-hidden="true" className="text-slate-600">/</li>
            <li className="text-white font-semibold" aria-current="page">About</li>
          </ol>
        </motion.nav>

        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Left: headline */}
          <motion.div variants={stagger} initial="hidden" animate="show" className="lg:col-span-8">
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 backdrop-blur px-3 py-1.5 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> About Procur
            </motion.div>

            <motion.h1
              variants={fadeUp}
              id="hero-heading"
              className="mt-5 text-4xl md:text-6xl lg:text-7xl font-black leading-[1.02] tracking-tight"
            >
              We're building the{' '}
              <span className="relative inline-block">
                <span className="bg-gradient-to-r from-blue-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">
                  digital backbone
                </span>
                <motion.span
                  className="absolute -bottom-2 left-0 right-0 h-1 rounded-full bg-gradient-to-r from-blue-400 to-purple-400"
                  initial={{ scaleX: 0, originX: 0 }} animate={{ scaleX: 1 }}
                  transition={{ delay: 0.7, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
              <br />of Indian footwear.
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="mt-6 text-lg md:text-xl text-slate-300 leading-relaxed max-w-2xl"
            >
              Procur connects verified footwear manufacturers directly with retailers, wholesalers,
              and distributors across India &mdash; with transparent pricing, guaranteed logistics, and zero middlemen.
            </motion.p>

            <motion.div variants={fadeUp} className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/get-started"
                className="group inline-flex items-center gap-2 h-12 px-7 rounded-full bg-white text-slate-900 text-sm font-bold shadow-2xl shadow-blue-600/40 hover:-translate-y-0.5 transition-all"
              >
                Get Started
                <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <a
                href="#story"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-white/20 bg-white/5 backdrop-blur text-sm font-semibold hover:bg-white/10 transition-all"
              >
                <Play className="h-4 w-4" /> Our story
              </a>
            </motion.div>
          </motion.div>

          {/* Right: floating principle badges (no invented numbers) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.3 }}
            className="lg:col-span-4 relative h-[360px] hidden lg:block"
          >
            <FloatingStat delay={0.15} className="absolute top-0 left-4">
              <div className="text-[11px] font-bold uppercase tracking-widest text-blue-300">Verified</div>
              <div className="mt-1 text-xl font-black leading-tight">KYC + GST checked before every listing</div>
            </FloatingStat>
            <FloatingStat delay={0.35} className="absolute top-24 right-0" tint="from-purple-500/20 to-purple-600/5" border="border-purple-400/25">
              <div className="text-[11px] font-bold uppercase tracking-widest text-purple-300">Direct</div>
              <div className="mt-1 text-xl font-black leading-tight">Factory to retailer &mdash; no middlemen</div>
            </FloatingStat>
            <FloatingStat delay={0.55} className="absolute bottom-16 left-0" tint="from-emerald-500/20 to-emerald-600/5" border="border-emerald-400/25">
              <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">Safe</div>
              <div className="mt-1 text-xl font-black leading-tight">Escrow-backed payments</div>
            </FloatingStat>
            <FloatingStat delay={0.75} className="absolute bottom-0 right-6" tint="from-amber-500/20 to-amber-600/5" border="border-amber-400/25">
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">Fast</div>
              <div className="mt-1 text-xl font-black leading-tight">Dispatch you can plan around</div>
            </FloatingStat>
          </motion.div>
        </div>

        {/* Mobile: principle chips (no invented stats) */}
        <motion.ul
          initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}
          className="mt-14 grid grid-cols-2 md:grid-cols-4 lg:hidden gap-3"
        >
          {[
            { label: 'Verified', body: 'KYC + GST checked' },
            { label: 'Direct',   body: 'Factory to retailer' },
            { label: 'Safe',     body: 'Escrow-backed payments' },
            { label: 'Fast',     body: 'Planned dispatch SLAs' },
          ].map((s) => (
            <motion.li key={s.label} variants={fadeUp} className="rounded-2xl bg-white/5 backdrop-blur border border-white/10 p-4">
              <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">{s.label}</div>
              <div className="mt-1 text-sm font-semibold text-slate-100 leading-snug">{s.body}</div>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  )
}

function FloatingStat({ children, className, delay = 0, tint = 'from-blue-500/20 to-blue-600/5', border = 'border-blue-400/25' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.6 }}
      className={`w-40 rounded-2xl bg-gradient-to-br ${tint} backdrop-blur-xl border ${border} p-4 shadow-2xl ${className}`}
    >
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4 + delay * 2, repeat: Infinity, ease: 'easeInOut' }}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

/* -------------------- Manifesto (giant pull quote) -------------------- */

function Manifesto() {
  return (
    <section className="relative bg-gradient-to-b from-slate-50 to-white py-20 md:py-32 overflow-hidden">
      {/* Decorative accent */}
      <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-gradient-to-b from-transparent via-slate-200 to-transparent hidden md:block" />
      <div className="container max-w-4xl relative">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-100px' }} variants={stagger} className="text-center">
          <motion.div variants={fadeUp}>
            <Quote className="h-10 w-10 md:h-14 md:w-14 text-blue-500 mx-auto opacity-40" />
          </motion.div>
          <motion.p variants={fadeUp} className="mt-6 text-2xl md:text-4xl lg:text-5xl font-bold text-slate-900 leading-[1.15] tracking-tight">
            India&rsquo;s footwear industry runs on the labour of{' '}
            <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">craftspeople, families and clusters</span>
            {' '}spread across the country.{' '}
            <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">Yet most of that value</span> never reaches the makers.
          </motion.p>
          <motion.p variants={fadeUp} className="mt-8 text-lg md:text-xl text-slate-600 leading-relaxed max-w-3xl mx-auto">
            We built Procur to fix that. To reroute value back to the makers. To let a shopkeeper in
            Guwahati source at the same price as a chain in Delhi. To turn wholesale footwear commerce into
            something as simple and honest as buying anything else on the internet.
          </motion.p>
          <motion.div variants={fadeUp} className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
            <span className="h-px w-8 bg-slate-300" />
            The Procur team, Bengaluru
            <span className="h-px w-8 bg-slate-300" />
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

/* -------------------- Pillars (Vision / Mission / Purpose) -------------------- */

function Pillars() {
  return (
    <section className="relative bg-slate-950 text-white py-20 md:py-32 overflow-hidden">
      <div className="absolute inset-0 opacity-20"
        style={{ backgroundImage: 'radial-gradient(circle at 20% 30%, rgba(59,130,246,.6), transparent 50%), radial-gradient(circle at 80% 80%, rgba(168,85,247,.5), transparent 50%)' }} />

      <div className="container relative">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger} className="max-w-3xl">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-300">
            What we stand for
          </motion.div>
          <motion.h2 variants={fadeUp} className="mt-4 text-3xl md:text-5xl lg:text-6xl font-black tracking-tight">
            Three sentences.<br />
            <span className="text-slate-400">Every decision, guided.</span>
          </motion.h2>
        </motion.div>

        <div className="mt-14 grid md:grid-cols-3 gap-6">
          {PILLARS.map((p, i) => (
            <PillarCard key={p.key} icon={p.icon} accent={p.accent} glow={p.glow} tone={p.tone} label={p.label} tagline={p.tagline} body={p.body} delay={i * 0.1} />
          ))}
        </div>
      </div>
    </section>
  )
}

function PillarCard({ icon: Icon, accent, glow, tone, label, tagline, body, delay }) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const reduced = useReducedMotion()

  function onMove(e) {
    if (reduced) return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top)  / rect.height - 0.5
    setTilt({ rx: -py * 8, ry: px * 8 })
  }
  function onLeave() { setTilt({ rx: 0, ry: 0 }) }

  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}
      transition={{ delay, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={onMove} onMouseLeave={onLeave}
      style={{ transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`, transition: 'transform .18s ease-out' }}
      className={`group relative rounded-3xl border border-white/10 bg-white/[.04] backdrop-blur p-7 md:p-8 hover:border-white/20 transition-colors ${glow}`}
    >
      {/* Accent gradient orb */}
      <div className={`absolute -top-6 -right-6 h-28 w-28 rounded-full bg-gradient-to-br ${accent} opacity-30 blur-2xl group-hover:opacity-60 transition-opacity`} />

      <div className={`relative h-14 w-14 rounded-2xl grid place-items-center bg-gradient-to-br ${accent} text-white shadow-xl`}>
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className={`relative mt-5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${tone}`}>
        {label}
      </div>
      <h3 className="relative mt-3 text-xl md:text-2xl font-bold leading-tight">{tagline}</h3>
      <p className="relative mt-3 text-sm text-slate-300 leading-relaxed">{body}</p>
    </motion.article>
  )
}

/* -------------------- Story timeline -------------------- */

/* -------------------- Leadership Team + Funded By -------------------- */

function LeadershipTeam() {
  return (
    <section id="team" className="relative bg-white py-20 md:py-32 overflow-hidden">
      <div className="container">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger} className="max-w-3xl mx-auto text-center">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-600">
            Our Team
          </motion.div>
          <motion.h2 variants={fadeUp} className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
            Meet the Team Building Procur
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-slate-600 text-base md:text-lg leading-relaxed !text-center">
            A multidisciplinary team bringing experience across commerce, strategy, technology, product, data, marketing, revenue and supply-chain operations.
          </motion.p>
          <motion.p variants={fadeUp} className="mt-3 text-slate-500 text-sm md:text-base leading-relaxed !text-center">
            We&rsquo;ve come together from consumer marketplaces, management consulting, mobile technology, media,
            financial services and cross-border commerce &mdash; united by a single conviction: India&rsquo;s next
            generation of businesses deserve a B2B platform that is fair, transparent and technology-first.
          </motion.p>
        </motion.div>

        <motion.ul
          initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={stagger}
          className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {TEAM.map((m) => (
            <motion.li key={m.key} variants={fadeUp}>
              <TeamCard member={m} />
            </motion.li>
          ))}
        </motion.ul>

        <motion.p
          initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5 }}
          className="mt-10 text-xs text-slate-500 max-w-3xl"
        >
          Company references indicate each team member&rsquo;s prior professional experience and are shown for background
          only. They do not imply endorsement, affiliation or ongoing engagement with those organisations.
        </motion.p>
      </div>
    </section>
  )
}

function TeamCard({ member }) {
  const { name, role, prev, initials, tone, photo, linkedin, focus, bio } = member
  return (
    <article className="group relative h-full flex flex-col rounded-2xl border border-slate-200 bg-white p-5 md:p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-blue-200 motion-reduce:transform-none motion-reduce:transition-none">
      <div className="flex items-start gap-4">
        {/* Avatar */}
        {photo ? (
          <img
            src={photo}
            alt={`${name}, ${role} at Procur`}
            className="h-16 w-16 rounded-2xl object-cover ring-4 ring-white shadow-md shrink-0"
            loading="lazy"
          />
        ) : (
          <div
            aria-hidden="true"
            className={`h-16 w-16 rounded-2xl bg-gradient-to-br ${tone} text-white grid place-items-center font-black text-xl tracking-tight ring-4 ring-white shadow-md shrink-0`}
          >
            {initials}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold text-slate-900 leading-tight truncate">{name}</h3>
          <p className="mt-0.5 text-sm text-slate-600 leading-snug">{role}</p>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-50 border border-slate-200 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-slate-700">
            {prev}
          </div>
        </div>
      </div>

      {focus && (
        <div className="mt-4 flex items-start gap-2">
          <span aria-hidden="true" className="mt-1 h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-blue-700">Focus at Procur</div>
            <div className="mt-0.5 text-sm font-semibold text-slate-800 leading-snug">{focus}</div>
          </div>
        </div>
      )}

      {bio && (
        <p className="mt-3 text-sm text-slate-600 leading-relaxed flex-1">{bio}</p>
      )}

      {linkedin && (
        <div className="mt-4 pt-4 border-t border-slate-100">
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${name} on LinkedIn`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded"
          >
            <Linkedin className="h-3.5 w-3.5" /> LinkedIn
          </a>
        </div>
      )}
    </article>
  )
}

function FundedBy() {
  return (
    <section id="backers" className="relative bg-slate-50 py-20 md:py-28 overflow-hidden">
      <div className="container">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger} className="max-w-3xl">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-700">
            Our Backers
          </motion.div>
          <motion.h2 variants={fadeUp} className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
            Funded By
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-slate-600 text-base md:text-lg leading-relaxed">
            Supported by partners who share our vision for building a connected and technology-enabled commerce ecosystem.
          </motion.p>
          <motion.p variants={fadeUp} className="mt-3 text-slate-500 text-sm md:text-base leading-relaxed">
            Our backers give us more than capital &mdash; they give us patience and perspective. They believe that
            building fair, transparent B2B commerce infrastructure for India takes time, and they support the team
            with independent, aligned guidance as we scale across manufacturers, retailers, warehousing and delivery.
          </motion.p>
        </motion.div>

        <motion.ul
          initial="hidden" whileInView="show" viewport={{ once: true, margin: '-60px' }} variants={stagger}
          className="mt-12 grid gap-5 md:grid-cols-2"
        >
          {BACKERS.map((b) => (
            <motion.li key={b.key} variants={fadeUp}>
              <BackerCard backer={b} />
            </motion.li>
          ))}
        </motion.ul>

        <motion.p
          initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.5 }}
          className="mt-8 text-xs text-slate-500 max-w-3xl"
        >
          Backer disclosures are shared for transparency about who supports Procur. Specific investment amounts,
          rounds, valuations and commercial terms are not published on this page and remain confidential between
          Procur and each backer.
        </motion.p>
      </div>
    </section>
  )
}

function BackerCard({ backer }) {
  const { name, type, kind, initials, tone, tagline, body } = backer
  const Icon = kind === 'company' ? Building2 : User
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 md:p-7 flex flex-col transition-shadow hover:shadow-md h-full">
      <div className="flex items-start gap-5">
        <div
          aria-hidden="true"
          className={`h-16 w-16 md:h-20 md:w-20 rounded-2xl bg-gradient-to-br ${tone} text-white grid place-items-center shrink-0 shadow-md relative`}
        >
          <Icon className="h-7 w-7 md:h-8 md:w-8 opacity-80 absolute" />
          <span className="relative font-black text-lg md:text-xl tracking-tight drop-shadow">{initials}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{type}</div>
          <h3 className="mt-1 text-lg md:text-xl font-bold text-slate-900 leading-tight">{name}</h3>
          {tagline && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-emerald-700">
              {tagline}
            </div>
          )}
        </div>
      </div>
      {body && (
        <p className="mt-5 text-sm text-slate-600 leading-relaxed">{body}</p>
      )}
    </article>
  )
}

/* -------------------- Split-audience (Retailers vs Manufacturers) -------------------- */

function SplitAudience() {
  return (
    <section className="relative bg-gradient-to-b from-white to-slate-50 py-20 md:py-32">
      <div className="container">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger} className="text-center max-w-3xl mx-auto mb-14">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-600">
            Built for both sides
          </motion.div>
          <motion.h2 variants={fadeUp} className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
            One marketplace.<br />Two winning stories.
          </motion.h2>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-6">
          <AudienceCard
            icon={Store}
            colorAccent="from-blue-600 to-indigo-600"
            tag="For retailers"
            title="Source better. Sell more. Save margins."
            items={RETAILER_BENEFITS}
            ctaHref="/get-started"
            ctaLabel="Start sourcing"
          />
          <AudienceCard
            icon={Factory}
            colorAccent="from-amber-500 to-orange-600"
            tag="For manufacturers"
            title="Scale nationally, from your factory floor."
            items={MANUFACTURER_BENEFITS}
            ctaHref="/get-started"
            ctaLabel="List your factory"
            featured
          />
        </div>
      </div>
    </section>
  )
}

function AudienceCard({ icon: Icon, colorAccent, tag, title, items, ctaHref, ctaLabel, featured }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.55 }}
      className="relative rounded-3xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-2xl transition-all group"
    >
      {/* Hero band */}
      <div className={`relative px-7 md:px-8 pt-7 pb-6 bg-gradient-to-br ${colorAccent} text-white overflow-hidden`}>
        <div className="absolute -top-8 -right-8 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="relative inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur border border-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest">
          <Icon className="h-3.5 w-3.5" /> {tag}
        </div>
        <h3 className="relative mt-4 text-2xl md:text-3xl font-black leading-tight">{title}</h3>
      </div>

      {/* Body */}
      <div className="p-7 md:p-8">
        <ul className="space-y-4">
          {items.map(({ icon: LineIcon, title: lineTitle, body }) => (
            <li key={lineTitle} className="flex gap-3">
              <div className="shrink-0 h-9 w-9 rounded-lg bg-slate-100 grid place-items-center">
                <LineIcon className="h-4.5 w-4.5 text-slate-700" />
              </div>
              <div>
                <div className="font-bold text-slate-900">{lineTitle}</div>
                <p className="mt-0.5 text-sm text-slate-600 leading-relaxed">{body}</p>
              </div>
            </li>
          ))}
        </ul>
        <Link
          href={ctaHref}
          className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white h-11 px-6 text-sm font-bold transition-all group-hover:-translate-y-0.5"
        >
          {ctaLabel} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </motion.article>
  )
}

/* -------------------- Values -------------------- */

function Values() {
  return (
    <section className="relative bg-slate-950 text-white py-20 md:py-32 overflow-hidden">
      <div className="pointer-events-none absolute inset-0 opacity-30"
        style={{ backgroundImage: 'radial-gradient(circle at 50% 0%, rgba(37,99,235,.45), transparent 55%)' }} />

      <div className="container relative">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger} className="max-w-3xl">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-300">
            Our values
          </motion.div>
          <motion.h2 variants={fadeUp} className="mt-4 text-3xl md:text-5xl font-black tracking-tight">
            Principles we won&rsquo;t compromise on.
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-slate-400 max-w-2xl">
            These four values decide every feature we ship and every partnership we accept. When there&rsquo;s a conflict, they win.
          </motion.p>
        </motion.div>

        <ul className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VALUES.map(({ icon: Icon, title, body }, i) => (
            <motion.li
              key={title}
              initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="group relative rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur p-6 hover:border-blue-400/50 hover:bg-slate-900 transition-colors overflow-hidden"
            >
              {/* Sheen */}
              <div className="absolute -top-16 -right-16 h-32 w-32 rounded-full bg-blue-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative h-11 w-11 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-white grid place-items-center shadow-lg">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="relative mt-5 text-lg font-bold">{title}</h3>
              <p className="relative mt-1.5 text-sm text-slate-400 leading-relaxed">{body}</p>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* -------------------- Impact principles (no invented numbers) -------------------- */

function Impact() {
  return (
    <section className="relative bg-white py-20 md:py-32">
      <div className="container">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger} className="text-center max-w-2xl mx-auto mb-14">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-100 px-3 py-1 text-xs font-bold uppercase tracking-widest text-emerald-700">
            The Procur impact
          </motion.div>
          <motion.h2 variants={fadeUp} className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
            The change we&rsquo;re building for.
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-slate-600 text-base md:text-lg leading-relaxed">
            Not a set of numbers to celebrate today, but a set of outcomes we work toward every day.
          </motion.p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {IMPACT.map((s, i) => {
            const Icon = s.icon
            return (
              <motion.div
                key={s.key}
                initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                className="relative rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-6 hover:shadow-xl transition-all"
              >
                <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 text-white grid place-items-center shadow-lg">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 text-lg md:text-xl font-bold text-slate-900 tracking-tight">{s.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{s.body}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* -------------------- Presence / Cities -------------------- */

function PresenceMap() {
  return (
    <section className="relative bg-slate-50 py-20 md:py-32 overflow-hidden">
      <div className="container grid lg:grid-cols-12 gap-12 items-center">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true, margin: '-80px' }} variants={stagger} className="lg:col-span-6">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-bold uppercase tracking-widest text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-blue-600" /> Where we operate
          </motion.div>
          <motion.h2 variants={fadeUp} className="mt-4 text-3xl md:text-5xl font-black text-slate-900 tracking-tight">
            A pan-India network,<br /> powered from Bengaluru.
          </motion.h2>
          <motion.p variants={fadeUp} className="mt-4 text-slate-600 text-lg leading-relaxed">
            Our fulfilment partners cover key manufacturing hubs like Agra, Kanpur and Ambur, along with consumption metros like Delhi NCR, Mumbai and Bengaluru \u2014 with new cities being added as we grow.
          </motion.p>
        </motion.div>

        <motion.div initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, margin: '-80px' }} transition={{ duration: 0.7 }} className="lg:col-span-6">
          <div className="rounded-3xl bg-gradient-to-br from-blue-50 via-white to-purple-50 border border-slate-200 p-6 md:p-8 shadow-sm">
            <div className="grid grid-cols-2 gap-3">
              {CITIES.map((c, i) => (
                <motion.div
                  key={c}
                  initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}
                  transition={{ delay: i * 0.03, duration: 0.35 }}
                  className="flex items-center gap-2 rounded-xl bg-white/80 backdrop-blur border border-slate-200 px-3 py-2.5 hover:border-blue-300 hover:bg-white transition-all group"
                >
                  <div className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)] group-hover:scale-125 transition-transform" />
                  <span className="text-sm font-semibold text-slate-800">{c}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

/* -------------------- Final CTA -------------------- */

function FinalCTA() {
  return (
    <section className="relative py-20 md:py-32 overflow-hidden">
      <div className="container">
        <motion.div
          initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-100px' }} transition={{ duration: 0.65 }}
          className="relative rounded-3xl md:rounded-[2.5rem] bg-slate-950 text-white p-10 md:p-16 lg:p-20 overflow-hidden"
        >
          {/* Animated background */}
          <motion.div
            className="pointer-events-none absolute -top-20 -left-20 h-80 w-80 rounded-full bg-blue-600 opacity-30 blur-3xl"
            animate={{ scale: [1, 1.3, 1], x: [0, 30, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="pointer-events-none absolute -bottom-20 -right-20 h-80 w-80 rounded-full bg-purple-600 opacity-30 blur-3xl"
            animate={{ scale: [1, 1.2, 1], x: [0, -20, 0] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />

          <div className="relative max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1.5 text-xs font-bold uppercase tracking-widest text-slate-300">
              <Sparkles className="h-3 w-3 text-amber-300" /> Join us
            </div>
            <h2 className="mt-5 text-3xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05]">
              Ready to build a{' '}
              <span className="bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent">fairer footwear supply chain</span>
              {' '}with us?
            </h2>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed">
              Whether you&rsquo;re a retailer sourcing your next season or a manufacturer scaling nationwide,
              Procur is the platform built for you.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link
                href="/get-started"
                className="group inline-flex items-center gap-2 h-12 px-7 rounded-full bg-white text-slate-900 text-sm font-bold shadow-2xl shadow-blue-600/40 hover:-translate-y-0.5 transition-all"
              >
                Get Started <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <Link
                href="/warehouse"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-white/20 bg-white/5 backdrop-blur text-sm font-semibold hover:bg-white/10 transition-all"
              >
                Warehouse with us <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
