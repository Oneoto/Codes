'use client'

import ErrorState from '@/components/dashboard/ErrorState'

export default function Error({ error, reset }) {
  return (
    <div className="max-w-2xl mx-auto py-10">
      <ErrorState onRetry={reset} description={error?.message || 'We hit an unexpected error loading the dashboard.'} />
    </div>
  )
}
