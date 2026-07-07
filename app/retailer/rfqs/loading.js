export default function Loading() {
  return (
    <div className="space-y-6">
      <div>
        <div className="h-4 w-32 bg-slate-100 rounded animate-pulse" />
        <div className="mt-2 h-8 w-64 bg-slate-100 rounded animate-pulse" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-20 rounded-2xl bg-slate-100 animate-pulse" />
        ))}
      </div>
      <div className="h-10 bg-slate-100 rounded animate-pulse" />
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-100 animate-pulse" />
        ))}
      </div>
    </div>
  )
}
