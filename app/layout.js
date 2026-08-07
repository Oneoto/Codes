import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export const metadata = {
  title: 'Procur — India\'s Smart B2B Marketplace for Footwear',
  description: 'Connect directly with verified footwear manufacturers, discover thousands of wholesale products, and place bulk orders with confidence.',
  openGraph: {
    title: 'Procur — India\'s Smart B2B Marketplace for Footwear',
    description: 'Connecting Footwear Manufacturers with Retailers.',
    type: 'website',
  },
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body
        className={`${inter.className} antialiased bg-white text-slate-900`}
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  )
}
