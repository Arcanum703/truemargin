import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { productMetrics, shopTotals } from "@/lib/metrics";
import { isRefundedStatus } from "@/lib/order-status";
import { requireWorkspace } from "@/lib/auth";

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

function parseDay(value: string | undefined, suffix: string) {
  if (!value || !ISO_DAY.test(value)) return undefined;
  const date = new Date(`${value}${suffix}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function getDashboard(options: { period?: string; from?: string; to?: string } = {}) {
  const context = await requireWorkspace();
  const { workspace } = context;
  const saleDate: { gte?: Date; lte?: Date } = {};
  if (options.period === "month") {
    const now = new Date();
    saleDate.gte = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  } else if (options.period === "30") {
    saleDate.gte = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  } else if (options.period === "custom") {
    const from = parseDay(options.from, "T00:00:00.000Z");
    const to = parseDay(options.to, "T23:59:59.999Z");
    if (from) saleDate.gte = from;
    if (to) saleDate.lte = to;
  }
  const [orders, products] = await Promise.all([
    db.order.findMany({ where: { workspaceId: workspace.id, ...(Object.keys(saleDate).length ? { saleDate } : {}) }, include: { items: true }, orderBy: { saleDate: "desc" } }),
    db.product.findMany({ where: { workspaceId: workspace.id }, orderBy: { name: "asc" } }),
  ]);
  const settings = workspace.settings;
  const feeSettings = { listingFee: settings.listingFee, transactionRate: settings.transactionRate, paymentRate: settings.paymentRate, paymentFixed: settings.paymentFixed, offsiteAdsEnabled: settings.offsiteAdsEnabled, offsiteAdsRate: settings.offsiteAdsRate, defaultShippingCost: settings.defaultShippingCost };
  const metricSettings = { ...feeSettings, hourlyRate: settings.hourlyRate, estimatedOffsitePercent: settings.estimatedOffsitePercent };
  const productsWithMetrics = productMetrics(products, orders, metricSettings);
  const refunds = orders.filter((order) => isRefundedStatus(order.status));
  return { context, workspace, settings, orders, refunds, products: productsWithMetrics, totals: shopTotals(productsWithMetrics, orders, metricSettings) };
}

export async function getProduct(id: string) {
  const context = await requireWorkspace();
  const { workspace } = context;
  const product = await db.product.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!product) notFound();
  const orders = await db.order.findMany({ where: { workspaceId: workspace.id }, include: { items: true }, orderBy: { saleDate: "desc" } });
  const settings = workspace.settings;
  const metric = productMetrics([product], orders, { listingFee: settings.listingFee, transactionRate: settings.transactionRate, paymentRate: settings.paymentRate, paymentFixed: settings.paymentFixed, offsiteAdsEnabled: settings.offsiteAdsEnabled, offsiteAdsRate: settings.offsiteAdsRate, defaultShippingCost: settings.defaultShippingCost, hourlyRate: settings.hourlyRate, estimatedOffsitePercent: settings.estimatedOffsitePercent })[0];
  const shippingPerUnit = metric.units ? metric.shipping / metric.units : settings.defaultShippingCost;
  const costPerUnit = product.materialCost + product.packagingCost + product.laborMinutes / 60 * settings.hourlyRate + shippingPerUnit;
  const suggestedPrice = (costPerUnit + settings.listingFee + settings.paymentFixed) / Math.max(0.01, (100 - settings.targetMargin - settings.transactionRate - settings.paymentRate) / 100);
  return { context, workspace, settings, product, metric, costPerUnit, shippingPerUnit, suggestedPrice };
}
