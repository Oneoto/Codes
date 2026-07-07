'use client'

import { ProductCardSkeleton } from '@/components/marketplace/ProductCard'

export default function Loading() {
  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <div className="h-8 w-72 bg-slate-100 rounded animate-pulse" />
          <div className="mt-2 h-4 w-96 bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
      <div className="h-12 rounded-2xl bg-slate-100 animate-pulse" />
      <div className="flex gap-5">
        <div className="hidden lg:block w-64 h-[600px] rounded-2xl bg-slate-100 animate-pulse shrink-0" />
        <div className="flex-1 space-y-4">
          <div className="h-14 rounded-2xl bg-slate-100 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        </div>
      </div>
    </div>
  )
}
