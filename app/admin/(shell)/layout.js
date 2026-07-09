import DashboardLayout from '@/components/dashboard/DashboardLayout'
import { Toaster } from '@/components/ui/sonner'

export default function AdminShellLayout({ children }) {
  return (
    <>
      <DashboardLayout role="admin">{children}</DashboardLayout>
      <Toaster position="top-right" richColors closeButton />
    </>
  )
}
