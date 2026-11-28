import { describe, expect, it } from "vitest";
import { analyzeOffer, parseMoneyCents, priceToCents } from "../lib/offer-economics";
const base = {
  priceCents: 14900,
  costCents: 9000,
  targetCents: 50000,
  campaignCostCents: 0,
  minimumMarginPercent: 30,
};
describe("protege tu ganancia", () => {
  it("requires real input and rejects invalid or overly precise money", () => {
    for (const value of ["", "-1", "NaN", "Infinity", "1.005", "1,000.00", "100001"])
      expect(parseMoneyCents(value)).toBeNull();
    expect(parseMoneyCents("90,50")).toBe(9050);
    expect(parseMoneyCents("0")).toBe(0);
    expect(priceToCents(NaN)).toBeNull();
  });
  it("projects nine orders for a 500 peso goal at 59 pesos contribution", () => {
    expect(analyzeOffer(base)).toMatchObject({
      contributionCents: 5900,
      unitsNeeded: 9,
      revenueAtGoalCents: 134100,
      contributionAtGoalCents: 53100,
    });
  });
  it("includes campaign expenses before declaring the goal reached", () => {
    const result = analyzeOffer({ ...base, campaignCostCents: 10000 });
    expect(result.unitsNeeded).toBe(11);
    expect(result.contributionAtGoalCents).toBe(54900);
  });
  it("does not promise a reachable goal at zero or negative contribution", () => {
    expect(analyzeOffer({ ...base, costCents: 14900 }).unitsNeeded).toBeNull();
    expect(analyzeOffer({ ...base, costCents: 16000 })).toMatchObject({
      unitsNeeded: null,
      belowMinimumMargin: true,
      contributionCents: -1100,
    });
  });
  it("rounds the floor upward and distinguishes margin from markup", () => {
    const result = analyzeOffer(base);
    expect(result.floorPriceCents).toBe(12858);
    expect(result.marginPercent).toBeCloseTo(39.5973, 3);
    expect(result.discountRoomCents).toBe(2042);
    expect(analyzeOffer({ ...base, priceCents: 12857 }).belowMinimumMargin).toBe(true);
    expect(analyzeOffer({ ...base, priceCents: 12858 }).belowMinimumMargin).toBe(false);
  });
  it("enforces cents, finite bounds and valid targets", () => {
    for (const patch of [
      { priceCents: 0 },
      { costCents: -1 },
      { targetCents: 0 },
      { priceCents: 1.1 },
      { campaignCostCents: Infinity },
      { minimumMarginPercent: 100 },
    ])
      expect(() => analyzeOffer({ ...base, ...patch })).toThrow();
  });
  it("does not alter published inputs and reports deterioration from discounts", () => {
    const original = { ...base };
    const regular = analyzeOffer(original);
    const discounted = analyzeOffer({ ...base, priceCents: 11920 });
    expect(original).toEqual(base);
    expect(discounted.unitsNeeded).toBeGreaterThan(regular.unitsNeeded!);
    expect(discounted.belowMinimumMargin).toBe(true);
  });
  it("handles maximum permitted inputs and one cent contributions safely", () => {
    const result = analyzeOffer({
      ...base,
      priceCents: 10000000,
      costCents: 9999999,
      targetCents: 10000000,
      campaignCostCents: 10000000,
    });
    expect(result.unitsNeeded).toBe(20000000);
    expect(Number.isSafeInteger(result.revenueAtGoalCents)).toBe(true);
  });
});
