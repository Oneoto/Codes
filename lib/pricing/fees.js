/**
 * Central pricing / fees module.
 * ONE place to change platform fee, handling fee, or GST rate.
 * Used by cart hook (client), order service (server), promo preview endpoint
 * and PDF invoice.
 *
 * Discount handling:
 *  - `computeTotals(items)` returns totals with `discount: 0`.
 *  - `computeTotals(items, { discount })` applies a flat rupee discount on
 *    the FINAL payable (after GST + fees). This matches how Indian
 *    marketplaces render "coupon credit" style discounts on the payment
 *    screen. Total is clamped to zero (never negative).
 */

export const FEES = {
  PLATFORM_FEE: 49,   // Flat, per-order
  HANDLING_FEE: 9,    // Flat, per-order
  SHIPPING: 0,        // Free on every order
  GST_RATE: 0.18,     // 18%
}

export function computeTotals(items, opts = {}) {
  const list = Array.isArray(items) ? items : []
  const subtotal   = list.reduce((s, it) => s + Number(it.mrp || 0) * Number(it.quantity || 0), 0)
  const gst        = Math.round(subtotal * FEES.GST_RATE)
  const platformFee = list.length > 0 ? FEES.PLATFORM_FEE : 0
  const handlingFee = list.length > 0 ? FEES.HANDLING_FEE : 0
  const shipping   = FEES.SHIPPING
  const gross      = subtotal + gst + platformFee + handlingFee + shipping
  const discountReq = Math.max(0, Math.round(Number(opts.discount || 0)))
  const discount   = Math.min(discountReq, gross)   // cap discount at gross
  const total      = Math.max(0, gross - discount)
  const totalCount = list.reduce((s, it) => s + Number(it.quantity || 0), 0)
  return {
    subtotal,
    gst,
    platformFee,
    handlingFee,
    shipping,
    discount,
    total,
    totalCount,
  }
}
