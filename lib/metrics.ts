import { calculateOrderFees, type FeeSettings } from "@/lib/fee-engine";
import { isRefundedStatus } from "@/lib/order-status";

type Item = { itemName: string; quantity: number; itemTotal: number; price: number };
type Order = { status: string; orderValue: number; shipping: number; salesTax: number; cardProcessingFees: number | null; offsiteAdsAttributed: boolean; items: Item[] };
type Product = { id: string; name: string; sku: string; materialCost: number; laborMinutes: number; packagingCost: number; stockOnHand: number; reorderPoint: number };

type MetricSettings = FeeSettings & { hourlyRate: number; estimatedOffsitePercent: number };

/** Whole-shop totals. Revenue is item sales plus the shipping buyers paid (shippingCharged). Takes the output of productMetrics for the same orders. */
export function shopTotals(products: { materials: number; labor: number; packaging: number }[], orders: Order[], settings: MetricSettings) {
  const activeOrders = orders.filter((order) => !isRefundedStatus(order.status));
  const flagged = activeOrders.some((order) => order.offsiteAdsAttributed);
  const fallbackCount = !flagged ? Math.ceil(activeOrders.length * settings.estimatedOffsitePercent / 100) : 0;
  const totals = activeOrders
    .map((order, index) => calculateOrderFees({ ...order, useOffsiteFallback: !flagged && index < fallbackCount }, settings))
    .reduce((sum, metric) => ({ revenue: sum.revenue + metric.revenue + metric.shippingRevenue, shippingCharged: sum.shippingCharged + metric.shippingRevenue, fees: sum.fees + metric.fees, shipping: sum.shipping + metric.shippingCost, units: sum.units + metric.units }), { revenue: 0, shippingCharged: 0, fees: 0, shipping: 0, units: 0 });
  const materials = products.reduce((sum, product) => sum + product.materials, 0);
  const labor = products.reduce((sum, product) => sum + product.labor, 0);
  const packaging = products.reduce((sum, product) => sum + product.packaging, 0);
  const netProfit = totals.revenue - totals.fees - totals.shipping - materials - labor - packaging;
  return { ...totals, materials, labor, packaging, netProfit, margin: totals.revenue ? netProfit / totals.revenue * 100 : 0 };
}

export function productMetrics(products: Product[], orders: Order[], settings: MetricSettings) {
  const flagged = orders.some((order) => order.offsiteAdsAttributed);
  const fallbackCount = !flagged ? Math.ceil(orders.length * settings.estimatedOffsitePercent / 100) : 0;
  return products.map((product) => {
    const lines = orders.filter((order) => !isRefundedStatus(order.status)).flatMap((order) => order.items.filter((item) => item.itemName === product.name).map((item) => ({ order, item })));
    const itemRevenue = lines.reduce((sum, { item }) => sum + item.itemTotal, 0);
    const units = lines.reduce((sum, { item }) => sum + item.quantity, 0);
    const orderIds = lines.map(({ order }) => order).filter((order, index, all) => all.indexOf(order) === index);
    const allocated = orderIds.reduce((sum, order, index) => {
      const orderFees = calculateOrderFees({ ...order, useOffsiteFallback: !flagged && index < fallbackCount }, settings);
      const share = lines.filter((line) => line.order === order).reduce((subtotal: number, line) => subtotal + line.item.itemTotal, 0) / Math.max(0.01, order.items.reduce((subtotal: number, item) => subtotal + item.itemTotal, 0));
      return { fees: sum.fees + orderFees.fees * share, shipping: sum.shipping + orderFees.shippingCost * share, shippingCharged: sum.shippingCharged + orderFees.shippingRevenue * share };
    }, { fees: 0, shipping: 0, shippingCharged: 0 });
    const { fees, shipping, shippingCharged } = allocated;
    const revenue = itemRevenue + shippingCharged;
    const materials = units * product.materialCost;
    const labor = units * (product.laborMinutes / 60) * settings.hourlyRate;
    const packaging = units * product.packagingCost;
    const profit = revenue - fees - shipping - materials - labor - packaging;
    return { ...product, units, revenue, shippingCharged, fees, shipping, materials, labor, packaging, cogs: materials + labor + packaging + shipping, profit, margin: revenue ? profit / revenue * 100 : 0, profitPerHour: units > 0 && product.laborMinutes > 0 ? profit / (units * product.laborMinutes / 60) : null };
  });
}
