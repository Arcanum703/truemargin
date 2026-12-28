import fs from "node:fs";
import path from "node:path";
import { demoCosts, parseEtsyExport } from "@/lib/csv";
import { productMetrics, shopTotals } from "@/lib/metrics";
import { isRefundedStatus } from "@/lib/order-status";

/** Same values as the column defaults in prisma/schema.prisma, plus the $20 hour the demo shop uses. */
const DEMO_SETTINGS = { listingFee: 0.2, transactionRate: 6.5, paymentRate: 3, paymentFixed: 0.25, offsiteAdsEnabled: true, offsiteAdsRate: 15, defaultShippingCost: 4, hourlyRate: 20, estimatedOffsitePercent: 0, marginThreshold: 30 };

function buildDemoShop() {
  const ordersCsv = fs.readFileSync(path.join(process.cwd(), "public/demo/EtsySoldOrders_demo.csv"), "utf8");
  const itemsCsv = fs.readFileSync(path.join(process.cwd(), "public/demo/EtsySoldOrderItems_demo.csv"), "utf8");
  const orders = parseEtsyExport(ordersCsv, itemsCsv).orders.map((order) => ({ ...order, offsiteAdsAttributed: false }));
  const skus = new Map(orders.flatMap((order) => order.items.map((item) => [item.itemName, item.sku] as const)));
  const products = Array.from(skus.keys()).sort().map((name, index) => ({ id: name, name, sku: skus.get(name) ?? "", ...demoCosts(index) }));
  const metrics = productMetrics(products, orders, DEMO_SETTINGS).filter((product) => product.units > 0).sort((a, b) => a.margin - b.margin);
  return { settings: DEMO_SETTINGS, orderCount: orders.length, refundCount: orders.filter((order) => isRefundedStatus(order.status)).length, products: metrics, totals: shopTotals(metrics, orders, DEMO_SETTINGS) };
}

let cached: ReturnType<typeof buildDemoShop> | undefined;

/** The sample shop, calculated from the CSVs in public/demo. No account or database needed. */
export function getDemoShop() {
  return (cached ??= buildDemoShop());
}
