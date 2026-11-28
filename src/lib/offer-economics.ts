// Integer cent arithmetic; this simulator never changes a published price.
const MAX_CENTS = 10_000_000; // $100,000 per input; limits unsafe projections.
export function parseMoneyCents(text: string): number | null {
  const value = text.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(value)) return null;
  const [whole, decimals = ""] = value.split(".");
  const cents = Number(whole) * 100 + Number(decimals.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents <= MAX_CENTS ? cents : null;
}
export function formatCents(cents: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(cents / 100);
}
export function priceToCents(price: number): number | null {
  if (!Number.isFinite(price) || price <= 0 || price > MAX_CENTS / 100) return null;
  return Math.round((price + Number.EPSILON) * 100);
}
export type OfferEconomicsInput = {
  priceCents: number;
  costCents: number;
  targetCents: number;
  campaignCostCents: number;
  minimumMarginPercent: number;
};
export function analyzeOffer(input: OfferEconomicsInput) {
  const {
    priceCents: price,
    costCents: cost,
    targetCents: target,
    campaignCostCents: fixed,
    minimumMarginPercent: minimum,
  } = input;
  if (
    ![price, cost, target, fixed].every(
      (value) => Number.isSafeInteger(value) && value >= 0 && value <= MAX_CENTS,
    ) ||
    price <= 0 ||
    target <= 0 ||
    !Number.isInteger(minimum) ||
    minimum < 0 ||
    minimum > 95
  ) {
    throw new Error("Revisa precio, costos y meta. Usa hasta $100,000 y un margen entre 0 y 95%.");
  }
  const contributionCents = price - cost;
  const marginPercent = (contributionCents / price) * 100;
  // Ceiling is intentional: rounding down would fall below the requested margin.
  const floorPriceCents = Math.ceil((cost * 100) / (100 - minimum));
  const unitsNeeded =
    contributionCents > 0 ? Math.ceil((target + fixed) / contributionCents) : null;
  return {
    contributionCents,
    marginPercent,
    belowMinimumMargin: contributionCents * 100 < price * minimum,
    floorPriceCents,
    unitsNeeded,
    revenueAtGoalCents: unitsNeeded === null ? null : unitsNeeded * price,
    contributionAtGoalCents: unitsNeeded === null ? null : unitsNeeded * contributionCents - fixed,
    discountRoomCents: Math.max(0, price - floorPriceCents),
  };
}
