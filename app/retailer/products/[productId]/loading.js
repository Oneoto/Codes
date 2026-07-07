'use client'
export default function Loading() {
  return (
    <div className="space-y-6">
      <div className="h-4 w-96 bg-slate-100 rounded animate-pulse" />
      <div className="grid grid-cols-1 lg:grid-cols-[45%,55%] gap-6">
        <div className="space-y-3">
          <div className="aspect-square rounded-2xl bg-slate-100 animate-pulse" />
          <div className="grid grid-cols-6 gap-2">{Array.from({length:6}).map((_,i)=>(<div key={i} className="aspect-square bg-slate-100 rounded-xl animate-pulse" />))}</div>
        </div>
        <div className="space-y-4">
          <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
          <div className="h-8 w-3/4 bg-slate-100 rounded animate-pulse" />
          <div className="h-24 rounded-2xl bg-slate-100 animate-pulse" />
          <div className="h-16 rounded-2xl bg-slate-100 animate-pulse" />
          <div className="h-12 rounded-2xl bg-slate-100 animate-pulse" />
        </div>
      </div>
    </div>
  )
}
