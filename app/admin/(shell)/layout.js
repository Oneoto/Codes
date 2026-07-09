import DashboardLayout from '@/components/dashboard/DashboardLayout'

export default function AdminShellLayout({ children }) {
  return <DashboardLayout role="admin">{children}</DashboardLayout>
}
