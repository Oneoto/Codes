/**
 * Procur Commission Engine
 * ------------------------
 * Universal source of truth for the platform's pricing model.
 *
 *   Manufacturer lists at   basePrice     (e.g. ₹100)
 *   Retailer sees / pays    retailerPrice = round(base × (1 + RETAILER_MARKUP_PCT/100))
 *                                          = round(₹100 × 1.20) = ₹120
 *   Manufacturer earns      payoutPrice   = round(base × (1 - PLATFORM_COMMISSION_PCT/100))
 *                                          = round(₹100 × 0.90) = ₹90
 *   Platform earns          retailerPrice − payoutPrice = ₹30/unit
 *
 * All monetary values are stored & displayed as integer rupees (round to nearest).
 * Callers MUST NOT hard-code the 20 % / 10 % literals anywhere else.
 */

export const COMMISSION = Object.freeze({
  RETAILER_MARKUP_PCT: 20,
  PLATFORM_COMMISSION_PCT: 10,
  // Weekly payout cadence: Friday.  0 = Sunday … 5 = Friday.
  PAYOUT_WEEKDAY: 5,
})

/** Round to the nearest integer (0.5 rounds up). */
export function inr(n) {
  return Math.round(Number(n) || 0)
}

/** Compute the price the retailer sees on the marketplace. */
export function retailerPriceOf(basePrice) {
  return inr((Number(basePrice) || 0) * (1 + COMMISSION.RETAILER_MARKUP_PCT / 100))
}

/** Compute what the manufacturer earns per unit after platform commission. */
export function payoutPriceOf(basePrice) {
  return inr((Number(basePrice) || 0) * (1 - COMMISSION.PLATFORM_COMMISSION_PCT / 100))
}

/** Commission earned by the platform on each unit (manufacturer's cut only). */
export function commissionOf(basePrice) {
  return inr((Number(basePrice) || 0) * (COMMISSION.PLATFORM_COMMISSION_PCT / 100))
}

/** Total platform earning per unit = retail markup + commission. */
export function platformEarningOf(basePrice) {
  return retailerPriceOf(basePrice) - payoutPriceOf(basePrice)
}

/**
 * Build a snapshot for one order line — safe to persist so future changes to
 * COMMISSION percentages never mutate historical orders/payouts.
 */
export function priceSnapshot(basePrice, quantity = 1) {
  const b = inr(basePrice)
  const q = Math.max(0, Number(quantity) || 0)
  const retail  = retailerPriceOf(b)
  const payout  = payoutPriceOf(b)
  const commis  = commissionOf(b)
  return {
    basePrice:      b,
    retailerPrice:  retail,
    payoutPrice:    payout,
    commission:     commis,
    markupPct:      COMMISSION.RETAILER_MARKUP_PCT,
    commissionPct: COMMISSION.PLATFORM_COMMISSION_PCT,
    quantity: q,
    retailerTotal:  retail * q,
    payoutTotal:    payout * q,
    commissionTotal: commis * q,
  }
}

/**
 * Given a payout weekday (Fri by default) and a reference date, return the
 * ISO date-strings for the current & next payout Fridays plus the ISO date of
 * the "cycle start" (Saturday of the previous week — everything delivered
 * between cycleStart 00:00 UTC and this Friday 23:59:59 UTC is included).
 */
export function currentPayoutCycle(now = new Date()) {
  const day = now.getUTCDay()
  // Next Friday (inclusive if today IS Friday).
  const daysUntilFri = (COMMISSION.PAYOUT_WEEKDAY - day + 7) % 7
  const nextFri = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  nextFri.setUTCDate(nextFri.getUTCDate() + daysUntilFri)
  // Cycle covers Sat 00:00 UTC before previous Fri up to this Fri 23:59:59 UTC.
  const cycleEnd = new Date(nextFri); cycleEnd.setUTCHours(23, 59, 59, 999)
  const cycleStart = new Date(nextFri); cycleStart.setUTCDate(cycleStart.getUTCDate() - 6); cycleStart.setUTCHours(0, 0, 0, 0)
  const prevFri = new Date(nextFri); prevFri.setUTCDate(prevFri.getUTCDate() - 7)
  return {
    cycleStart:  cycleStart.toISOString(),
    cycleEnd:    cycleEnd.toISOString(),
    payoutDate:  nextFri.toISOString().slice(0, 10),  // YYYY-MM-DD
    previousPayoutDate: prevFri.toISOString().slice(0, 10),
  }
}
