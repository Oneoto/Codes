import DashboardLayout from '@/components/dashboard/DashboardLayout'
import { Toaster } from '@/components/ui/sonner'
import DeniedToast from '@/components/dashboard/DeniedToast'
import { Suspense } from 'react'

export default function AdminShellLayout({ children }) {
  return (
    <>
      <DashboardLayout role="admin">{children}</DashboardLayout>
      <Toaster position="top-right" richColors closeButton />
      <Suspense fallback={null}><DeniedToast /></Suspense>
    </>
  )
}
