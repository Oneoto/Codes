'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CATEGORIES } from '@/lib/data/categories'
import CategoryCard from '@/components/category-card'
import Footer from '@/components/nav/Footer'

/**
 * /categories — client UI. Kept as a client component because CATEGORIES
 * carry lucide icon components (functions), which cannot cross the
 * server → client boundary as props.
 */
export default function CategoriesClient() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top bar — same style as the category detail page */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-white/85 border-b border-slate-200">
        <div className="container flex items-center justify-between h-14">
          <Link href="/" className="inline-flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/procur-logo.png" alt="Procur" className="h-8 w-8 object-contain" />
            <span className="font-bold text-slate-900 tracking-tight">PROCUR</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" className="rounded-xl h-9 text-slate-600 hover:text-slate-900">
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild className="rounded-xl h-9 bg-blue-600 hover:bg-blue-700 text-white text-xs md:text-sm">
              <Link href="/get-started">Get Started <ArrowRight className="h-3.5 w-3.5 ml-1" /></Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero strip */}
        <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white">
          <div className="container py-12 md:py-16 text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest">
              Wholesale catalogue
            </div>
            <h1 className="mt-4 text-3xl md:text-5xl font-extrabold tracking-tight">Shop by Category</h1>
            <p className="mt-3 text-slate-300 max-w-2xl mx-auto text-sm md:text-base">
              Explore every footwear category on Procur — sourced directly from verified manufacturers at carton prices.
            </p>
          </div>
        </div>

        {/* Category grid */}
        <div className="container py-10 md:py-14">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 md:gap-6">
            {CATEGORIES.map((c, i) => (
              <CategoryCard key={c.slug} category={c} index={i} href={`/categories/${c.slug}`} />
            ))}
          </div>

          {/* CTA */}
          <div className="mt-12 rounded-3xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-8 md:p-10 text-center">
            <h2 className="text-xl md:text-2xl font-extrabold">Can&apos;t find what you need?</h2>
            <p className="mt-2 text-blue-100 text-sm md:text-base max-w-xl mx-auto">
              Tell us the product you&apos;re looking for and our sourcing team will find matching verified manufacturers within 24 hours.
            </p>
            <Button asChild className="mt-5 rounded-xl bg-white text-blue-700 hover:bg-blue-50 font-bold">
              <Link href="/submit-requirement">Submit your requirement <ArrowRight className="h-4 w-4 ml-1" /></Link>
            </Button>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
