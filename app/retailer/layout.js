import DashboardLayout from '@/components/dashboard/DashboardLayout'

export const metadata = { title: 'Dashboard · Procur' }

export default function RetailerLayout({ children }) {
  return <DashboardLayout role="retailer">{children}</DashboardLayout>
}
