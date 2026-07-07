'use client'

import { KPIWidgetSkeleton } from '@/components/dashboard/KPIWidget'

export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <div className="h-8 w-72 bg-slate-100 rounded-md animate-pulse" />
          <div className="mt-2 h-4 w-52 bg-slate-100 rounded animate-pulse" />
        </div>
        <div className="h-8 w-40 bg-slate-100 rounded-full animate-pulse" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => <KPIWidgetSkeleton key={i} />)}
      </div>
      <div className="h-40 rounded-3xl bg-slate-100 animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
        ))}
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-[2fr,1fr] gap-4">
        <div className="h-72 rounded-2xl bg-slate-100 animate-pulse" />
        <div className="h-72 rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    </div>
  )
}
