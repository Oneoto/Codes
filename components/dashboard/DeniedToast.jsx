'use client'

/**
 * When middleware redirects a sub-admin away from a super-admin-only page,
 * it appends `?denied=1` to /admin/dashboard. This tiny client component
 * pops a toast so the user understands why they landed here instead of the
 * page they clicked. Kept as its own file so it can be dropped into any
 * admin route without polluting the dashboard.
 */
import { useEffect } from 'react'
import { useSearchParams, useRouter, usePathname } from 'next/navigation'
import { toast } from 'sonner'

export default function DeniedToast() {
  const params   = useSearchParams()
  const router   = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (params.get('denied') === '1') {
      toast.error('That section is reserved for the Super Admin.', {
        description: 'Ask your Super Admin if you need access.',
      })
      // Clean the URL so a refresh doesn't re-fire the toast.
      const next = new URLSearchParams(params.toString())
      next.delete('denied')
      router.replace(`${pathname}${next.toString() ? '?' + next.toString() : ''}`, { scroll: false })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return null
}
