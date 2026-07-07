'use client'

import { Inbox } from 'lucide-react'

export default function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', description, cta }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
      <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-50 grid place-items-center">
        <Icon className="h-6 w-6 text-slate-400" />
      </div>
      <div className="mt-4 font-semibold text-slate-900">{title}</div>
      {description && <p className="mt-1 text-sm text-slate-500 max-w-sm mx-auto">{description}</p>}
      {cta && <div className="mt-4">{cta}</div>}
    </div>
  )
}
