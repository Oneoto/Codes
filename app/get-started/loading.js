'use client'

import { Loader2 } from 'lucide-react'

/**
 * Instant loading skeleton shown while Next.js compiles /get-started.
 * Mimics the shape of the real page so the click feels immediate.
 */
export default function Loading() {
  return (
    <div className="min-h-screen bg-white">
      {/* Header skeleton */}
      <header className="fixed top-0 inset-x-0 z-50 py-4">
        <div className="container">
          <div className="mx-auto flex items-center justify-between px-4 md:px-6 py-3">
            <div className="flex items-center gap-2">
              <div className="h-14 w-14 rounded-2xl bg-slate-100 animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="hidden sm:block h-9 w-32 rounded-lg bg-slate-100 animate-pulse" />
              <div className="h-9 w-20 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          </div>
        </div>
      </header>

      {/* Hero skeleton */}
      <section className="pt-28 md:pt-32 pb-8 text-center relative">
        <div className="absolute inset-0 pointer-events-none [background:radial-gradient(1000px_500px_at_50%_-10%,rgba(37,99,235,0.16),transparent_60%)]" />
        <div className="container relative">
          <div className="mx-auto h-7 w-40 rounded-full bg-blue-100 animate-pulse" />
          <div className="mt-5 mx-auto h-12 md:h-14 w-3/4 max-w-2xl rounded-2xl bg-slate-100 animate-pulse" />
          <div className="mt-3 mx-auto h-12 md:h-14 w-1/2 max-w-xl rounded-2xl bg-slate-100 animate-pulse" />
          <div className="mt-6 mx-auto h-5 w-3/5 max-w-lg rounded bg-slate-100 animate-pulse" />
          <div className="mt-2 mx-auto h-5 w-2/5 max-w-md rounded bg-slate-100 animate-pulse" />

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-8 w-32 rounded-full bg-slate-100 animate-pulse" />
            ))}
          </div>
        </div>
      </section>

      {/* Progress bar skeleton */}
      <div className="sticky top-[76px] z-40 bg-white/80 border-b border-slate-200">
        <div className="container py-4">
          <div className="flex items-center justify-between mb-2">
            <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
            <div className="h-3 w-16 bg-slate-100 rounded animate-pulse" />
          </div>
          <div className="h-2 rounded-full bg-slate-100 animate-pulse" />
        </div>
      </div>

      {/* Body skeleton with spinner */}
      <div className="container py-16">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto h-14 w-14 rounded-full bg-blue-50 grid place-items-center">
            <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
          </div>
          <p className="mt-4 text-sm text-slate-500 font-medium">Preparing your onboarding…</p>
        </div>

        <div className="mt-12 mx-auto max-w-4xl grid md:grid-cols-2 gap-5">
          <div className="h-64 rounded-3xl bg-slate-50 border border-slate-100 animate-pulse" />
          <div className="h-64 rounded-3xl bg-slate-50 border border-slate-100 animate-pulse" />
        </div>
      </div>
    </div>
  )
}
