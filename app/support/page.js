import Header from '@/components/nav/Header'
import Footer from '@/components/nav/Footer'
import SupportClient from './SupportClient'

export const metadata = {
  title: 'Support — Procur',
  description: 'Get help with your Procur account, orders, storefront, and payments. Answers to common questions plus a direct contact form.',
}

export default function SupportPage() {
  return (
    <>
      <Header />
      <SupportClient />
      <Footer />
    </>
  )
}
