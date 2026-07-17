'use client'

/**
 * Privacy Policy — interactive UI.
 *  - Sticky TOC on desktop with scrollspy highlighting the current section.
 *  - Collapsible “On this page” on mobile.
 *  - Semantic H1/H2/H3, stable IDs on every section for hash navigation.
 *  - Highlighted Grievance Officer contact card near the bottom.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ChevronDown, List, Home, Mail, PhoneCall, MapPin, User, Building2,
  Receipt, Clock, ShieldCheck, ArrowUp, ExternalLink,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { SECTIONS, INTRO, LAST_UPDATED, GRIEVANCE_OFFICER } from './content'

export default function PrivacyPolicyClient() {
  const [active, setActive] = useState(SECTIONS[0]?.id)
  const [tocOpen, setTocOpen] = useState(false)
  const observerRef = useRef(null)

  // Scrollspy — update `active` as sections cross into view.
  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.target.offsetTop - b.target.offsetTop)
        if (visible.length > 0) setActive(visible[0].target.id)
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: 0.01 },
    )
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) io.observe(el)
    })
    observerRef.current = io
    return () => io.disconnect()
  }, [])

  const activeIndex = useMemo(
    () => SECTIONS.findIndex((s) => s.id === active),
    [active],
  )

  return (
    <main id="privacy-policy" className="bg-gradient-to-b from-slate-50 to-white text-slate-800">
      {/* Header spacer for fixed nav */}
      <div aria-hidden="true" className="h-24 md:h-28" />

      <div className="container">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-xs md:text-sm text-slate-500">
          <ol className="flex items-center gap-1.5">
            <li>
              <Link href="/" className="inline-flex items-center gap-1 hover:text-blue-700 focus-visible:text-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded">
                <Home className="h-3.5 w-3.5" /> Home
              </Link>
            </li>
            <li aria-hidden="true" className="text-slate-300">/</li>
            <li aria-current="page" className="text-slate-900 font-semibold">Privacy Policy</li>
          </ol>
        </nav>

        {/* Title block */}
        <header className="mt-6 mb-10 md:mb-14 max-w-4xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 text-xs font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" /> Legal · Informational
          </div>
          <h1 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight text-slate-900">
            Privacy Policy
          </h1>
          <div className="mt-3 inline-flex items-center gap-1.5 text-sm text-slate-500">
            <Clock className="h-4 w-4" /> Last updated: <span className="font-semibold text-slate-700">{LAST_UPDATED}</span>
          </div>
          <div className="mt-6 space-y-4 text-slate-600 leading-relaxed text-[15px] md:text-base">
            {INTRO.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </header>

        {/* Mobile TOC (collapsible) */}
        <details
          className="lg:hidden mb-8 rounded-2xl border border-slate-200 bg-white overflow-hidden group"
          open={tocOpen}
          onToggle={(e) => setTocOpen(e.currentTarget.open)}
        >
          <summary className="list-none cursor-pointer flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">
            <span className="inline-flex items-center gap-2 font-semibold text-slate-900">
              <List className="h-4 w-4 text-blue-600" /> On this page
            </span>
            <span className="text-xs text-slate-500">
              {activeIndex >= 0 ? `${activeIndex + 1} / ${SECTIONS.length}` : ''}
            </span>
            <ChevronDown className={cn('h-4 w-4 text-slate-500 transition-transform', tocOpen && 'rotate-180')} />
          </summary>
          <ol className="px-2 py-2 border-t border-slate-100">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={() => setTocOpen(false)}
                  className={cn(
                    'flex gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                    active === s.id ? 'bg-blue-50 text-blue-800 font-semibold' : 'text-slate-700 hover:bg-slate-50',
                  )}
                >
                  <span className="text-slate-400 font-mono text-xs mt-0.5 w-4 shrink-0">{s.number}.</span>
                  <span>{s.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </details>

        {/* Body — grid with sticky TOC on desktop */}
        <div className="grid lg:grid-cols-12 gap-10 pb-24">
          {/* Desktop sticky TOC */}
          <aside className="hidden lg:block lg:col-span-3">
            <nav aria-label="Table of contents" className="sticky top-28">
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-3 inline-flex items-center gap-1.5">
                <List className="h-3.5 w-3.5 text-blue-600" /> On this page
              </div>
              <ol className="space-y-0.5 border-l border-slate-200">
                {SECTIONS.map((s) => {
                  const isActive = active === s.id
                  return (
                    <li key={s.id}>
                      <a
                        href={`#${s.id}`}
                        className={cn(
                          'group flex gap-2 pl-3 -ml-px py-1.5 text-sm border-l-2 transition-colors',
                          'focus-visible:outline-none focus-visible:bg-blue-50 focus-visible:text-blue-800 focus-visible:border-blue-500',
                          isActive
                            ? 'text-blue-800 font-semibold border-blue-600'
                            : 'text-slate-600 hover:text-slate-900 border-transparent hover:border-slate-300',
                        )}
                      >
                        <span className={cn('font-mono text-xs shrink-0 w-5 mt-0.5', isActive ? 'text-blue-600' : 'text-slate-400')}>
                          {s.number}.
                        </span>
                        <span className="leading-snug">{s.title}</span>
                      </a>
                    </li>
                  )
                })}
              </ol>
            </nav>
          </aside>

          {/* Article */}
          <article className="lg:col-span-9 max-w-3xl scroll-smooth">
            {SECTIONS.map((s) => (
              <section
                key={s.id}
                id={s.id}
                aria-labelledby={`${s.id}-heading`}
                className="scroll-mt-28 pt-8 pb-6 border-b border-slate-100 last:border-b-0"
              >
                <h2
                  id={`${s.id}-heading`}
                  className="group text-2xl md:text-3xl font-bold text-slate-900 tracking-tight scroll-mt-28 flex items-start gap-3"
                >
                  <span className="text-blue-600 font-black shrink-0">{s.number}.</span>
                  <span className="flex-1">{s.title}</span>
                  <a
                    href={`#${s.id}`}
                    aria-label={`Link to section ${s.title}`}
                    className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-blue-600 transition-opacity focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </h2>
                <div className="mt-4 space-y-4 text-slate-700 leading-relaxed text-[15px] md:text-base">
                  {s.blocks.map((b, i) => renderBlock(b, i))}
                  {/* Grievance officer card appears inside section 15 */}
                  {s.id === 'grievance' && <GrievanceCard />}
                </div>
              </section>
            ))}

            {/* Back to top */}
            <div className="mt-10 flex items-center justify-between text-sm">
              <div className="text-slate-500">
                Last updated: <span className="font-semibold text-slate-700">{LAST_UPDATED}</span>
              </div>
              <a
                href="#privacy-policy"
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-slate-700 font-semibold hover:bg-slate-50 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 transition"
              >
                <ArrowUp className="h-4 w-4" /> Back to top
              </a>
            </div>
          </article>
        </div>
      </div>
    </main>
  )
}

/* -------------------- Block renderer -------------------- */

function renderBlock(b, i) {
  if (b.kind === 'p') {
    return <p key={i}>{b.text}</p>
  }
  if (b.kind === 'note') {
    return (
      <aside key={i} className="rounded-xl bg-blue-50/70 border border-blue-100 p-4 md:p-5 text-slate-800 text-sm md:text-[15px] leading-relaxed">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-blue-700 mb-1">
          <ShieldCheck className="h-3.5 w-3.5" /> Note
        </div>
        <div>{b.text}</div>
      </aside>
    )
  }
  if (b.kind === 'ul') {
    return (
      <ul key={i} className="space-y-2 pl-1">
        {b.items.map((it, j) => (
          <li key={j} className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" aria-hidden="true" />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    )
  }
  if (b.kind === 'group') {
    return (
      <div key={i} className="mt-3">
        <h3 className="text-base md:text-lg font-bold text-slate-900">{b.label}</h3>
        {b.items && b.items.length > 0 && (
          <ul className="mt-2 space-y-2 pl-1">
            {b.items.map((it, j) => (
              <li key={j} className="flex gap-3">
                <span className="mt-2 h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" aria-hidden="true" />
                <span>{it}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }
  return null
}

/* -------------------- Grievance officer card -------------------- */

function GrievanceCard() {
  const g = GRIEVANCE_OFFICER
  return (
    <div className="mt-6 rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50 via-white to-indigo-50 p-6 md:p-7 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="shrink-0 h-12 w-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white grid place-items-center shadow-lg">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="flex-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-blue-700">
            {g.role}
          </div>
          <h3 className="mt-2 text-xl md:text-2xl font-bold text-slate-900">{g.name}</h3>
          <div className="mt-1 text-sm text-slate-600">
            <span className="font-semibold text-slate-800">{g.legalName}</span>
            <span className="text-slate-400"> · </span>
            <span>Operating brand: <span className="font-semibold">{g.brand}</span></span>
          </div>
        </div>
      </div>

      <dl className="mt-5 grid sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
        <Row icon={Receipt}    label="GSTIN">
          <span className="font-mono tracking-wide text-slate-900">{g.gstin}</span>
        </Row>
        <Row icon={Mail}       label="Email">
          <a href={`mailto:${g.email}`} className="font-semibold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded">{g.email}</a>
        </Row>
        <Row icon={PhoneCall}  label="Phone / WhatsApp">
          <a href={`tel:${g.phone.replace(/\s+/g, '')}`} className="font-semibold text-blue-700 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded">{g.phone}</a>
        </Row>
        <Row icon={Clock}      label="Response hours">
          <span className="text-slate-800">{g.hours}</span>
        </Row>
        <div className="sm:col-span-2">
          <Row icon={MapPin} label="Address">
            <span className="text-slate-800">{g.address}</span>
          </Row>
        </div>
      </dl>
    </div>
  )
}

function Row({ icon: Icon, label, children }) {
  return (
    <div className="flex gap-3">
      <div className="shrink-0 h-8 w-8 rounded-lg bg-white border border-slate-200 grid place-items-center">
        <Icon className="h-4 w-4 text-blue-600" />
      </div>
      <div className="min-w-0">
        <dt className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{label}</dt>
        <dd className="mt-0.5 break-words">{children}</dd>
      </div>
    </div>
  )
}
