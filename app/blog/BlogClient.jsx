'use client'

/**
 * BlogClient
 * ----------
 * Editorial landing for /blog. Sections top→bottom:
 *   1. Bright hero with animated gradient orbs + search input.
 *   2. Category pill row (uses brand gradient per category).
 *   3. Featured post — wide hero card with cover, title, excerpt, CTA.
 *   4. Latest posts grid — 3-col cards with cover, tag, meta, hover-lift.
 *   5. Newsletter subscribe strip — dark card with orange CTA.
 */
import { useMemo, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import {
  Search, Sparkles, ArrowRight, Clock, User, CalendarDays, Mail, Send,
  BookOpen, Loader2, CheckCircle2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch { return '' }
}

export default function BlogClient({ posts = [], categories = [] }) {
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [email, setEmail] = useState('')
  const [subState, setSubState] = useState('idle') // 'idle' | 'loading' | 'done'

  const catBySlug = useMemo(() => Object.fromEntries(categories.map((c) => [c.slug, c])), [categories])

  const featured = useMemo(() => posts.find((p) => p.featured) || posts[0], [posts])

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase()
    return posts.filter((p) => {
      if (p === featured) return false // don't repeat the hero card in the grid
      if (category && p.category !== category) return false
      if (term) {
        const hay = `${p.title} ${p.excerpt} ${catBySlug[p.category]?.name || ''} ${p.author?.name || ''}`.toLowerCase()
        if (!hay.includes(term)) return false
      }
      return true
    })
  }, [posts, q, category, featured, catBySlug])

  async function handleSubscribe(e) {
    e.preventDefault()
    if (!email || subState !== 'idle') return
    setSubState('loading')
    // No newsletter backend wired yet — fake a success so the UI’s happy path
    // stays testable. When we bolt on the real ESP integration the fetch call
    // slots in right here.
    await new Promise((r) => setTimeout(r, 700))
    setSubState('done')
  }

  return (
    <main className="min-h-screen bg-white">
      <div className="h-20 md:h-24" aria-hidden />

      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-orange-300/40 blur-3xl animate-pulse" />
          <div className="absolute top-20 right-0 h-80 w-80 rounded-full bg-pink-300/30 blur-3xl animate-pulse" style={{ animationDelay: '2s' }} />
          <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-sky-300/25 blur-3xl animate-pulse" style={{ animationDelay: '4s' }} />
        </div>

        <div className="container mx-auto px-4 pt-10 md:pt-14 pb-10 md:pb-14 relative">
          <div className="mx-auto max-w-3xl text-center">
            <motion.div
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 rounded-full bg-white/70 backdrop-blur px-3 py-1 text-[11px] font-semibold uppercase tracking-widest ring-1 ring-slate-200 shadow-sm text-slate-700"
            >
              <BookOpen className="h-3.5 w-3.5 text-orange-500" /> The Procur Blog
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
              className="mt-4 text-4xl md:text-6xl font-bold tracking-tight text-slate-900 leading-[1.05]"
            >
              Stories from the{' '}
              <span className="bg-gradient-to-r from-orange-500 via-red-500 to-pink-500 bg-clip-text text-transparent">factory floor</span>{' '}
              and beyond.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5, delay: 0.15 }}
              className="mt-4 text-slate-600 md:text-lg max-w-2xl mx-auto"
            >
              Industry insights, manufacturer profiles, retailer playbooks, and product trends — curated for everyone building the B2B footwear economy.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}
              className="mt-8 relative max-w-2xl mx-auto"
            >
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-orange-400 via-pink-500 to-purple-500 blur-lg opacity-20" />
              <div className="relative flex items-center bg-white rounded-2xl shadow-xl ring-1 ring-slate-200">
                <Search className="ml-4 h-5 w-5 text-slate-400 shrink-0" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search articles, authors, topics…"
                  className="flex-1 h-14 md:h-16 px-3 md:px-4 bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none text-base md:text-lg"
                />
                {q && (
                  <button onClick={() => setQ('')} className="mr-3 text-xs text-slate-500 hover:text-slate-900">Clear</button>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ============ CATEGORY PILLS ============ */}
      <section className="container mx-auto px-4">
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 no-scrollbar">
          <CategoryPill active={category === ''} label="All stories" accent={['#0f172a', '#334155']} onClick={() => setCategory('')} />
          {categories.map((c) => (
            <CategoryPill key={c.slug} active={category === c.slug} label={c.name} accent={c.accent} onClick={() => setCategory(c.slug)} />
          ))}
        </div>
      </section>

      {/* ============ FEATURED POST ============ */}
      {featured && !q.trim() && !category && (
        <section className="container mx-auto px-4 pt-8 md:pt-10">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-800 ring-1 ring-amber-200">
            <Sparkles className="h-3 w-3 text-amber-500" /> Editor&rsquo;s pick
          </div>
          <FeaturedCard post={featured} category={catBySlug[featured.category]} />
        </section>
      )}

      {/* ============ POST GRID ============ */}
      <section className="container mx-auto px-4 py-10 md:py-14">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">
            {q.trim() || category ? 'Matching stories' : 'Latest stories'}
            <span className="ml-3 text-sm font-medium text-slate-500">{visible.length} article{visible.length === 1 ? '' : 's'}</span>
          </h2>
          {(q.trim() || category) && (
            <button onClick={() => { setQ(''); setCategory('') }} className="text-xs font-semibold text-blue-700 hover:text-blue-900">Clear filters</button>
          )}
        </div>

        {visible.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50/50 p-14 text-center">
            <BookOpen className="h-12 w-12 mx-auto text-slate-300" />
            <div className="mt-4 text-xl font-bold text-slate-900">No articles match your filters</div>
            <div className="text-sm text-slate-500 mt-1.5">Try a different keyword or browse another category.</div>
            <Button className="mt-5 rounded-xl bg-slate-900 hover:bg-slate-800" onClick={() => { setQ(''); setCategory('') }}>
              Show all stories
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
            {visible.map((p, idx) => (
              <PostCard key={p.slug} post={p} idx={idx} category={catBySlug[p.category]} />
            ))}
          </div>
        )}
      </section>

      {/* ============ NEWSLETTER ============ */}
      <section className="container mx-auto px-4 pb-16 md:pb-24">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 md:p-12 text-white shadow-xl">
          <div className="absolute inset-0 pointer-events-none opacity-40"
            style={{ backgroundImage:
              'radial-gradient(circle at 15% 25%, rgba(255,183,77,0.35), transparent 40%),' +
              'radial-gradient(circle at 85% 75%, rgba(236,72,153,0.28), transparent 45%)' }} />
          <div className="relative grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest ring-1 ring-white/15">
                <Mail className="h-3.5 w-3.5 text-amber-400" /> Weekly digest
              </div>
              <h3 className="mt-3 text-2xl md:text-3xl font-bold tracking-tight">Get the Procur Monday, in your inbox.</h3>
              <p className="mt-2 text-slate-300 md:text-lg">
                Wholesale price moves, top-selling categories, and platform updates — one crisp email every Monday.
              </p>
            </div>
            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row items-stretch gap-3">
              <div className="flex-1 relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                  disabled={subState !== 'idle'}
                  className="w-full h-12 pl-11 pr-3 rounded-xl bg-white/10 border border-white/15 text-white placeholder:text-slate-400 focus:outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-400/40 disabled:opacity-60"
                />
              </div>
              <Button type="submit" size="lg" disabled={subState !== 'idle'}
                className="rounded-xl h-12 bg-orange-500 hover:bg-orange-600 px-6 shadow-lg">
                {subState === 'loading' && <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Subscribing…</>}
                {subState === 'done'    && <><CheckCircle2 className="h-4 w-4 mr-2" /> Subscribed!</>}
                {subState === 'idle'    && <>Subscribe <Send className="h-4 w-4 ml-2" /></>}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </main>
  )
}

/* ------------------------------ Sub-components ------------------------------ */

function CategoryPill({ active, label, accent = ['#0f172a', '#334155'], onClick }) {
  return (
    <button
      onClick={onClick}
      className={cn('shrink-0 rounded-full px-4 h-9 text-xs font-semibold transition-all ring-1 whitespace-nowrap',
        active ? 'text-white ring-transparent shadow-md' : 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-400')}
      style={active ? { background: `linear-gradient(90deg, ${accent[0]}, ${accent[1]})` } : undefined}
    >{label}</button>
  )
}

function FeaturedCard({ post, category }) {
  const accent = category?.accent || ['#f97316', '#ec4899']
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      transition={{ duration: 0.45 }}
      className="group grid md:grid-cols-5 gap-5 md:gap-8 rounded-3xl bg-white ring-1 ring-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-shadow"
    >
      <Link href={`/blog/${post.slug}`} className="md:col-span-3 relative aspect-[16/10] md:aspect-auto md:min-h-[320px] overflow-hidden bg-slate-100">
        <Image src={post.cover} alt={post.title} fill sizes="(min-width:1024px) 60vw, 100vw" priority
          className="object-cover group-hover:scale-105 transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-tr from-black/25 via-transparent to-transparent" />
        {category && (
          <div className="absolute top-4 left-4 inline-flex items-center gap-1 rounded-full text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 shadow-lg text-white"
            style={{ background: `linear-gradient(90deg, ${accent[0]}, ${accent[1]})` }}>
            {category.name}
          </div>
        )}
      </Link>
      <div className="md:col-span-2 p-5 md:p-7 flex flex-col">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <CalendarDays className="h-3.5 w-3.5" /> {fmtDate(post.publishedAt)}
          <span>&middot;</span>
          <Clock className="h-3.5 w-3.5" /> {post.readMinutes} min read
        </div>
        <h3 className="mt-3 text-2xl md:text-3xl font-bold tracking-tight text-slate-900 leading-tight">
          <Link href={`/blog/${post.slug}`} className="hover:text-orange-600 transition-colors">{post.title}</Link>
        </h3>
        <p className="mt-3 text-slate-600 md:text-[15px] leading-relaxed line-clamp-4">{post.excerpt}</p>
        <div className="mt-4 flex items-center gap-2 text-[12px] text-slate-500">
          <div className="h-7 w-7 rounded-full grid place-items-center text-white text-[11px] font-bold"
            style={{ background: `linear-gradient(135deg, ${accent[0]}, ${accent[1]})` }}>
            {post.author?.name?.charAt(0) || 'P'}
          </div>
          <span className="font-semibold text-slate-700">{post.author?.name}</span>
          {post.author?.role && <><span className="text-slate-400">&middot;</span><span>{post.author.role}</span></>}
        </div>
        <Button asChild className="mt-6 self-start rounded-xl bg-slate-900 hover:bg-slate-800 text-white">
          <Link href={`/blog/${post.slug}`}>Read the story <ArrowRight className="h-4 w-4 ml-2" /></Link>
        </Button>
      </div>
    </motion.article>
  )
}

function PostCard({ post, idx, category }) {
  const accent = category?.accent || ['#0f172a', '#334155']
  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      transition={{ duration: 0.35, delay: (idx % 6) * 0.04 }}
      className="group rounded-2xl bg-white ring-1 ring-slate-200 overflow-hidden hover:shadow-xl hover:-translate-y-0.5 hover:ring-slate-300 transition-all"
    >
      <Link href={`/blog/${post.slug}`} className="block relative aspect-[16/10] bg-slate-100 overflow-hidden">
        <Image src={post.cover} alt={post.title} fill sizes="(min-width:1024px) 33vw, 100vw"
          className="object-cover group-hover:scale-105 transition-transform duration-500" />
        {category && (
          <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 shadow text-white"
            style={{ background: `linear-gradient(90deg, ${accent[0]}, ${accent[1]})` }}>
            {category.name}
          </div>
        )}
      </Link>
      <div className="p-4 md:p-5">
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <CalendarDays className="h-3 w-3" /> {fmtDate(post.publishedAt)}
          <span>&middot;</span>
          <Clock className="h-3 w-3" /> {post.readMinutes} min
        </div>
        <h3 className="mt-2 font-bold text-slate-900 text-base md:text-lg leading-snug line-clamp-2">
          <Link href={`/blog/${post.slug}`} className="hover:text-orange-600 transition-colors">{post.title}</Link>
        </h3>
        <p className="mt-2 text-sm text-slate-600 line-clamp-3">{post.excerpt}</p>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
          <User className="h-3 w-3" /> <span className="font-semibold text-slate-700 truncate">{post.author?.name}</span>
        </div>
      </div>
    </motion.article>
  )
}
