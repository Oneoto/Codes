'use client'

/**
 * Reusable legal-page shell.
 * Used by /privacy-policy and /refund-policy so both pages share identical
 * typography, widths, spacing and navigation behaviour.
 *
 * Props:
 *   title           string   H1
 *   subtitle        string?  short intro line under the badge
 *   lastUpdated     string
 *   badgeLabel      string?  small pill at top (default: 'Legal · Informational')
 *   breadcrumbLabel string   final crumb text
 *   intro           string[] paragraphs shown under the title
 *   highlights      { Icon, tone, title, body }[]  info cards (optional)
 *   sections        { id, number, title, blocks }[]
 *   trailing        node?    rendered inside <article> after the last section
 */
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, List, Home, ArrowUp, ExternalLink, ShieldCheck, Clock } from 'lucide-react'
import { cn } from '@/lib/utils'

export default function LegalPageShell({
  title, subtitle, lastUpdated, badgeLabel = 'Legal · Informational', breadcrumbLabel,
  intro = [], highlights = [], sections = [], trailing = null, mainId,
}) {
  const [active, setActive] = useState(sections[0]?.id)
  const [tocOpen, setTocOpen] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
          .sort((a, b) => a.target.offsetTop - b.target.offsetTop)
        if (visible.length > 0) setActive(visible[0].target.id)
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: 0.01 },
    )
    sections.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [sections])

  const activeIndex = useMemo(() => sections.findIndex((s) => s.id === active), [active, sections])

  return (
    <main id={mainId || 'legal'} className="bg-gradient-to-b from-slate-50 to-white text-slate-800">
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
            <li aria-current="page" className="text-slate-900 font-semibold">{breadcrumbLabel}</li>
          </ol>
        </nav>

        {/* Title */}
        <header className="mt-6 mb-10 md:mb-14 max-w-4xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 px-3 py-1 text-xs font-semibold">
            <ShieldCheck className="h-3.5 w-3.5" /> {badgeLabel}
          </div>
          <h1 className="mt-4 text-3xl md:text-5xl font-bold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-3 text-slate-600">{subtitle}</p>}
          <div className="mt-3 inline-flex items-center gap-1.5 text-sm text-slate-500">
            <Clock className="h-4 w-4" /> Last updated: <span className="font-semibold text-slate-700">{lastUpdated}</span>
          </div>
          <div className="mt-6 space-y-4 text-slate-600 leading-relaxed text-[15px] md:text-base">
            {intro.map((p, i) => <p key={i}>{p}</p>)}
          </div>

          {highlights.length > 0 && (
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {highlights.map((h, i) => <HighlightCard key={i} {...h} />)}
            </div>
          )}
        </header>

        {/* Mobile collapsible TOC */}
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
              {activeIndex >= 0 ? `${activeIndex + 1} / ${sections.length}` : ''}
            </span>
            <ChevronDown className={cn('h-4 w-4 text-slate-500 transition-transform', tocOpen && 'rotate-180')} />
          </summary>
          <ol className="px-2 py-2 border-t border-slate-100">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={() => setTocOpen(false)}
                  className={cn(
                    'flex gap-3 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
                    active === s.id ? 'bg-blue-50 text-blue-800 font-semibold' : 'text-slate-700 hover:bg-slate-50',
                  )}
                >
                  <span className="text-slate-400 font-mono text-xs mt-0.5 w-6 shrink-0">{s.number}.</span>
                  <span>{s.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </details>

        <div className="grid lg:grid-cols-12 gap-10 pb-24">
          {/* Desktop sticky TOC */}
          <aside className="hidden lg:block lg:col-span-3">
            <nav aria-label="Table of contents" className="sticky top-28">
              <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500 mb-3 inline-flex items-center gap-1.5">
                <List className="h-3.5 w-3.5 text-blue-600" /> On this page
              </div>
              <ol className="space-y-0.5 border-l border-slate-200 max-h-[70vh] overflow-y-auto pr-2">
                {sections.map((s) => {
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
                        <span className={cn('font-mono text-xs shrink-0 w-6 mt-0.5', isActive ? 'text-blue-600' : 'text-slate-400')}>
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
            {sections.map((s) => (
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
                  {s.blocks.map((b, i) => <Block key={i} b={b} />)}
                  {s.trailing || null}
                </div>
              </section>
            ))}

            {trailing}

            <div className="mt-10 flex items-center justify-between text-sm">
              <div className="text-slate-500">
                Last updated: <span className="font-semibold text-slate-700">{lastUpdated}</span>
              </div>
              <a
                href={`#${mainId || 'legal'}`}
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

/* -------------------- Blocks -------------------- */

function Block({ b }) {
  if (b.kind === 'p')    return <p>{b.text}</p>
  if (b.kind === 'note') return (
    <aside className="rounded-xl bg-blue-50/70 border border-blue-100 p-4 md:p-5 text-slate-800 text-sm md:text-[15px] leading-relaxed">
      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-blue-700 mb-1">
        <ShieldCheck className="h-3.5 w-3.5" /> Note
      </div>
      <div>{b.text}</div>
    </aside>
  )
  if (b.kind === 'ul')   return (
    <ul className="space-y-2 pl-1">
      {b.items.map((it, j) => (
        <li key={j} className="flex gap-3">
          <span className="mt-2 h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" aria-hidden="true" />
          <span>{it}</span>
        </li>
      ))}
    </ul>
  )
  if (b.kind === 'group') return (
    <div className="mt-3">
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
  if (b.kind === 'raw')   return b.node
  return null
}

/* -------------------- Highlight card -------------------- */

const TONE = {
  amber:   { bg: 'from-amber-50 to-white',   border: 'border-amber-200',   pill: 'bg-amber-100 text-amber-800',     icon: 'text-amber-600',   accent: 'text-amber-700' },
  blue:    { bg: 'from-blue-50 to-white',    border: 'border-blue-200',    pill: 'bg-blue-100 text-blue-800',       icon: 'text-blue-600',    accent: 'text-blue-700' },
  emerald: { bg: 'from-emerald-50 to-white', border: 'border-emerald-200', pill: 'bg-emerald-100 text-emerald-800', icon: 'text-emerald-600', accent: 'text-emerald-700' },
  purple:  { bg: 'from-purple-50 to-white',  border: 'border-purple-200',  pill: 'bg-purple-100 text-purple-800',   icon: 'text-purple-600',  accent: 'text-purple-700' },
}

function HighlightCard({ Icon, tone = 'blue', title, badge, body }) {
  const t = TONE[tone] || TONE.blue
  return (
    <div className={cn('rounded-2xl border bg-gradient-to-br p-5', t.border, t.bg)}>
      <div className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', t.pill)}>
        {Icon && <Icon className={cn('h-3 w-3', t.icon)} />} {badge || 'Important'}
      </div>
      <div className={cn('mt-2 text-lg font-bold', t.accent)}>{title}</div>
      <div className="mt-1 text-sm text-slate-700 leading-relaxed">{body}</div>
    </div>
  )
}
