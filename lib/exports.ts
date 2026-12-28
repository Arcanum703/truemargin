import { toCsv } from "@/lib/csv";
import { calculateOrderFees } from "@/lib/fee-engine";
import { monthlySummary } from "@/lib/metrics";
import { isRefundedStatus } from "@/lib/order-status";
import { getDashboard } from "@/lib/queries";

export const EXPORT_TYPES = ["products", "orders", "summary"] as const;
export type ExportType = (typeof EXPORT_TYPES)[number];

export async function buildExport(type: ExportType) {
  const { products, orders, settings } = await getDashboard();
  const feeSettings = { listingFee: settings.listingFee, transactionRate: settings.transactionRate, paymentRate: settings.paymentRate, paymentFixed: settings.paymentFixed, offsiteAdsEnabled: settings.offsiteAdsEnabled, offsiteAdsRate: settings.offsiteAdsRate, defaultShippingCost: settings.defaultShippingCost };
  if (type === "products") {
    return { filename: "truemargin-product-pnl.csv", csv: toCsv([["Product", "SKU", "Units", "Revenue", "Fees", "COGS", "Profit", "Margin %", "Shipping Charged (in Revenue)"], ...products.map((product) => [product.name, product.sku, product.units, product.revenue.toFixed(2), product.fees.toFixed(2), product.cogs.toFixed(2), product.profit.toFixed(2), product.margin.toFixed(1), product.shippingCharged.toFixed(2)])]) };
  }
  if (type === "orders") {
    const flagged = orders.some((order) => order.offsiteAdsAttributed);
    const fallbackCount = !flagged ? Math.ceil(orders.length * settings.estimatedOffsitePercent / 100) : 0;
    const rows = orders.map((order, index) => {
      const fees = calculateOrderFees({ orderValue: order.orderValue, shipping: order.shipping, salesTax: order.salesTax, cardProcessingFees: order.cardProcessingFees, offsiteAdsAttributed: order.offsiteAdsAttributed, useOffsiteFallback: !flagged && index < fallbackCount, items: order.items }, feeSettings);
      return [order.externalId, order.saleDate.toISOString().slice(0, 10), order.buyer, order.orderTotal.toFixed(2), fees.fees.toFixed(2), fees.processingFees.toFixed(2), fees.offsiteAds.toFixed(2), order.status, isRefundedStatus(order.status) ? "REFUNDED" : ""];
    });
    return { filename: "truemargin-orders.csv", csv: toCsv([["Order ID", "Sale Date", "Buyer", "Order Total", "Fees", "Processing Fees", "Offsite Ads", "Status", "Refund Flag"], ...rows]) };
  }
  const summary = monthlySummary(products, orders, { ...feeSettings, hourlyRate: settings.hourlyRate, estimatedOffsitePercent: settings.estimatedOffsitePercent });
  const summaryRows: (string | number)[][] = summary.map((row) => [row.month, ...[row.gross, row.refunds, row.fees, row.shipping, row.materials, row.labor, row.packaging, row.net].map((amount) => amount.toFixed(2))]);
  const totals = summaryRows.reduce<number[]>((sum, row) => row.slice(1).map((value, index) => (sum[index] ?? 0) + Number(value)), []);
  summaryRows.push(["TOTALS", ...totals.map((value) => value.toFixed(2))]);
  return { filename: "truemargin-year-summary.csv", csv: toCsv([["Month", "Gross Receipts", "Refunds", "Etsy Fees", "Shipping", "Materials", "Labor", "Packaging", "Net"], ...summaryRows]) };
}
