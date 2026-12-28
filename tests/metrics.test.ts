import { describe, expect, it } from "vitest";
import { productMetrics, shopTotals } from "../lib/metrics";

const settings = { listingFee: 0.2, transactionRate: 6.5, paymentRate: 3, paymentFixed: 0.25, offsiteAdsEnabled: true, offsiteAdsRate: 15, defaultShippingCost: 4, hourlyRate: 0, estimatedOffsitePercent: 0 };
const product = { id: "p1", name: "Mug", sku: "", materialCost: 3.5, laborMinutes: 0, packagingCost: 0, stockOnHand: 10, reorderPoint: 2 };

describe("productMetrics", () => {
  it("subtracts allocated shipping so the waterfall adds up", () => {
    const orders = [{ status: "Completed", orderValue: 12, shipping: 0, salesTax: 0, cardProcessingFees: null, offsiteAdsAttributed: false, items: [{ itemName: "Mug", quantity: 1, itemTotal: 12, price: 12 }] }];
    const [metric] = productMetrics([product], orders, settings);
    expect(metric.shipping).toBe(4);
    expect(metric.profit).toBeCloseTo(12 - metric.fees - 4 - 3.5);
    expect(metric.cogs).toBeCloseTo(7.5);
  });
  it("divides profit by the hours spent on every unit sold, not on one", () => {
    const order = { status: "Completed", orderValue: 30, shipping: 0, salesTax: 0, cardProcessingFees: null, offsiteAdsAttributed: false, items: [{ itemName: "Mug", quantity: 1, itemTotal: 30, price: 30 }] };
    const timed = { ...product, laborMinutes: 30 };
    const [one] = productMetrics([timed], [order], settings);
    const [three] = productMetrics([timed], [order, { ...order }, { ...order }], settings);
    expect(one.profitPerHour).toBeCloseTo(one.profit / 0.5);
    expect(three.profitPerHour).toBeCloseTo(one.profitPerHour!);
  });
  it("counts shipping paid by the buyer as income, once, in products and totals", () => {
    const bowl = { ...product, id: "p2", name: "Bowl" };
    const paid = { status: "Completed", orderValue: 40, shipping: 6, salesTax: 0, cardProcessingFees: null, offsiteAdsAttributed: false, items: [{ itemName: "Mug", quantity: 1, itemTotal: 10, price: 10 }, { itemName: "Bowl", quantity: 1, itemTotal: 30, price: 30 }] };
    const refunded = { ...paid, status: "Refunded" };
    const metrics = productMetrics([product, bowl], [paid, refunded], settings);
    const totals = shopTotals(metrics, [paid, refunded], settings);
    expect(metrics.map((metric) => metric.shippingCharged)).toEqual([1.5, 4.5]);
    expect(totals.revenue).toBeCloseTo(46);
    expect(totals.shippingCharged).toBeCloseTo(6);
    expect(metrics.reduce((sum, metric) => sum + metric.revenue, 0)).toBeCloseTo(totals.revenue);
    expect(metrics.reduce((sum, metric) => sum + metric.profit, 0)).toBeCloseTo(totals.netProfit);
  });
  it("splits shipping across products in a shared order by revenue share", () => {
    const other = { ...product, id: "p2", name: "Bowl", materialCost: 0 };
    const orders = [{ status: "Completed", orderValue: 40, shipping: 0, salesTax: 0, cardProcessingFees: null, offsiteAdsAttributed: false, items: [{ itemName: "Mug", quantity: 1, itemTotal: 10, price: 10 }, { itemName: "Bowl", quantity: 1, itemTotal: 30, price: 30 }] }];
    const [mug, bowl] = productMetrics([product, other], orders, settings);
    expect(mug.shipping).toBeCloseTo(1);
    expect(bowl.shipping).toBeCloseTo(3);
  });
});
