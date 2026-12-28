import Link from "next/link";
import { Money } from "@/components/shell";
import { getDemoShop } from "@/lib/demo";

/** The product itself on the landing page: real output for the sample shop, not a picture. */
export function ShopPreview() {
  const { products, totals, settings } = getDemoShop();
  const rows = [...products.slice(0, 3), ...products.slice(-2)];
  return <div className="rounded-2xl bg-white p-5 text-ink-900 shadow-2xl sm:p-6">
    <div className="flex items-baseline justify-between gap-3"><p className="font-display text-lg font-semibold">Sample shop</p><p className="text-xs text-ink-500">Demo data</p></div>
    <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-ink-100 py-4">
      <div><dt className="text-xs text-ink-500">Sold</dt><dd className="mt-1 text-base font-semibold tabular-nums sm:text-xl"><Money value={totals.revenue} /></dd></div>
      <div><dt className="text-xs text-ink-500">All costs</dt><dd className="mt-1 text-base font-semibold tabular-nums text-brand-700 sm:text-xl"><Money value={totals.revenue - totals.netProfit} /></dd></div>
      <div><dt className="text-xs text-ink-500">Kept</dt><dd className={`mt-1 text-base font-semibold tabular-nums sm:text-xl ${totals.netProfit < 0 ? "text-red-600" : "text-emerald-700"}`}><Money value={totals.netProfit} /></dd></div>
    </dl>
    <table className="mt-3 w-full text-sm">
      <thead className="sr-only"><tr><th>Product</th><th>Profit</th><th>Margin</th></tr></thead>
      <tbody>{rows.map((product) => {
        const isLow = product.margin < settings.marginThreshold;
        return <tr key={product.id} className="border-b border-ink-50 last:border-0"><td className="py-2.5 pr-2 font-medium">{product.name}</td><td className="py-2.5 pr-2 text-right tabular-nums text-ink-600"><Money value={product.profit} /></td><td className="py-2.5 text-right"><span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${isLow ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-800"}`}>{product.margin.toFixed(0)}%</span></td></tr>;
      })}</tbody>
    </table>
    <Link href="/demo" className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">Open the full demo shop</Link>
  </div>;
}
