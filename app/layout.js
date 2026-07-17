import { Inter } from 'next/font/google'
import Script from 'next/script'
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
      <body className={`${inter.className} antialiased bg-white text-slate-900`}>
        {children}
        {/* ArtiBot chat widget — loads after page becomes interactive (does not block hydration) */}
        <Script id="artibot-loader" strategy="afterInteractive">
          {`
            !function(t,e){t.artibotApi={l:[],t:[],on:function(){this.l.push(arguments)},trigger:function(){this.t.push(arguments)}};var a=!1,i=e.createElement("script");i.async=!0,i.type="text/javascript",i.src="https://app.artibot.ai/loader.js",e.getElementsByTagName("head").item(0).appendChild(i),i.onreadystatechange=i.onload=function(){if(!(a||this.readyState&&"loaded"!=this.readyState&&"complete"!=this.readyState)){new window.ArtiBot({i:"c63f65e2-e2ea-46e6-9663-6c894b723e8a"});a=!0}}}(window,document);
          `}
        </Script>
      </body>
    </html>
  )
}
