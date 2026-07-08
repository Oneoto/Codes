/**
 * Central pricing / fees module.
 * ONE place to change platform fee, handling fee, or GST rate.
 * Used by cart hook (client), order service (server) and PDF invoice.
 */

export const FEES = {
  PLATFORM_FEE: 49,   // Flat, per-order
  HANDLING_FEE: 9,    // Flat, per-order
  SHIPPING: 0,        // Free on every order
  GST_RATE: 0.18,     // 18%
}

export function computeTotals(items) {
  const list = Array.isArray(items) ? items : []
  const subtotal   = list.reduce((s, it) => s + Number(it.mrp || 0) * Number(it.quantity || 0), 0)
  const gst        = Math.round(subtotal * FEES.GST_RATE)
  const platformFee = list.length > 0 ? FEES.PLATFORM_FEE : 0
  const handlingFee = list.length > 0 ? FEES.HANDLING_FEE : 0
  const shipping   = FEES.SHIPPING
  const total      = subtotal + gst + platformFee + handlingFee + shipping
  const totalCount = list.reduce((s, it) => s + Number(it.quantity || 0), 0)
  return {
    subtotal,
    gst,
    platformFee,
    handlingFee,
    shipping,
    total,
    totalCount,
  }
}
