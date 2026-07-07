'use client'

import { AlertCircle, RefreshCw, LifeBuoy } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function ErrorState({ onRetry, title = 'Something went wrong', description = 'We hit an unexpected error. Please try again in a moment.' }) {
  return (
    <div className="rounded-2xl border border-red-200 bg-red-50/40 p-8 text-center">
      <div className="mx-auto h-12 w-12 rounded-full bg-red-100 grid place-items-center">
        <AlertCircle className="h-6 w-6 text-red-600" />
      </div>
      <div className="mt-3 font-semibold text-slate-900">{title}</div>
      <p className="mt-1 text-sm text-slate-600 max-w-md mx-auto">{description}</p>
      <div className="mt-4 flex items-center justify-center gap-2">
        {onRetry && <Button onClick={onRetry} className="bg-blue-600 hover:bg-blue-700 rounded-xl"><RefreshCw className="h-4 w-4 mr-2" /> Retry</Button>}
        <Button variant="outline" className="rounded-xl"><LifeBuoy className="h-4 w-4 mr-2" /> Support</Button>
      </div>
    </div>
  )
}
