import { describe, expect, it } from "vitest";
import { monthlySummary, productMetrics, shopTotals } from "../lib/metrics";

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

describe("monthlySummary", () => {
  const costed = { ...product, laborMinutes: 30, packagingCost: 1.25 };
  const order = (day: string, status = "Completed") => ({ saleDate: new Date(`${day}T00:00:00.000Z`), status, orderValue: 20, shipping: 5, salesTax: 2, cardProcessingFees: null, offsiteAdsAttributed: false, items: [{ itemName: "Mug", quantity: 2, itemTotal: 20, price: 10 }] });
  const orders = [order("2026-09-03"), order("2026-08-10"), order("2026-09-20", "Refunded")];

  it("subtracts a refund once, without sales tax, and includes packaging", () => {
    const [august, september] = monthlySummary([costed], orders, { ...settings, hourlyRate: 20 });
    expect([august.month, september.month]).toEqual(["2026-08", "2026-09"]);
    expect(september.gross).toBeCloseTo(50);
    expect(september.refunds).toBeCloseTo(25);
    expect(september.packaging).toBeCloseTo(2.5);
    expect(september.net).toBeCloseTo(august.net);
  });
  it.each([0, 50])("adds up to the dashboard's net profit with %i%% estimated Offsite Ads", (estimatedOffsitePercent) => {
    const all = { ...settings, hourlyRate: 20, estimatedOffsitePercent };
    const net = monthlySummary([costed], orders, all).reduce((sum, row) => sum + row.net, 0);
    expect(net).toBeCloseTo(shopTotals(productMetrics([costed], orders, all), orders, all).netProfit);
  });
});
