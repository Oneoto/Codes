'use client'
/**
 * Careers page — interactive UI.
 * Sections: Hero, WhyJoin, OpenPositions (with Dialog details), GeneralApplication,
 *           HiringProcess, WorkplaceInfo, FinalCTA.
 * Uses shadcn Dialog which already handles focus trap, Escape to close, and
 * focus restoration to the triggering element after close.
 */
import { useCallback, useState } from 'react'
import {
  Rocket, ShieldCheck, LineChart, TrendingUp, MapPin, Briefcase,
  Wallet, Clock3, Building2, Mail, PhoneCall, ArrowRight,
  Cpu, Users, Compass, ExternalLink, Send, ChevronRight, Layers,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog'
import { JOBS, HIRING_EMAIL, COMPANY, GENERAL_MAILTO, RESUME_MAILTO } from './data'

const HERO_IMAGE = 'https://images.unsplash.com/photo-1580982324076-d95230549339?auto=format&fit=crop&w=1600&q=80'

/* -------------------- helpers -------------------- */
function scrollToOpenings(e) {
  e?.preventDefault?.()
  const el = document.getElementById('open-positions')
  if (!el) return
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(COMPANY.address)}`

/* -------------------- HERO -------------------- */
function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-white">
      {/* gradient blobs */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-blue-600/30 blur-[140px]" />
        <div className="absolute -bottom-40 -right-40 h-[540px] w-[540px] rounded-full bg-purple-600/30 blur-[140px]" />
      </div>
      {/* subtle grid */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '30px 30px' }} />

      <div className="relative container pt-28 md:pt-36 pb-16 md:pb-24 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 backdrop-blur px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-blue-200">
            <Rocket className="h-3 w-3" /> Careers at Procur
          </div>
          <h1 className="mt-4 text-4xl md:text-6xl font-black tracking-tight leading-[1.05]">
            Build the Future of <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-300 via-cyan-300 to-teal-200">B2B Commerce</span>
          </h1>
          <p className="mt-5 text-base md:text-lg text-slate-300 max-w-2xl leading-relaxed">
            Join us as we connect manufacturers, retailers and brands through technology, warehousing, fulfilment and sustainable Qyuick delivery.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={scrollToOpenings} className="h-12 px-6 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-400 hover:to-indigo-400 text-white font-bold shadow-lg shadow-blue-600/30">
              View Open Positions <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
            <a
              href={RESUME_MAILTO}
              className="inline-flex h-12 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 transition"
            >
              <Mail className="h-4 w-4" /> Email Your Resume
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5 text-blue-300" /> Bengaluru, Karnataka</span>
            <span className="inline-flex items-center gap-1.5"><Briefcase className="h-3.5 w-3.5 text-blue-300" /> Full-time, Work from Office</span>
            <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5 text-blue-300" /> {COMPANY.legalName}</span>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl aspect-[4/5] md:aspect-[5/6] bg-slate-800">
            <img
              src={HERO_IMAGE}
              alt="Diverse Procur team collaborating on B2B commerce, technology and operations"
              className="w-full h-full object-cover motion-reduce:transform-none"
              loading="eager"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2 rounded-2xl border border-white/15 bg-white/10 backdrop-blur px-4 py-3">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 grid place-items-center">
                <Users className="h-4 w-4 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-widest text-blue-200">Team Procur</div>
                <div className="text-sm font-semibold truncate">Ambitious. Ownership-driven. Building in India.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------- WHY JOIN -------------------- */
const BENEFITS = [
  { Icon: Layers,     title: 'Build From the Ground Up', body: 'Work on meaningful products and operations while Procur is in its high-growth building phase.' },
  { Icon: ShieldCheck,title: 'Real Ownership',            body: 'Take responsibility for important projects, make decisions and see the direct impact of your work.' },
  { Icon: Cpu,        title: 'Technology Meets Operations', body: 'Solve real-world challenges across B2B commerce, warehousing, fulfilment, data and sustainable delivery.' },
  { Icon: TrendingUp, title: 'Grow With the Company',     body: 'Expand your skills and responsibilities as Procur enters new markets and launches new services.' },
]

function WhyJoin() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
            <Compass className="h-3 w-3" /> Why Procur
          </div>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Why Build With Procur?</h2>
          <p className="mt-3 text-slate-600">A short list of what makes working at Procur different from a typical corporate role.</p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map(({ Icon, title, body }) => (
            <div key={title} className="group relative rounded-2xl border border-slate-200 bg-white p-6 transition-all hover:-translate-y-0.5 hover:shadow-lg hover:border-blue-200 motion-reduce:transform-none motion-reduce:transition-none">
              <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white grid place-items-center shadow-md group-hover:scale-105 transition-transform motion-reduce:transform-none">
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

/* -------------------- OPEN POSITIONS -------------------- */
function JobCard({ job, onView }) {
  return (
    <article className="relative rounded-3xl border border-slate-200 bg-white p-6 md:p-8 transition-all hover:shadow-xl hover:border-blue-300 motion-reduce:transition-none">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest">
            {job.department}
          </div>
          <h3 className="mt-2 text-xl md:text-2xl font-bold text-slate-900">{job.title}</h3>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">{job.description}</p>
        </div>
        <div className="shrink-0 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 px-4 py-2 text-right">
          <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">Compensation</div>
          <div className="mt-0.5 font-bold text-emerald-800">{job.compensation}</div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <MetaBadge Icon={Clock3}    label={job.experience} />
        <MetaBadge Icon={Building2} label={job.workMode} />
        <MetaBadge Icon={Briefcase} label={job.employmentType} />
        <MetaBadge Icon={MapPin}    label={job.location} />
        <MetaBadge Icon={Wallet}    label={job.compensation} />
      </div>

      <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
        <Button variant="outline" onClick={() => onView(job)} className="h-11 rounded-full border-slate-300 hover:border-blue-400 hover:text-blue-700 font-semibold">
          View Details <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
        <a
          href={job.mailto}
          className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-sm font-bold shadow-md shadow-blue-600/20 hover:-translate-y-0.5 transition-all motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Apply Now <Send className="h-4 w-4" />
        </a>
        <span className="text-xs text-slate-500 sm:ml-1">Please attach your updated resume before sending the email.</span>
      </div>
    </article>
  )
}

function MetaBadge({ Icon, label }) {
  return (
    <Badge variant="secondary" className="gap-1.5 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-100 font-medium px-3 py-1 border border-slate-200">
      <Icon className="h-3.5 w-3.5 text-slate-500" /> {label}
    </Badge>
  )
}

function OpenPositions({ onView }) {
  return (
    <section id="open-positions" className="scroll-mt-24 bg-slate-50 py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
            <Rocket className="h-3 w-3" /> We’re Hiring
          </div>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">Current Openings</h2>
          <p className="mt-3 text-slate-600">Explore our current opportunities and find the role where you can create meaningful impact.</p>
        </div>

        <div className="mt-10 grid gap-5">
          {JOBS.map((job) => <JobCard key={job.id} job={job} onView={onView} />)}
        </div>
      </div>
    </section>
  )
}

/* -------------------- JOB DIALOG -------------------- */
function JobDialog({ job, open, onOpenChange }) {
  if (!job) return null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-[calc(100vw-1.5rem)] max-h-[90vh] p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100 space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest w-fit">
            {job.department}
          </div>
          <DialogTitle className="text-2xl font-bold text-slate-900">{job.title}</DialogTitle>
          <DialogDescription className="text-slate-600">{job.description}</DialogDescription>
          <div className="pt-2 flex flex-wrap gap-2">
            <MetaBadge Icon={Clock3}    label={job.experience} />
            <MetaBadge Icon={Building2} label={job.workMode} />
            <MetaBadge Icon={Briefcase} label={job.employmentType} />
            <MetaBadge Icon={MapPin}    label={job.location} />
            <MetaBadge Icon={Wallet}    label={job.compensation} />
          </div>
        </DialogHeader>

        <div className="overflow-y-auto px-6 py-5 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Key Responsibilities</h4>
            <ul className="mt-3 space-y-2">
              {job.responsibilities.map((r, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700 leading-relaxed">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" aria-hidden="true" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">Preferred Skills</h4>
            <ul className="mt-3 space-y-2">
              {job.skills.map((r, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700 leading-relaxed">
                  <span className="mt-2 h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h4 className="text-sm font-bold text-slate-900 uppercase tracking-wide">How to Apply</h4>
            <p className="mt-2 text-sm text-slate-700 leading-relaxed">
              Click <span className="font-semibold">Apply Now</span> to open your email client with the subject and structured questionnaire pre-filled.
              Please attach your updated resume before sending the email to <a className="text-blue-700 font-semibold underline underline-offset-2" href={`mailto:${HIRING_EMAIL}`}>{HIRING_EMAIL}</a>.
            </p>
          </div>
        </div>

        <DialogFooter className="px-6 py-4 border-t border-slate-100 bg-slate-50 sm:justify-between">
          <span className="text-xs text-slate-500">Please attach your updated resume before sending the email.</span>
          <a
            href={job.mailto}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-sm font-bold shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            Apply Now <Send className="h-4 w-4" />
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

/* -------------------- GENERAL APPLICATION -------------------- */
function GeneralApplication() {
  return (
    <section className="bg-white py-16 md:py-20">
      <div className="container">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-slate-50 to-blue-50 p-8 md:p-12">
          <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-blue-200/50 blur-3xl" />
          <div className="relative max-w-2xl">
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Don’t See the Right Role?</h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              We are always interested in meeting talented people who want to shape the future of B2B commerce, technology, warehousing and sustainable delivery.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
              <a
                href={GENERAL_MAILTO}
                className="inline-flex items-center justify-center gap-1.5 h-12 px-6 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold shadow-md shadow-blue-600/20 hover:-translate-y-0.5 transition-all motion-reduce:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                Send Us Your Profile <Send className="h-4 w-4" />
              </a>
              <span className="text-xs text-slate-500">Please attach your updated resume before sending the email.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* -------------------- HIRING PROCESS -------------------- */
const STEPS = [
  { n: '01', title: 'Apply',              body: 'Send us your updated resume and relevant professional details.' },
  { n: '02', title: 'Initial Conversation', body: 'Our team will connect with shortlisted candidates to understand their experience and career goals.' },
  { n: '03', title: 'Role Assessment',     body: 'Complete a role-relevant discussion, practical assessment or case study where applicable.' },
  { n: '04', title: 'Final Discussion',    body: 'Meet the relevant leadership team to discuss expectations, responsibilities and mutual fit.' },
]

function HiringProcess() {
  return (
    <section className="bg-slate-50 py-16 md:py-24">
      <div className="container">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 border border-purple-200 text-purple-700 px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
            <LineChart className="h-3 w-3" /> Our Process
          </div>
          <h2 className="mt-3 text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">A Simple Four-Step Hiring Process</h2>
          <p className="mt-3 text-slate-600">Straightforward, transparent and respectful of your time.</p>
        </div>

        <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n} className="relative rounded-2xl border border-slate-200 bg-white p-6">
              <div className="text-4xl font-black bg-clip-text text-transparent bg-gradient-to-br from-blue-600 to-indigo-600">{s.n}</div>
              <h3 className="mt-2 text-lg font-bold text-slate-900">{s.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/* -------------------- WORKPLACE INFO -------------------- */
function WorkplaceInfo() {
  return (
    <section className="bg-white py-16 md:py-20">
      <div className="container">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 md:p-10 grid gap-8 lg:grid-cols-5 items-start shadow-sm">
          <div className="lg:col-span-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-700">
              <Building2 className="h-3 w-3" /> Workplace
            </div>
            <h2 className="mt-3 text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">Where you’ll build</h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Procur is headquartered in Bengaluru — India’s technology and startup capital. Our team works together on-site to move quickly across product, operations and go-to-market.
            </p>
          </div>
          <dl className="lg:col-span-3 grid sm:grid-cols-2 gap-x-6 gap-y-5 text-sm">
            <Row Icon={MapPin} label="Work location">
              <div className="text-slate-800">{COMPANY.address}</div>
              <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-blue-700 font-semibold hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded">
                Get Directions <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Row>
            <Row Icon={Briefcase} label="Work mode"><span className="text-slate-800">Work from Office</span></Row>
            <Row Icon={Clock3}    label="Employment type"><span className="text-slate-800">Full-time</span></Row>
            <Row Icon={Mail}      label="Hiring email"><a className="text-blue-700 font-semibold hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded" href={`mailto:${HIRING_EMAIL}`}>{HIRING_EMAIL}</a></Row>
            <Row Icon={PhoneCall} label="Phone / WhatsApp"><a className="text-blue-700 font-semibold hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded" href={`tel:${COMPANY.phone.replace(/\s+/g,'')}`}>{COMPANY.phone}</a></Row>
            <Row Icon={Building2} label="Registered as"><span className="text-slate-800">{COMPANY.legalName} · <span className="font-mono">GSTIN {COMPANY.gstin}</span></span></Row>
          </dl>
        </div>
      </div>
    </section>
  )
}

function Row({ Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <div className="shrink-0 h-9 w-9 rounded-lg bg-slate-50 border border-slate-200 grid place-items-center">
        <Icon className="h-4 w-4 text-blue-600" />
      </div>
      <div className="min-w-0">
        <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words">{children}</dd>
      </div>
    </div>
  )
}

/* -------------------- FINAL CTA -------------------- */
function FinalCTA() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 text-white py-16 md:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-20"
        style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '30px 30px' }} />
      <div className="relative container text-center max-w-3xl mx-auto">
        <h2 className="text-3xl md:text-5xl font-black tracking-tight">Ready to Build What’s Next?</h2>
        <p className="mt-4 text-blue-100 text-base md:text-lg leading-relaxed">
          Bring your ideas, skills and ambition to Procur—and help create a smarter, faster and more connected business ecosystem.
        </p>
        <div className="mt-8 flex justify-center">
          <Button size="lg" onClick={scrollToOpenings} className="h-12 px-7 rounded-full bg-white text-blue-800 hover:bg-blue-50 font-bold shadow-xl">
            Explore Open Positions <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </section>
  )
}

/* -------------------- ROOT -------------------- */
export default function CareersClient() {
  const [activeJob, setActiveJob] = useState(null)
  const [open, setOpen] = useState(false)

  const handleView = useCallback((job) => {
    setActiveJob(job)
    setOpen(true)
  }, [])

  return (
    <main id="careers">
      <Hero />
      <WhyJoin />
      <OpenPositions onView={handleView} />
      <GeneralApplication />
      <HiringProcess />
      <WorkplaceInfo />
      <FinalCTA />
      <JobDialog job={activeJob} open={open} onOpenChange={setOpen} />
    </main>
  )
}
