import DashboardLayout from '@/components/dashboard/DashboardLayout'

export const metadata = { title: 'Procur — Manufacturer' }

export default function SellerLayout({ children }) {
  return <DashboardLayout role="seller">{children}</DashboardLayout>
}
