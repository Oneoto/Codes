import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, CalendarDays, Clock, User } from 'lucide-react'
import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import BlogShareRow from './BlogShareRow'
import BlogFeaturedManufacturers from './BlogFeaturedManufacturers'
import { Button } from '@/components/ui/button'
import { BLOG_POSTS, BLOG_CATEGORIES } from '@/lib/data/blog-posts'

/**
 * /blog/[slug] — individual article page.
 *
 * SSR renders the full article + cover so Google, WhatsApp preview cards, and
 * every other crawler get real content on the first hit. Only the tiny share
 * row is a client component.
 */

function findPost(slug) {
  return BLOG_POSTS.find((p) => p.slug === slug) || null
}
function findCategory(slug) {
  return BLOG_CATEGORIES.find((c) => c.slug === slug) || null
}
function fmtDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  } catch { return '' }
}

export async function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }) {
  const { slug } = await params
  const post = findPost(slug)
  if (!post) return { title: 'Article not found — Procur' }
  const title = `${post.title} — Procur Blog`
  return {
    title,
    description: post.excerpt,
    openGraph: {
      title, description: post.excerpt, type: 'article',
      images: post.cover ? [{ url: post.cover }] : undefined,
      authors: post.author?.name ? [post.author.name] : undefined,
      publishedTime: post.publishedAt,
    },
    twitter: { card: 'summary_large_image', title, description: post.excerpt, images: post.cover ? [post.cover] : undefined },
  }
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params
  const post = findPost(slug)
  if (!post) notFound()
  const category = findCategory(post.category)
  const accent = category?.accent || ['#0f172a', '#334155']

  // Related: same-category posts (max 3), fallback to newest posts (excluding self).
  let related = BLOG_POSTS.filter((p) => p.slug !== post.slug && p.category === post.category).slice(0, 3)
  if (related.length < 3) {
    const filler = BLOG_POSTS.filter((p) => p.slug !== post.slug && !related.includes(p)).slice(0, 3 - related.length)
    related = [...related, ...filler]
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-white">
        <div className="h-20 md:h-24" aria-hidden />

        {/* ============ HERO ============ */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-50 to-white" />
          <div className="pointer-events-none absolute inset-0 -z-10 opacity-70">
            <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full blur-3xl opacity-40" style={{ background: accent[0] }} />
            <div className="absolute top-20 right-0 h-80 w-80 rounded-full blur-3xl opacity-30" style={{ background: accent[1] }} />
          </div>

          <div className="container mx-auto px-4 pt-6 md:pt-10 pb-6">
            <Link href="/blog" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 font-semibold">
              <ArrowLeft className="h-4 w-4" /> Back to Blog
            </Link>

            <div className="mt-6 max-w-3xl">
              {category && (
                <div className="inline-flex items-center gap-1 rounded-full text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 text-white shadow"
                  style={{ background: `linear-gradient(90deg, ${accent[0]}, ${accent[1]})` }}>
                  {category.name}
                </div>
              )}
              <h1 className="mt-3 text-3xl md:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
                {post.title}
              </h1>
              <p className="mt-4 text-slate-600 md:text-xl leading-relaxed">{post.excerpt}</p>

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2">
                  <div className="h-8 w-8 rounded-full grid place-items-center text-white text-xs font-bold"
                    style={{ background: `linear-gradient(135deg, ${accent[0]}, ${accent[1]})` }}>
                    {post.author?.name?.charAt(0) || 'P'}
                  </div>
                  <span className="font-semibold text-slate-800">{post.author?.name}</span>
                  {post.author?.role && <><span className="text-slate-400">&middot;</span><span>{post.author.role}</span></>}
                </span>
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /> {fmtDate(post.publishedAt)}</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" /> {post.readMinutes} min read</span>
              </div>
            </div>

            {/* Cover */}
            <div className="mt-8 md:mt-10 relative aspect-[16/8] max-h-[520px] rounded-3xl overflow-hidden ring-1 ring-slate-200 shadow-xl bg-slate-100">
              <Image src={post.cover} alt={post.title} fill priority sizes="100vw" className="object-cover" />
            </div>
          </div>
        </section>

        {/* ============ ARTICLE BODY ============ */}
        <article className="container mx-auto px-4 py-10 md:py-14 grid grid-cols-1 lg:grid-cols-[1fr,280px] gap-8 lg:gap-12">
          <div className="max-w-3xl">
            <div className="blog-body">
              {(post.body || []).map((block, i) => (
                <BodyBlock key={i} block={block} accent={accent} />
              ))}
            </div>

            {/* Share row at the end of the article too */}
            <div className="mt-10 pt-6 border-t border-slate-200">
              <BlogShareRow title={post.title} />
            </div>
          </div>

          {/* Sticky right rail with share + author bio */}
          <aside className="space-y-5">
            <div className="lg:sticky lg:top-24 space-y-5">
              {/* Share */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-[10px] uppercase tracking-widest font-bold text-slate-500 mb-3">Enjoyed this?</div>
                <BlogShareRow title={post.title} />
              </div>

              {/* Author bio */}
              {post.author && (
                <div className="rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-2xl grid place-items-center text-white text-lg font-bold"
                      style={{ background: `linear-gradient(135deg, ${accent[0]}, ${accent[1]})` }}>
                      {post.author.name?.charAt(0) || 'P'}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{post.author.name}</div>
                      {post.author.role && <div className="text-xs text-slate-500 truncate">{post.author.role}</div>}
                    </div>
                  </div>
                  {post.author.bio && (
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">{post.author.bio}</p>
                  )}
                </div>
              )}

              {/* Subscribe CTA */}
              <div className="rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 shadow-sm relative overflow-hidden">
                <div className="pointer-events-none absolute inset-0 opacity-40"
                  style={{ backgroundImage:
                    'radial-gradient(circle at 20% 20%, rgba(249,115,22,0.35), transparent 45%),' +
                    'radial-gradient(circle at 80% 80%, rgba(236,72,153,0.30), transparent 45%)' }} />
                <div className="relative">
                  <div className="text-[10px] uppercase tracking-widest font-bold text-amber-300">Newsletter</div>
                  <div className="mt-2 font-bold">The Procur Monday</div>
                  <p className="mt-1 text-sm text-slate-300">Wholesale price moves &amp; platform updates, once a week.</p>
                  <Button asChild size="sm" className="mt-3 rounded-lg bg-orange-500 hover:bg-orange-600 w-full">
                    <Link href="/blog#newsletter">Subscribe</Link>
                  </Button>
                </div>
              </div>
            </div>
          </aside>
        </article>

        {/* ============ FEATURED MANUFACTURERS ============ */}
        <BlogFeaturedManufacturers />

        {/* ============ MORE STORIES ============ */}
        {related.length > 0 && (
          <section className="border-t border-slate-200 bg-slate-50/50">
            <div className="container mx-auto px-4 py-12 md:py-16">
              <div className="flex items-baseline justify-between mb-6">
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900">More stories</h2>
                <Link href="/blog" className="text-sm font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1">
                  Browse all <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
                {related.map((r) => {
                  const relCat = findCategory(r.category)
                  const relAccent = relCat?.accent || ['#0f172a', '#334155']
                  return (
                    <article key={r.slug} className="group rounded-2xl bg-white ring-1 ring-slate-200 overflow-hidden hover:shadow-xl hover:-translate-y-0.5 hover:ring-slate-300 transition-all">
                      <Link href={`/blog/${r.slug}`} className="block relative aspect-[16/10] bg-slate-100 overflow-hidden">
                        <Image src={r.cover} alt={r.title} fill sizes="(min-width:1024px) 33vw, 100vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500" />
                        {relCat && (
                          <div className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 shadow text-white"
                            style={{ background: `linear-gradient(90deg, ${relAccent[0]}, ${relAccent[1]})` }}>
                            {relCat.name}
                          </div>
                        )}
                      </Link>
                      <div className="p-4 md:p-5">
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <CalendarDays className="h-3 w-3" /> {fmtDate(r.publishedAt)}
                          <span>&middot;</span>
                          <Clock className="h-3 w-3" /> {r.readMinutes} min
                        </div>
                        <h3 className="mt-2 font-bold text-slate-900 text-base md:text-lg leading-snug line-clamp-2">
                          <Link href={`/blog/${r.slug}`} className="hover:text-orange-600 transition-colors">{r.title}</Link>
                        </h3>
                        <p className="mt-2 text-sm text-slate-600 line-clamp-3">{r.excerpt}</p>
                        <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500">
                          <User className="h-3 w-3" /> <span className="font-semibold text-slate-700 truncate">{r.author?.name}</span>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />

      {/* Article body typography — scoped to .blog-body so it doesn't leak. */}
      <style>{`
        .blog-body p {
          color: #334155;
          font-size: 18px;
          line-height: 1.75;
          margin: 0 0 1.25em;
        }
        .blog-body h2 {
          color: #0f172a;
          font-size: 1.75rem;
          font-weight: 800;
          letter-spacing: -0.015em;
          margin: 2rem 0 0.75rem;
          line-height: 1.25;
        }
        .blog-body ul, .blog-body ol {
          margin: 0 0 1.25em;
          padding-left: 1.4em;
        }
        .blog-body li {
          color: #334155;
          font-size: 17px;
          line-height: 1.7;
          margin-bottom: 0.4em;
        }
        .blog-body li::marker { color: var(--blog-accent, #f97316); }
        .blog-body blockquote {
          margin: 1.75rem 0;
          padding: 1.25rem 1.5rem;
          border-radius: 1rem;
          background: linear-gradient(135deg, rgba(249,115,22,0.06), rgba(236,72,153,0.06));
          border-left: 4px solid var(--blog-accent, #f97316);
          color: #0f172a;
          font-size: 18px;
          font-style: italic;
          line-height: 1.55;
          font-weight: 500;
        }
        .blog-body blockquote cite {
          display: block;
          margin-top: 0.75rem;
          font-style: normal;
          font-weight: 700;
          font-size: 13px;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.06em;
        }
      `}</style>
    </>
  )
}

function BodyBlock({ block, accent }) {
  if (!block) return null
  const style = { '--blog-accent': accent?.[0] || '#f97316' }
  switch (block.type) {
    case 'h2': return <h2 style={style}>{block.text}</h2>
    case 'p':  return <p  style={style}>{block.text}</p>
    case 'ul':
      return <ul style={style}>{(block.items || []).map((it, i) => <li key={i}>{it}</li>)}</ul>
    case 'ol':
      return <ol style={style}>{(block.items || []).map((it, i) => <li key={i}>{it}</li>)}</ol>
    case 'quote':
      return (
        <blockquote style={style}>
          &ldquo;{block.text}&rdquo;
          {block.cite && <cite>— {block.cite}</cite>}
        </blockquote>
      )
    default: return null
  }
}
