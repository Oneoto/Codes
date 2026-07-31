'use client'

/**
 * PosterClient
 * ------------
 * Beautiful A4-portrait QR poster. Print via CSS @media print. Also supports
 * downloading a PNG snapshot for sending on WhatsApp / printing at a copy shop.
 */
import { useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Printer, Download, ArrowLeft, Sparkles, Copy, CheckCircle2, Loader2, ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

export default function PosterClient({ seller, publicUrl, qrDataUrl }) {
  const posterRef = useRef(null)
  const [copied, setCopied] = useState(false)
  const [downloading, setDownloading] = useState(false)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(publicUrl)
      setCopied(true); setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  async function downloadPng() {
    if (!posterRef.current || downloading) return
    setDownloading(true)
    try {
      // Import html-to-image lazily so it never ships in the initial bundle.
      const { toPng } = await import('html-to-image')
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 3,
        backgroundColor: '#ffffff',
      })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `procur-storefront-${seller.slug || 'poster'}.png`
      document.body.appendChild(a); a.click(); a.remove()
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('PNG export failed', e)
    } finally { setDownloading(false) }
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      {/* Toolbar — hidden when printing */}
      <div className="print:hidden sticky top-0 z-40 backdrop-blur-xl bg-white/90 border-b border-slate-200">
        <div className="container flex items-center justify-between h-14">
          <Button asChild variant="ghost" size="sm" className="rounded-xl">
            <Link href="/seller/dashboard">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <Button onClick={copyLink} variant="outline" size="sm" className="rounded-xl">
              {copied ? <><CheckCircle2 className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> Copied</> : <><Copy className="h-3.5 w-3.5 mr-1.5" /> Copy link</>}
            </Button>
            <Button onClick={downloadPng} disabled={downloading} variant="outline" size="sm" className="rounded-xl">
              {downloading ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Preparing…</> : <><Download className="h-3.5 w-3.5 mr-1.5" /> Download PNG</>}
            </Button>
            <Button onClick={() => window.print()} size="sm" className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white">
              <Printer className="h-3.5 w-3.5 mr-1.5" /> Print Poster
            </Button>
          </div>
        </div>
      </div>

      {/* Preview canvas */}
      <div className="container py-6 md:py-10 grid place-items-center">
        <div
          ref={posterRef}
          className="poster-sheet bg-white shadow-2xl overflow-hidden"
        >
          {/* Header ribbon */}
          <div className="poster-ribbon">
            <div className="inline-flex items-center gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/procur-logo.png" alt="Procur" className="poster-logo-badge-img" />
              <span className="poster-brand">PROCUR</span>
            </div>
            {seller.verified && (
              <div className="poster-verified">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified Manufacturer
              </div>
            )}
          </div>

          {/* Business identity */}
          <div className="poster-identity">
            {seller.logoUrl ? (
              <div className="poster-logo-frame">
                <Image src={seller.logoUrl} alt={seller.name} width={140} height={140} unoptimized className="poster-logo-img" />
              </div>
            ) : (
              <div className="poster-logo-frame poster-logo-fallback">
                {seller.name.charAt(0).toUpperCase()}
              </div>
            )}
            <h1 className="poster-name">{seller.name}</h1>
            {seller.tagline && <p className="poster-tagline">{seller.tagline}</p>}
            <div className="poster-location">{seller.location}</div>
          </div>

          {/* QR + Scan block */}
          <div className="poster-scan-block">
            <div className="poster-scan-text">
              <div className="poster-scan-label">Scan to explore our catalogue</div>
              <div className="poster-scan-hint">Point your phone camera at the code</div>
              <ol className="poster-steps">
                <li><span>1</span> Scan the QR code</li>
                <li><span>2</span> Sign in or sign up (free)</li>
                <li><span>3</span> Place your order online</li>
              </ol>
            </div>
            <div className="poster-qr-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="QR code — scan to visit storefront" className="poster-qr" />
              <div className="poster-qr-corner poster-qr-corner-tl" />
              <div className="poster-qr-corner poster-qr-corner-tr" />
              <div className="poster-qr-corner poster-qr-corner-bl" />
              <div className="poster-qr-corner poster-qr-corner-br" />
            </div>
          </div>

          {/* URL bar */}
          <div className="poster-url">
            <div className="poster-url-label">Or visit</div>
            <div className="poster-url-value">{publicUrl.replace(/^https?:\/\//, '')}</div>
          </div>

          {/* Footer strip */}
          <div className="poster-footer">
            <div>Powered by <span className="poster-footer-brand">Procur</span> — India&apos;s B2B footwear marketplace</div>
            <div>procur.store</div>
          </div>
        </div>

        <p className="print:hidden mt-4 text-xs text-slate-500 max-w-md text-center">
          Print on A4 paper, or download the PNG and get it printed at any copy shop.
          The QR code stays scannable even at 5cm × 5cm size — perfect for visiting cards.
        </p>
      </div>

      {/* Poster styling: kept isolated so it doesn't leak into the dashboard shell. */}
      <style jsx global>{`
        .poster-sheet {
          width: 794px;              /* A4 @ 96dpi width */
          min-height: 1123px;        /* A4 @ 96dpi height */
          padding: 56px 56px 48px;
          display: flex;
          flex-direction: column;
          gap: 32px;
          font-family: Inter, ui-sans-serif, system-ui, sans-serif;
          color: #0f172a;
          border-radius: 16px;
          background:
            radial-gradient(1200px 400px at 50% -80px, rgba(37,99,235,0.10), transparent 60%),
            radial-gradient(700px 300px at 100% 100%, rgba(16,185,129,0.10), transparent 60%),
            #ffffff;
        }
        .poster-ribbon {
          display: flex; align-items: center; justify-content: space-between;
          padding-bottom: 16px;
          border-bottom: 1px solid #e2e8f0;
        }
        .poster-logo-badge {
          height: 36px; width: 36px;
          border-radius: 10px;
          background: linear-gradient(135deg, #2563eb, #10b981);
          color: white; display: grid; place-items: center;
        }
        .poster-logo-badge-img {
          height: 40px; width: 40px;
          object-fit: contain;
        }
        .poster-brand {
          font-weight: 800; font-size: 20px; letter-spacing: 0.04em;
        }
        .poster-verified {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 4px 10px;
          border-radius: 999px;
          background: #dcfce7; color: #166534;
          font-size: 11px; font-weight: 700;
        }
        .poster-identity {
          text-align: center; display: flex; flex-direction: column;
          align-items: center; gap: 12px; padding-top: 8px;
        }
        .poster-logo-frame {
          width: 120px; height: 120px;
          border-radius: 24px;
          background: white; border: 1px solid #e2e8f0;
          display: grid; place-items: center;
          overflow: hidden;
          box-shadow: 0 6px 16px rgba(15, 23, 42, 0.05);
        }
        .poster-logo-fallback {
          background: linear-gradient(135deg, #2563eb, #10b981);
          color: white; font-size: 56px; font-weight: 800;
        }
        .poster-logo-img { object-fit: contain; width: 100%; height: 100%; padding: 8px; }
        .poster-name {
          font-size: 44px; line-height: 1.05; font-weight: 800;
          letter-spacing: -0.02em; margin: 0;
        }
        .poster-tagline {
          margin: 0; font-size: 16px; color: #334155;
          max-width: 520px;
        }
        .poster-location {
          display: inline-flex; align-items: center;
          font-size: 13px; font-weight: 600; color: #64748b;
          padding: 4px 12px; border-radius: 999px;
          background: #f1f5f9;
        }

        /* QR + Scan block */
        .poster-scan-block {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 32px;
          align-items: center;
          padding: 24px;
          border-radius: 24px;
          background: linear-gradient(135deg, #0f172a, #1e293b);
          color: white;
        }
        .poster-scan-label {
          font-size: 22px; font-weight: 800;
          line-height: 1.2;
        }
        .poster-scan-hint {
          margin-top: 4px; font-size: 13px; color: #cbd5e1;
        }
        .poster-steps {
          margin: 18px 0 0; padding: 0; list-style: none;
          display: flex; flex-direction: column; gap: 8px;
        }
        .poster-steps li {
          display: inline-flex; align-items: center; gap: 10px;
          font-size: 14px; color: #e2e8f0; font-weight: 500;
        }
        .poster-steps li span {
          height: 24px; width: 24px; border-radius: 8px;
          background: rgba(255,255,255,0.12); display: grid; place-items: center;
          font-weight: 800; font-size: 12px;
        }
        .poster-qr-frame {
          position: relative;
          padding: 16px;
          border-radius: 20px;
          background: #ffffff;
          box-shadow: 0 12px 30px rgba(15, 23, 42, 0.25);
        }
        .poster-qr { display: block; width: 240px; height: 240px; }
        .poster-qr-corner {
          position: absolute; width: 24px; height: 24px;
          border: 3px solid #10b981;
          border-radius: 4px;
        }
        .poster-qr-corner-tl { top: 4px; left: 4px; border-right: none; border-bottom: none; }
        .poster-qr-corner-tr { top: 4px; right: 4px; border-left: none; border-bottom: none; }
        .poster-qr-corner-bl { bottom: 4px; left: 4px; border-right: none; border-top: none; }
        .poster-qr-corner-br { bottom: 4px; right: 4px; border-left: none; border-top: none; }

        .poster-url {
          padding: 14px 18px;
          border-radius: 14px;
          border: 1px dashed #94a3b8;
          background: #f8fafc;
          text-align: center;
        }
        .poster-url-label {
          font-size: 10px; font-weight: 700; letter-spacing: 0.14em;
          text-transform: uppercase; color: #64748b;
        }
        .poster-url-value {
          margin-top: 4px;
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 18px; font-weight: 700; color: #0f172a;
          word-break: break-all;
        }

        .poster-footer {
          margin-top: auto;
          padding-top: 16px;
          border-top: 1px solid #e2e8f0;
          font-size: 11px; color: #64748b;
          display: flex; align-items: center; justify-content: space-between;
        }
        .poster-footer-brand { color: #0f172a; font-weight: 700; }

        @media print {
          @page { size: A4 portrait; margin: 0; }
          html, body { background: white !important; }
          .poster-sheet {
            box-shadow: none !important;
            border-radius: 0 !important;
            width: 210mm !important;
            min-height: 297mm !important;
            padding: 20mm 18mm 18mm !important;
            page-break-after: always;
          }
        }
      `}</style>
    </div>
  )
}
