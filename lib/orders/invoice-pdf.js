/**
 * Invoice PDF generator using pdfkit.
 * Produces a professional GST tax-invoice PDF from an order document.
 *
 * Returns a Buffer that the API route can stream back with the correct
 * Content-Disposition header for browser download.
 */
import PDFDocument from 'pdfkit'

const SELLER = {
  name: 'Procur Retail Pvt Ltd',
  address: 'Plot 42, MG Road, Bengaluru, Karnataka - 560001',
  gstin: '29AAACP1234R1ZP',
  email: 'invoices@procur.in',
  phone: '+91 80 4000 0000',
}

const fmtCurrency = (n) => 'Rs.' + Number(n || 0).toLocaleString('en-IN')

export function generateInvoicePdf(order) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: 'A4', margin: 40, info: {
        Title: `Invoice ${order.orderNumber}`,
        Author: SELLER.name,
        Subject: `Tax Invoice for order ${order.orderNumber}`,
      }})
      const chunks = []
      doc.on('data', (c) => chunks.push(c))
      doc.on('end', () => resolve(Buffer.concat(chunks)))
      doc.on('error', reject)

      /* ---- Header ---- */
      doc.rect(0, 0, doc.page.width, 90).fill('#1e40af')
      doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(22).text('PROCUR', 40, 30)
      doc.font('Helvetica').fontSize(9).text('B2B Footwear Marketplace', 40, 58)
      doc.font('Helvetica-Bold').fontSize(18).text('TAX INVOICE', 40, 30, { align: 'right', width: doc.page.width - 80 })
      doc.font('Helvetica').fontSize(9).text(order.orderNumber, 40, 58, { align: 'right', width: doc.page.width - 80 })
      doc.fillColor('#000')

      /* ---- Meta row ---- */
      const metaY = 110
      doc.fontSize(9).fillColor('#64748b').font('Helvetica-Bold')
      doc.text('Invoice Number', 40, metaY)
      doc.text('Order Date', 220, metaY)
      doc.text('Payment', 380, metaY)
      doc.fillColor('#000').font('Helvetica').fontSize(10)
      doc.text(`INV-${order.orderNumber.replace(/^ORD-/, '')}`, 40, metaY + 12)
      doc.text(new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }), 220, metaY + 12)
      doc.text('Cash on Delivery', 380, metaY + 12)

      /* ---- Seller / Bill To ---- */
      const boxY = 160
      const boxW = (doc.page.width - 90) / 2
      const boxH = 120
      section(doc, 40, boxY, boxW, boxH, 'SOLD BY (SELLER)', [
        SELLER.name,
        SELLER.address,
        `GSTIN: ${SELLER.gstin}`,
        `${SELLER.email}  ·  ${SELLER.phone}`,
      ])
      const a = order.address
      const fullAddress = [
        a.address,
        a.landmark ? `near ${a.landmark}` : null,
        `${a.city}, ${a.state} - ${a.pincode}`,
      ].filter(Boolean).join(', ')
      section(doc, 40 + boxW + 10, boxY, boxW, boxH, 'BILLED / SHIPPED TO', [
        a.fullName,
        fullAddress,
        `+91 ${a.mobile}  ·  ${a.email}`,
      ])

      /* ---- Items table ---- */
      const tableY = boxY + boxH + 15
      doc.rect(40, tableY, doc.page.width - 80, 22).fill('#f1f5f9')
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9)
      doc.text('#', 48, tableY + 7)
      doc.text('SKU', 68, tableY + 7)
      doc.text('Item description', 140, tableY + 7)
      doc.text('Qty', 360, tableY + 7, { width: 40, align: 'right' })
      doc.text('MRP', 410, tableY + 7, { width: 60, align: 'right' })
      doc.text('Total', 490, tableY + 7, { width: 65, align: 'right' })

      let y = tableY + 28
      doc.font('Helvetica').fontSize(9).fillColor('#0f172a')
      order.items.forEach((it, i) => {
        const lineTotal = it.mrp * it.quantity
        doc.text(String(i + 1), 48, y)
        doc.text(it.sku, 68, y)
        const spec = [it.color, it.size].filter(Boolean).join(' · ')
        doc.text(it.name, 140, y, { width: 210 })
        if (spec) doc.fontSize(8).fillColor('#64748b').text(spec, 140, y + 11).fillColor('#0f172a').fontSize(9)
        doc.text(String(it.quantity), 360, y, { width: 40, align: 'right' })
        doc.text(fmtCurrency(it.mrp), 410, y, { width: 60, align: 'right' })
        doc.text(fmtCurrency(lineTotal), 490, y, { width: 65, align: 'right' })
        y += spec ? 26 : 18
        doc.moveTo(40, y - 4).lineTo(doc.page.width - 40, y - 4).lineWidth(0.5).strokeColor('#e2e8f0').stroke()
      })

      /* ---- Totals ---- */
      y += 10
      const totalsX = doc.page.width - 240
      doc.font('Helvetica').fontSize(10)
      totalRow(doc, totalsX, y, 'Subtotal', fmtCurrency(order.totals.subtotal));  y += 16
      totalRow(doc, totalsX, y, 'CGST (9%)', fmtCurrency(Math.round(order.totals.gst / 2)));  y += 16
      totalRow(doc, totalsX, y, 'SGST (9%)', fmtCurrency(order.totals.gst - Math.round(order.totals.gst / 2)));  y += 16
      totalRow(doc, totalsX, y, 'Platform Fee', fmtCurrency(order.totals.platformFee || 0));  y += 16
      totalRow(doc, totalsX, y, 'Handling Fee', fmtCurrency(order.totals.handlingFee || 0));  y += 16
      totalRow(doc, totalsX, y, 'Shipping', 'FREE');  y += 20
      doc.moveTo(totalsX, y - 6).lineTo(doc.page.width - 40, y - 6).lineWidth(1).strokeColor('#0f172a').stroke()
      doc.font('Helvetica-Bold').fontSize(13).fillColor('#0f172a')
      doc.text('Total (COD)', totalsX, y, { width: 100 })
      doc.text(fmtCurrency(order.totals.total), totalsX + 60, y, { width: 140, align: 'right' })

      /* ---- Footer note ---- */
      const footY = doc.page.height - 100
      doc.rect(40, footY, doc.page.width - 80, 60).fill('#f8fafc').strokeColor('#e2e8f0').lineWidth(1).stroke()
      doc.fillColor('#0f172a').font('Helvetica-Bold').fontSize(9).text('Payment Terms', 50, footY + 10)
      doc.font('Helvetica').fontSize(8.5).fillColor('#334155')
        .text(`Amount payable in cash on delivery: ${fmtCurrency(order.totals.total)}. Please carry the exact change if possible.`, 50, footY + 24, { width: doc.page.width - 100 })
      doc.text('This is a computer-generated invoice and does not require a signature.', 50, footY + 46, { width: doc.page.width - 100 })

      doc.end()
    } catch (err) {
      reject(err)
    }
  })
}

function section(doc, x, y, w, h, title, lines) {
  doc.rect(x, y, w, h).lineWidth(1).strokeColor('#e2e8f0').stroke()

  // Title
  doc.fillColor('#64748b').font('Helvetica-Bold').fontSize(8)
  doc.text(title, x + 10, y + 8, { width: w - 20 })

  // Body lines — measure real height of each so wrapped lines don't overlap.
  const innerW = w - 20
  const contentX = x + 10
  const contentTop = y + 22
  let ly = contentTop

  doc.fillColor('#0f172a').fontSize(9)
  lines.forEach((line, i) => {
    if (i === 0) doc.font('Helvetica-Bold')
    else doc.font('Helvetica')
    const text = String(line ?? '')
    const linesTaken = Math.max(1, Math.ceil(doc.heightOfString(text, { width: innerW, lineGap: 1 }) / 11))
    doc.text(text, contentX, ly, { width: innerW, lineGap: 1 })
    ly += linesTaken * 12 + 2
  })
}

function totalRow(doc, x, y, label, value) {
  doc.fillColor('#64748b').font('Helvetica').fontSize(10).text(label, x, y, { width: 120 })
  doc.fillColor('#0f172a').font('Helvetica-Bold').text(value, x + 60, y, { width: 140, align: 'right' })
}
