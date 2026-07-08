export default function Loading() {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="space-y-2">
        <div className="h-4 w-40 bg-slate-100 rounded animate-pulse" />
        <div className="h-8 w-64 bg-slate-100 rounded animate-pulse" />
      </div>
      <div className="grid lg:grid-cols-[1fr,320px] gap-6">
        <div className="h-[520px] rounded-2xl bg-slate-100 animate-pulse" />
        <div className="h-[380px] rounded-2xl bg-slate-100 animate-pulse" />
      </div>
    </div>
  )
}
