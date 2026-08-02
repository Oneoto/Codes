'use client'

/**
 * PosterClient — redesigned
 * -------------------------
 * A4-portrait storefront poster with a modern, eye-catching UI.
 *
 * Visual language:
 *   • Bright gradient top ribbon in the Procur brand (orange → pink) with a
 *     large logo + wordmark and a right-side "Verified Manufacturer" chip.
 *   • Oversized seller identity card with a gradient logo frame.
 *   • Dark hero panel with a bold "SCAN ME" CTA, animated arrow, brand-orange
 *     QR corner markers, and step-by-step onboarding list.
 *   • Contact strip: Procur phone + storefront URL + seller location, so the
 *     poster is useful even without scanning.
 *   • Signature footer with Procur logo, tagline, phone, and website.
 *
 * Also supports Print (via @media print) and PNG download (via html-to-image).
 */
import { useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Printer, Download, ArrowLeft, Copy, CheckCircle2, Loader2, ShieldCheck,
  PhoneCall, Globe2, MapPin, Smartphone, MoveRight,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Central contact block — update once, propagates everywhere on the poster. */
const PROCUR_PHONE_DISPLAY = '+91 99866 57411'
const PROCUR_PHONE_TEL     = '+919986657411'
const PROCUR_WEB           = 'procur.store'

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
            <Button onClick={() => window.print()} size="sm" className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white">
              <Printer className="h-3.5 w-3.5 mr-1.5" /> Print Poster
            </Button>
          </div>
        </div>
      </div>

      {/* Preview canvas */}
      <div className="container py-6 md:py-10 grid place-items-center">
        <div ref={posterRef} className="poster-sheet bg-white shadow-2xl overflow-hidden">
          {/* ============ TOP RIBBON (brand gradient) ============ */}
          <div className="poster-ribbon">
            <div className="poster-ribbon-inner">
              <div className="poster-brand-row">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/procur-logo.png" alt="Procur" className="poster-logo-badge-img" />
                <div>
                  <div className="poster-brand">PROCUR</div>
                  <div className="poster-brand-sub">India&rsquo;s B2B footwear marketplace</div>
                </div>
              </div>
              {seller.verified ? (
                <div className="poster-verified">
                  <ShieldCheck className="poster-icon-14" /> Verified Manufacturer
                </div>
              ) : (
                <div className="poster-verified poster-verified-neutral">
                  <ShieldCheck className="poster-icon-14" /> Listed Manufacturer
                </div>
              )}
            </div>
            {/* Decorative dot-grid on ribbon */}
            <div className="poster-ribbon-dots" aria-hidden />
          </div>

          {/* ============ SELLER IDENTITY ============ */}
          <div className="poster-identity">
            <div className="poster-logo-outer">
              {seller.logoUrl ? (
                <div className="poster-logo-frame">
                  <Image src={seller.logoUrl} alt={seller.name} width={160} height={160} unoptimized className="poster-logo-img" />
                </div>
              ) : (
                <div className="poster-logo-frame poster-logo-fallback">
                  {seller.name.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <h1 className="poster-name">{seller.name}</h1>
            {seller.tagline && <p className="poster-tagline">{seller.tagline}</p>}
            <div className="poster-location">
              <MapPin className="poster-icon-12" /> {seller.location}
            </div>
          </div>

          {/* ============ SCAN BLOCK ============ */}
          <div className="poster-scan-block">
            {/* Decorative gradient blobs */}
            <div className="poster-blob poster-blob-1" aria-hidden />
            <div className="poster-blob poster-blob-2" aria-hidden />

            <div className="poster-scan-text">
              <div className="poster-scan-eyebrow">
                <Smartphone className="poster-icon-14" /> Scan with any phone camera
              </div>
              <div className="poster-scan-label">
                Scan the QR to <span className="poster-scan-highlight">shop our catalogue</span>
              </div>
              <ol className="poster-steps">
                <li><span>1</span> Open your camera &amp; point at the code</li>
                <li><span>2</span> Sign up on Procur (free, takes 30 sec)</li>
                <li><span>3</span> Explore our range &amp; place orders online</li>
              </ol>
              <div className="poster-arrow">
                <MoveRight className="poster-icon-18" />
                <span>SCAN ME</span>
              </div>
            </div>

            <div className="poster-qr-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="QR code — scan to visit storefront" className="poster-qr" />
              <div className="poster-qr-corner poster-qr-corner-tl" />
              <div className="poster-qr-corner poster-qr-corner-tr" />
              <div className="poster-qr-corner poster-qr-corner-bl" />
              <div className="poster-qr-corner poster-qr-corner-br" />
              {/* Center logo watermark on QR */}
              <div className="poster-qr-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/procur-logo.png" alt="" />
              </div>
            </div>
          </div>

          {/* ============ CONTACT STRIP ============ */}
          <div className="poster-contact">
            <div className="poster-contact-item">
              <div className="poster-contact-icon poster-contact-icon-orange">
                <PhoneCall className="poster-icon-16" />
              </div>
              <div>
                <div className="poster-contact-label">Procur Support</div>
                <div className="poster-contact-value">{PROCUR_PHONE_DISPLAY}</div>
              </div>
            </div>
            <div className="poster-contact-item">
              <div className="poster-contact-icon poster-contact-icon-blue">
                <Globe2 className="poster-icon-16" />
              </div>
              <div>
                <div className="poster-contact-label">Or visit</div>
                <div className="poster-contact-value poster-contact-value-mono">
                  {publicUrl.replace(/^https?:\/\//, '')}
                </div>
              </div>
            </div>
          </div>

          {/* ============ SIGNATURE FOOTER ============ */}
          <div className="poster-footer">
            <div className="poster-footer-brand-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/procur-logo.png" alt="Procur" className="poster-footer-logo" />
              <div>
                <div className="poster-footer-brand">PROCUR</div>
                <div className="poster-footer-tag">Direct-from-factory footwear</div>
              </div>
            </div>
            <div className="poster-footer-meta">
              <div className="poster-footer-line"><PhoneCall className="poster-icon-12" /> {PROCUR_PHONE_DISPLAY}</div>
              <div className="poster-footer-line"><Globe2 className="poster-icon-12" /> {PROCUR_WEB}</div>
            </div>
          </div>
        </div>

        <p className="print:hidden mt-4 text-xs text-slate-500 max-w-md text-center">
          Print on A4 paper, or download the PNG and get it printed at any copy shop.
          The QR code stays scannable even at 5cm × 5cm — perfect for visiting cards.
        </p>
      </div>

      {/* Poster styling: kept isolated so it doesn't leak into the dashboard shell. */}
      <style jsx global>{`
        .poster-sheet {
          width: 794px;              /* A4 @ 96dpi width */
          min-height: 1123px;        /* A4 @ 96dpi height */
          padding: 0 0 40px;
          display: flex;
          flex-direction: column;
          font-family: Inter, ui-sans-serif, system-ui, sans-serif;
          color: #0f172a;
          border-radius: 20px;
          background:
            radial-gradient(1200px 500px at 50% 200px, rgba(249,115,22,0.10), transparent 60%),
            radial-gradient(700px 400px at 100% 100%, rgba(236,72,153,0.10), transparent 60%),
            #ffffff;
        }

        .poster-icon-12 { width: 12px; height: 12px; }
        .poster-icon-14 { width: 14px; height: 14px; }
        .poster-icon-16 { width: 16px; height: 16px; }
        .poster-icon-18 { width: 18px; height: 18px; }

        /* ---------- Ribbon ---------- */
        .poster-ribbon {
          position: relative;
          padding: 32px 56px 28px;
          background: linear-gradient(120deg, #f97316 0%, #ef4444 55%, #ec4899 100%);
          color: white;
          overflow: hidden;
        }
        .poster-ribbon-inner {
          position: relative; z-index: 1;
          display: flex; align-items: center; justify-content: space-between;
        }
        .poster-brand-row {
          display: flex; align-items: center; gap: 14px;
        }
        .poster-logo-badge-img {
          height: 52px; width: 52px;
          object-fit: contain;
          filter: drop-shadow(0 4px 8px rgba(0,0,0,0.15));
        }
        .poster-brand {
          font-weight: 900; font-size: 26px; letter-spacing: 0.06em; line-height: 1;
        }
        .poster-brand-sub {
          margin-top: 4px;
          font-size: 12px; opacity: 0.9; font-weight: 500;
          letter-spacing: 0.02em;
        }
        .poster-verified {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 8px 14px;
          border-radius: 999px;
          background: rgba(255,255,255,0.18);
          color: white;
          font-size: 12px; font-weight: 700;
          backdrop-filter: blur(4px);
          border: 1px solid rgba(255,255,255,0.35);
        }
        .poster-verified-neutral {
          background: rgba(255,255,255,0.10);
          border-color: rgba(255,255,255,0.20);
        }
        .poster-ribbon-dots {
          position: absolute; inset: 0;
          background-image: radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1px);
          background-size: 16px 16px;
          mask-image: linear-gradient(90deg, transparent 0%, black 40%, black 60%, transparent 100%);
          opacity: 0.4; pointer-events: none;
        }

        /* ---------- Identity ---------- */
        .poster-identity {
          text-align: center;
          display: flex; flex-direction: column; align-items: center;
          gap: 10px;
          padding: 32px 56px 8px;
        }
        .poster-logo-outer {
          padding: 5px;
          border-radius: 32px;
          background: linear-gradient(135deg, #f97316, #ec4899);
          box-shadow: 0 14px 40px -12px rgba(236,72,153,0.4);
        }
        .poster-logo-frame {
          width: 140px; height: 140px;
          border-radius: 28px;
          background: white;
          display: grid; place-items: center;
          overflow: hidden;
        }
        .poster-logo-fallback {
          background: linear-gradient(135deg, #f97316, #ec4899);
          color: white; font-size: 68px; font-weight: 900;
        }
        .poster-logo-img { object-fit: contain; width: 100%; height: 100%; padding: 10px; }
        .poster-name {
          margin: 8px 0 0;
          font-size: 48px; line-height: 1.05; font-weight: 900;
          letter-spacing: -0.025em;
          background: linear-gradient(135deg, #0f172a, #1e293b);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .poster-tagline {
          margin: 0; font-size: 17px; color: #475569;
          max-width: 520px; line-height: 1.4;
        }
        .poster-location {
          display: inline-flex; align-items: center; gap: 6px;
          font-size: 13px; font-weight: 700; color: #475569;
          padding: 6px 14px; border-radius: 999px;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
        }

        /* ---------- Scan block ---------- */
        .poster-scan-block {
          position: relative;
          margin: 20px 56px 0;
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 28px;
          align-items: center;
          padding: 32px 32px 32px 36px;
          border-radius: 28px;
          background: linear-gradient(135deg, #0f172a 0%, #1e293b 60%, #0f172a 100%);
          color: white;
          overflow: hidden;
        }
        .poster-blob {
          position: absolute; border-radius: 9999px;
          filter: blur(48px);
          pointer-events: none;
        }
        .poster-blob-1 {
          top: -60px; left: -60px;
          width: 220px; height: 220px;
          background: rgba(249,115,22,0.30);
        }
        .poster-blob-2 {
          bottom: -60px; right: -60px;
          width: 240px; height: 240px;
          background: rgba(236,72,153,0.25);
        }
        .poster-scan-text {
          position: relative; z-index: 1;
        }
        .poster-scan-eyebrow {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 6px 12px;
          border-radius: 999px;
          background: rgba(255,255,255,0.10);
          border: 1px solid rgba(255,255,255,0.15);
          font-size: 11px; font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          color: #fbbf24;
        }
        .poster-scan-label {
          margin-top: 12px;
          font-size: 32px; font-weight: 900;
          line-height: 1.1;
          letter-spacing: -0.02em;
        }
        .poster-scan-highlight {
          background: linear-gradient(135deg, #fb923c, #f472b6);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .poster-steps {
          margin: 20px 0 0; padding: 0; list-style: none;
          display: flex; flex-direction: column; gap: 10px;
        }
        .poster-steps li {
          display: inline-flex; align-items: center; gap: 12px;
          font-size: 14px; color: #e2e8f0; font-weight: 500;
        }
        .poster-steps li span {
          height: 26px; width: 26px; border-radius: 8px;
          background: linear-gradient(135deg, #f97316, #ec4899);
          display: grid; place-items: center;
          font-weight: 900; font-size: 12px; color: white;
          box-shadow: 0 4px 10px -2px rgba(249,115,22,0.5);
        }
        .poster-arrow {
          margin-top: 20px;
          display: inline-flex; align-items: center; gap: 8px;
          padding: 8px 16px;
          border-radius: 999px;
          background: linear-gradient(90deg, #f97316, #ec4899);
          font-size: 13px; font-weight: 900; letter-spacing: 0.15em;
          color: white;
          box-shadow: 0 8px 20px -6px rgba(236,72,153,0.5);
        }
        .poster-arrow svg { transform: translateX(0); animation: none; }

        /* QR frame */
        .poster-qr-frame {
          position: relative;
          padding: 20px;
          border-radius: 24px;
          background: #ffffff;
          box-shadow: 0 20px 40px -12px rgba(0,0,0,0.35), 0 0 0 4px rgba(255,255,255,0.08);
        }
        .poster-qr { display: block; width: 240px; height: 240px; }
        .poster-qr-corner {
          position: absolute; width: 26px; height: 26px;
          border: 4px solid #f97316;
          border-radius: 6px;
        }
        .poster-qr-corner-tl { top: 8px; left: 8px; border-right: none; border-bottom: none; }
        .poster-qr-corner-tr { top: 8px; right: 8px; border-left: none; border-bottom: none; }
        .poster-qr-corner-bl { bottom: 8px; left: 8px; border-right: none; border-top: none; }
        .poster-qr-corner-br { bottom: 8px; right: 8px; border-left: none; border-top: none; }
        .poster-qr-center {
          position: absolute; top: 50%; left: 50%;
          transform: translate(-50%, -50%);
          height: 44px; width: 44px;
          border-radius: 12px;
          background: white;
          box-shadow: 0 4px 12px rgba(15,23,42,0.15);
          display: grid; place-items: center;
          border: 3px solid white;
        }
        .poster-qr-center img { width: 32px; height: 32px; object-fit: contain; }

        /* ---------- Contact strip ---------- */
        .poster-contact {
          margin: 24px 56px 0;
          padding: 18px 22px;
          border-radius: 20px;
          background: white;
          border: 1px solid #e2e8f0;
          box-shadow: 0 8px 20px -12px rgba(15,23,42,0.10);
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        .poster-contact-item {
          display: flex; align-items: center; gap: 14px;
        }
        .poster-contact-icon {
          height: 44px; width: 44px;
          border-radius: 14px;
          display: grid; place-items: center;
          flex-shrink: 0;
        }
        .poster-contact-icon-orange {
          background: linear-gradient(135deg, #fed7aa, #fdba74);
          color: #ea580c;
          border: 1px solid #fdba74;
        }
        .poster-contact-icon-blue {
          background: linear-gradient(135deg, #dbeafe, #bfdbfe);
          color: #2563eb;
          border: 1px solid #bfdbfe;
        }
        .poster-contact-label {
          font-size: 10px; letter-spacing: 0.15em;
          text-transform: uppercase; color: #64748b;
          font-weight: 700;
        }
        .poster-contact-value {
          margin-top: 2px; font-size: 16px; font-weight: 800;
          color: #0f172a;
          word-break: break-all;
        }
        .poster-contact-value-mono {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 15px;
        }

        /* ---------- Signature footer ---------- */
        .poster-footer {
          margin: auto 56px 0;
          padding-top: 20px;
          border-top: 2px solid #f1f5f9;
          display: flex; align-items: center; justify-content: space-between;
          gap: 16px;
        }
        .poster-footer-brand-row {
          display: flex; align-items: center; gap: 12px;
        }
        .poster-footer-logo {
          height: 34px; width: 34px; object-fit: contain;
        }
        .poster-footer-brand {
          font-weight: 900; font-size: 16px; letter-spacing: 0.06em;
          color: #0f172a;
        }
        .poster-footer-tag {
          font-size: 11px; color: #64748b; font-weight: 600;
        }
        .poster-footer-meta {
          text-align: right;
          font-size: 12px; color: #475569;
          display: flex; flex-direction: column; gap: 4px;
        }
        .poster-footer-line {
          display: inline-flex; align-items: center; gap: 6px;
          justify-content: flex-end;
          font-weight: 600;
        }

        @media print {
          @page { size: A4 portrait; margin: 0; }
          html, body { background: white !important; }
          .poster-sheet {
            box-shadow: none !important;
            border-radius: 0 !important;
            width: 210mm !important;
            min-height: 297mm !important;
            padding: 0 0 12mm !important;
            page-break-after: always;
          }
          .poster-ribbon   { padding: 12mm 18mm 8mm !important; }
          .poster-identity { padding: 8mm 18mm 2mm !important; }
          .poster-scan-block { margin: 5mm 18mm 0 !important; }
          .poster-contact  { margin: 6mm 18mm 0 !important; }
          .poster-footer   { margin: auto 18mm 0 !important; }
        }
      `}</style>
    </div>
  )
}
