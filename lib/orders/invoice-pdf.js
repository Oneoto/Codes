/**
 * Invoice PDF generator using pdfkit — redesigned.
 *
 * Produces a professional GST tax-invoice PDF from an order document.
 * Highlights of this iteration:
 *   - Logo image (public/procur-logo.png) embedded in the header.
 *   - Registered business identity (Oneoto India) instead of the older
 *     placeholder ("Procur Retail Pvt Ltd").
 *   - Cleaner brand-blue header band, right-aligned invoice meta chip.
 *   - "PAYABLE" highlight box for the grand total so the buyer never
 *     misses the amount due.
 *   - Uses the Rupee symbol via the built-in DejaVu font is not
 *     available in pdfkit, so we keep the ASCII-safe "Rs." prefix.
 *
 * Returns a Buffer that the API route can stream back with the correct
 * Content-Disposition header for browser download.
 */
import PDFDocument from 'pdfkit'
import path from 'node:path'
import fs from 'node:fs'

const SELLER = {
  name: 'Oneoto India',
  address: 'Ardente Office One, Hoodi, Bengaluru, Karnataka - 560048',
  gstin: '29FRZPS87383ZL',
  email: 'D@procur.in',
  phone: '+91 8217066062',
  brand: 'Procur — B2B Footwear Marketplace',
}

const COLORS = {
  brand:      '#047857',   // emerald-700 — clearly green, professional
  brandLight: '#10b981',   // emerald-500
  ink:        '#0f172a',   // slate-900
  charcoal:   '#334155',   // slate-700 — neutral grey (not blue) for header
  muted:      '#64748b',
  line:       '#e2e8f0',
  card:       '#f8fafc',
  accent:     '#059669',   // emerald-600
  pill:       '#d1fae5',   // light emerald for tagline text
}

const LOGO_PATH = path.join(process.cwd(), 'public', 'procur-logo.png')
const SIGNATURE_PATH = path.join(process.cwd(), 'public', 'oneoto-signature.png')
let LOGO_BUFFER = null
let SIGNATURE_BUFFER = null
try { LOGO_BUFFER = fs.existsSync(LOGO_PATH) ? fs.readFileSync(LOGO_PATH) : null } catch { LOGO_BUFFER = null }
try { SIGNATURE_BUFFER = fs.existsSync(SIGNATURE_PATH) ? fs.readFileSync(SIGNATURE_PATH) : null } catch { SIGNATURE_BUFFER = null }

const fmt = (n) => 'Rs. ' + Number(n || 0).toLocaleString('en-IN')

export function generateInvoicePdf(order) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 40,
        info: {
          Title:   `Invoice ${order.orderNumber}`,
          Author:  SELLER.name,
          Subject: `Tax Invoice for order ${order.orderNumber}`,
          Creator: 'Procur',
        },
      })
      const chunks = []
      doc.on('data',  (c) => chunks.push(c))
      doc.on('end',   ()  => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)

      const PAGE_W = doc.page.width
      const MARGIN = 40

      /* -------------------------- HEADER BAND ------------------------- */
      // Charcoal band with a thin teal underline for a calmer, professional look
      doc.rect(0, 0, PAGE_W, 96).fill(COLORS.charcoal)
      doc.rect(0, 96, PAGE_W, 3).fill(COLORS.brand)

      // Logo (round white tile) — falls back to text if the file is missing.
      if (LOGO_BUFFER) {
        doc.roundedRect(MARGIN, 22, 52, 52, 10).fill('#ffffff')
        doc.image(LOGO_BUFFER, MARGIN + 6, 28, { fit: [40, 40] })
      } else {
        doc.roundedRect(MARGIN, 22, 52, 52, 10).fill('#ffffff')
        doc.fillColor(COLORS.brand).font('Helvetica-Bold').fontSize(22).text('P', MARGIN + 20, 32)
      }

      // Brand mark
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(20)
        .text('PROCUR', MARGIN + 66, 30)
      doc.font('Helvetica').fontSize(9).fillColor(COLORS.pill)
        .text('B2B Footwear Marketplace · powered by Oneoto India', MARGIN + 66, 54)

      // Right-side: TAX INVOICE title + order number
      doc.font('Helvetica-Bold').fontSize(18).fillColor('#ffffff')
        .text('TAX INVOICE', 0, 28, { align: 'right', width: PAGE_W - MARGIN })
      doc.font('Helvetica').fontSize(10).fillColor(COLORS.pill)
        .text(order.orderNumber, 0, 54, { align: 'right', width: PAGE_W - MARGIN })

      doc.fillColor(COLORS.ink)

      /* -------------------------- META STRIP -------------------------- */
      // A soft pill row just below the header
      const metaY = 116
      doc.roundedRect(MARGIN, metaY, PAGE_W - MARGIN * 2, 44, 8)
        .lineWidth(1).strokeColor(COLORS.line).stroke()

      const col = (PAGE_W - MARGIN * 2 - 30) / 3
      const items = [
        ['Invoice Number', `INV-${String(order.orderNumber).replace(/^ORD-/, '')}`],
        ['Order Date',
          new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })],
        ['Payment',
          (order.paymentMethod === 'prepaid' ? 'Prepaid (Online)' : 'Cash on Delivery')],
      ]
      items.forEach(([label, value], i) => {
        const x = MARGIN + 15 + i * col
        doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(8).text(label.toUpperCase(), x, metaY + 8, { characterSpacing: 0.5 })
        doc.fillColor(COLORS.ink).font('Helvetica').fontSize(10).text(String(value), x, metaY + 22)
      })

      /* --------------------- SELLER + BILLED TO ----------------------- */
      const boxY = metaY + 60
      const boxW = (PAGE_W - MARGIN * 2 - 12) / 2
      const boxH = 130

      section(doc, MARGIN, boxY, boxW, boxH, 'SOLD BY (SELLER)', [
        SELLER.name,
        SELLER.address,
        `GSTIN: ${SELLER.gstin}`,
        `${SELLER.email}  ·  ${SELLER.phone}`,
      ])

      const a = order.address || {}
      const fullAddress = [
        a.address,
        a.landmark ? `near ${a.landmark}` : null,
        `${a.city || ''}${a.state ? ', ' + a.state : ''}${a.pincode ? ' - ' + a.pincode : ''}`.replace(/^,\s*/, '').trim(),
      ].filter(Boolean).join(', ')
      section(doc, MARGIN + boxW + 12, boxY, boxW, boxH, 'BILLED / SHIPPED TO', [
        a.fullName || '—',
        fullAddress || '—',
        [a.mobile && `+91 ${a.mobile}`, a.email].filter(Boolean).join('  ·  ') || '—',
      ])

      /* --------------------------- ITEMS TABLE ------------------------- */
      const tableY = boxY + boxH + 20

      // Header row
      doc.roundedRect(MARGIN, tableY, PAGE_W - MARGIN * 2, 26, 4).fill(COLORS.brand)
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(9)
      doc.text('#',           MARGIN + 8,  tableY + 9)
      doc.text('SKU',         MARGIN + 30, tableY + 9)
      doc.text('Item',        MARGIN + 108, tableY + 9)
      doc.text('Qty',         MARGIN + 336, tableY + 9, { width: 40,  align: 'right' })
      doc.text('Unit (MRP)',  MARGIN + 386, tableY + 9, { width: 66,  align: 'right' })
      doc.text('Line Total',  MARGIN + 462, tableY + 9, { width: 66,  align: 'right' })

      // Rows
      let y = tableY + 34
      doc.fillColor(COLORS.ink).font('Helvetica').fontSize(9)
      ;(order.items || []).forEach((it, i) => {
        const qty       = Number(it.quantity || 0)
        const unit      = Number(it.mrp || 0)
        const lineTotal = qty * unit
        const spec      = [it.color, it.size].filter(Boolean).join(' · ')

        // Row band (subtle zebra)
        if (i % 2 === 0) {
          doc.rect(MARGIN, y - 4, PAGE_W - MARGIN * 2, spec ? 30 : 22).fill(COLORS.card)
          doc.fillColor(COLORS.ink)
        }

        doc.font('Helvetica').fontSize(9)
        doc.text(String(i + 1),   MARGIN + 8,   y, { width: 20 })
        doc.font('Helvetica-Bold').text(it.sku || '—', MARGIN + 30, y, { width: 76 })
        doc.font('Helvetica').text(it.name || '—',     MARGIN + 108, y, { width: 220 })
        if (spec) {
          doc.fontSize(8).fillColor(COLORS.muted)
            .text(spec, MARGIN + 108, y + 12, { width: 220 })
            .fontSize(9).fillColor(COLORS.ink)
        }
        doc.text(String(qty),           MARGIN + 336, y, { width: 40, align: 'right' })
        doc.text(fmt(unit),             MARGIN + 386, y, { width: 66, align: 'right' })
        doc.font('Helvetica-Bold').text(fmt(lineTotal), MARGIN + 462, y, { width: 66, align: 'right' })
        doc.font('Helvetica')

        y += spec ? 30 : 22
        doc.moveTo(MARGIN, y - 2).lineTo(PAGE_W - MARGIN, y - 2).lineWidth(0.5).strokeColor(COLORS.line).stroke()
      })

      /* --------------------------- TOTALS ----------------------------- */
      y += 14
      const totals   = order.totals || {}
      const gst      = Number(totals.gst || 0)
      const cgst     = Math.round(gst / 2)
      const sgst     = gst - cgst
      // Totals block: label column (left) + amount column (right)
      const TOTALS_W  = 260
      const totalsX   = PAGE_W - MARGIN - TOTALS_W

      doc.font('Helvetica').fontSize(10)
      totalRow(doc, totalsX, y, TOTALS_W, 'Subtotal',     fmt(totals.subtotal || 0));                 y += 18
      totalRow(doc, totalsX, y, TOTALS_W, 'CGST (9%)',    fmt(cgst));                                 y += 18
      totalRow(doc, totalsX, y, TOTALS_W, 'SGST (9%)',    fmt(sgst));                                 y += 18
      totalRow(doc, totalsX, y, TOTALS_W, 'Platform Fee', fmt(totals.platformFee || 0));              y += 18
      totalRow(doc, totalsX, y, TOTALS_W, 'Handling Fee', fmt(totals.handlingFee || 0));              y += 18
      totalRow(doc, totalsX, y, TOTALS_W, 'Shipping',     'FREE');                                    y += 24

      // "Payable" highlight card — with proper padding so label and amount don't collide
      const payableH = 40
      doc.roundedRect(totalsX, y - 6, TOTALS_W, payableH, 8).fill(COLORS.brand)
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10)
        .text(order.paymentMethod === 'prepaid' ? 'TOTAL PAID' : 'PAYABLE ON DELIVERY',
              totalsX + 14, y + 4, { width: 150, characterSpacing: 0.5 })
      doc.fontSize(15)
        .text(fmt(totals.total || 0), totalsX + 14, y + 4, { width: TOTALS_W - 28, align: 'right' })
      y += payableH + 4

      /* --------------- SIGNATURE (bottom-right, above footer) --------- */
      const sigW = 170
      const sigH = 80
      const sigX = PAGE_W - MARGIN - sigW
      const sigY = doc.page.height - 220
      if (SIGNATURE_BUFFER) {
        // The signature image contains "For Oneoto India" + a handwritten
        // signature + "Proprietor".  We display it as-is with a hairline
        // underline instead of adding extra labels.
        doc.image(SIGNATURE_BUFFER, sigX, sigY, { fit: [sigW, sigH], align: 'right' })
        doc.moveTo(sigX, sigY + sigH + 4)
          .lineTo(sigX + sigW, sigY + sigH + 4)
          .lineWidth(0.5).strokeColor(COLORS.line).stroke()
        doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8)
          .text('Authorised Signatory', sigX, sigY + sigH + 8, { width: sigW, align: 'center' })
      } else {
        // Text fallback if the signature file is missing
        doc.moveTo(sigX, sigY + 50).lineTo(sigX + sigW, sigY + 50)
          .lineWidth(0.5).strokeColor(COLORS.muted).stroke()
        doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(10)
          .text('For Oneoto India', sigX, sigY + 56, { width: sigW, align: 'center' })
        doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8)
          .text('Authorised Signatory', sigX, sigY + 70, { width: sigW, align: 'center' })
      }

      /* -------------------------- FOOTER ------------------------------ */
      const footY = doc.page.height - 110
      doc.roundedRect(MARGIN, footY, PAGE_W - MARGIN * 2, 78, 8).fill(COLORS.card)
      // Thin teal accent stripe on the left
      doc.rect(MARGIN, footY + 8, 3, 62).fill(COLORS.brand)

      doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(10)
        .text('Payment Terms & Notes', MARGIN + 16, footY + 12)
      doc.font('Helvetica').fontSize(9).fillColor(COLORS.muted)
        .text(order.paymentMethod === 'prepaid'
          ? `This order has been paid in full online. Total amount: ${fmt(totals.total || 0)}.`
          : `Amount payable in cash on delivery: ${fmt(totals.total || 0)}. Please keep the exact change ready.`,
          MARGIN + 16, footY + 28, { width: PAGE_W - MARGIN * 2 - 28 })
      doc.text('This is a computer-generated invoice and does not require a signature.',
          MARGIN + 16, footY + 44, { width: PAGE_W - MARGIN * 2 - 28 })
      doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(8)
        .text(`Issued by ${SELLER.name}  ·  ${SELLER.email}  ·  ${SELLER.phone}`,
          MARGIN + 16, footY + 60, { width: PAGE_W - MARGIN * 2 - 28 })

      doc.end()
    } catch (err) {
      reject(err)
    }
  })
}

/* ------------------------------ helpers -------------------------------- */

function section(doc, x, y, w, h, title, lines) {
  // Card with a teal bar on the left for visual distinction
  doc.roundedRect(x, y, w, h, 6).lineWidth(1).strokeColor(COLORS.line).stroke()
  doc.rect(x, y + 6, 3, h - 12).fill(COLORS.brand)

  // Section title
  doc.fillColor(COLORS.muted).font('Helvetica-Bold').fontSize(8)
    .text(title, x + 12, y + 10, { width: w - 24, characterSpacing: 0.5 })

  const innerW    = w - 24
  const contentX  = x + 12
  const contentTop = y + 26
  let ly = contentTop

  lines.forEach((line, i) => {
    if (i === 0) doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(11)
    else doc.fillColor(COLORS.ink).font('Helvetica').fontSize(9)
    const text = String(line ?? '—')
    const lineHeight = i === 0 ? 14 : 12
    const rowHeight  = Math.max(lineHeight, Math.ceil(doc.heightOfString(text, { width: innerW, lineGap: 2 })))
    doc.text(text, contentX, ly, { width: innerW, lineGap: 2 })
    ly += rowHeight + (i === 0 ? 4 : 2)
  })
}

function totalRow(doc, x, y, blockW, label, value) {
  const labelW = Math.floor(blockW * 0.55)
  const valueX = x + labelW
  const valueW = blockW - labelW
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(10).text(label, x, y, { width: labelW })
  doc.fillColor(COLORS.ink).font('Helvetica-Bold').text(value, valueX, y, { width: valueW, align: 'right' })
}
