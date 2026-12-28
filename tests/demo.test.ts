import { describe, expect, it } from "vitest";
import { getDemoShop } from "../lib/demo";

describe("getDemoShop", () => {
  it("builds the sample shop without a database, and the numbers add up", () => {
    const { orderCount, products, totals } = getDemoShop();
    expect(orderCount).toBe(202);
    expect(products.length).toBeGreaterThan(10);
    expect(totals.netProfit).toBeCloseTo(totals.revenue - totals.fees - totals.shipping - totals.materials - totals.labor - totals.packaging);
    expect(products.reduce((sum, product) => sum + product.profit, 0)).toBeCloseTo(totals.netProfit);
  });
});
