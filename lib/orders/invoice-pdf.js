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
  brand:      '#1e40af',   // deep blue
  brandLight: '#3b82f6',
  ink:        '#0f172a',
  muted:      '#64748b',
  line:       '#e2e8f0',
  card:       '#f8fafc',
  accent:     '#10b981',   // green for payable / positive amounts
  pill:       '#dbeafe',
}

const LOGO_PATH = path.join(process.cwd(), 'public', 'procur-logo.png')
let LOGO_BUFFER = null
try { LOGO_BUFFER = fs.existsSync(LOGO_PATH) ? fs.readFileSync(LOGO_PATH) : null } catch { LOGO_BUFFER = null }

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
      // Brand-blue band
      doc.rect(0, 0, PAGE_W, 96).fill(COLORS.brand)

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
      doc.font('Helvetica').fontSize(9).fillColor('#dbeafe')
        .text('B2B Footwear Marketplace · powered by Oneoto India', MARGIN + 66, 54)

      // Right-side: TAX INVOICE title + order number
      doc.font('Helvetica-Bold').fontSize(18).fillColor('#ffffff')
        .text('TAX INVOICE', 0, 28, { align: 'right', width: PAGE_W - MARGIN })
      doc.font('Helvetica').fontSize(10).fillColor('#dbeafe')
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
      const totalsX  = PAGE_W - MARGIN - 240

      doc.font('Helvetica').fontSize(10)
      totalRow(doc, totalsX, y, 'Subtotal',     fmt(totals.subtotal || 0));                 y += 16
      totalRow(doc, totalsX, y, 'CGST (9%)',    fmt(cgst));                                 y += 16
      totalRow(doc, totalsX, y, 'SGST (9%)',    fmt(sgst));                                 y += 16
      totalRow(doc, totalsX, y, 'Platform Fee', fmt(totals.platformFee || 0));              y += 16
      totalRow(doc, totalsX, y, 'Handling Fee', fmt(totals.handlingFee || 0));              y += 16
      totalRow(doc, totalsX, y, 'Shipping',     'FREE');                                    y += 22

      // "Payable" highlight card
      doc.roundedRect(totalsX - 4, y - 8, 244, 34, 6).fill(COLORS.brand)
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(11)
        .text(order.paymentMethod === 'prepaid' ? 'TOTAL PAID' : 'PAYABLE ON DELIVERY',
               totalsX + 4, y, { width: 150 })
      doc.fontSize(14).text(fmt(totals.total || 0), totalsX + 90, y - 3, { width: 146, align: 'right' })
      y += 40

      /* -------------------------- FOOTER ------------------------------ */
      const footY = doc.page.height - 120
      doc.roundedRect(MARGIN, footY, PAGE_W - MARGIN * 2, 78, 8).fill(COLORS.card)
      doc.fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(10)
        .text('Payment Terms & Notes', MARGIN + 14, footY + 12)
      doc.font('Helvetica').fontSize(9).fillColor(COLORS.muted)
        .text(order.paymentMethod === 'prepaid'
          ? `This order has been paid in full online. Total amount: ${fmt(totals.total || 0)}.`
          : `Amount payable in cash on delivery: ${fmt(totals.total || 0)}. Please keep the exact change ready.`,
          MARGIN + 14, footY + 30, { width: PAGE_W - MARGIN * 2 - 28 })
        .text('This is a computer-generated invoice and does not require a signature.',
          MARGIN + 14, footY + 46, { width: PAGE_W - MARGIN * 2 - 28 })
        .fillColor(COLORS.ink).font('Helvetica-Bold').fontSize(8)
        .text(`Issued by ${SELLER.name} · ${SELLER.email} · ${SELLER.phone}`,
          MARGIN + 14, footY + 62, { width: PAGE_W - MARGIN * 2 - 28 })

      doc.end()
    } catch (err) {
      reject(err)
    }
  })
}

/* ------------------------------ helpers -------------------------------- */

function section(doc, x, y, w, h, title, lines) {
  // Card with a colored bar on the left for visual distinction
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

function totalRow(doc, x, y, label, value) {
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(10).text(label, x, y, { width: 120 })
  doc.fillColor(COLORS.ink).font('Helvetica-Bold').text(value, x + 60, y, { width: 180, align: 'right' })
}
