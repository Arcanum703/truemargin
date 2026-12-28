import Link from "next/link";
import type { Metadata } from "next";
import { Card, fmtHour, Money, Shell } from "@/components/shell";
import { getDemoShop } from "@/lib/demo";
import { env } from "@/lib/env";
import { OG_IMAGES } from "@/lib/site";

const title = "Demo shop — see TrueMargin with sample data";
const description = "Look around a sample Etsy shop: every fee, shipping cost and hour subtracted, and the real profit on each product. No account needed.";

export const metadata: Metadata = {
  title: `${title} | TrueMargin`,
  description,
  alternates: { canonical: `${env.APP_URL}/demo` },
  openGraph: { title, description, url: `${env.APP_URL}/demo`, type: "website", images: OG_IMAGES },
};

export default function DemoPage() {
  const { products, totals, settings, orderCount, refundCount } = getDemoShop();
  const low = products.filter((product) => product.margin < settings.marginThreshold);
  const costs = totals.shipping + totals.materials + totals.labor + totals.packaging;
  return <Shell>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-5">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-700">Demo shop · sample data</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">What this shop actually keeps</h1>
        <p className="mt-3 text-ink-600">{orderCount} sample orders and {products.length} products. This is the view you get after importing your own two Etsy files.</p>
      </div>
      <Link href="/signup?ref=demo" className="rounded-full bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700">See my own shop, free for {env.TRIAL_DAYS} days</Link>
    </div>
    <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Card><p className="text-sm text-ink-500">Revenue</p><p className="mt-2 text-2xl font-semibold sm:text-3xl"><Money value={totals.revenue} /></p><p className="mt-1 text-xs text-ink-500">{totals.units.toLocaleString("en-US")} units, with <Money value={totals.shippingCharged} /> shipping paid by buyers</p></Card>
      <Card><p className="text-sm text-ink-500">Etsy fees</p><p className="mt-2 text-2xl font-semibold text-brand-700 sm:text-3xl"><Money value={totals.fees} /></p><p className="mt-1 text-xs text-ink-500">Listing, transaction, processing</p></Card>
      <Card><p className="text-sm text-ink-500">Shipping, materials, time</p><p className="mt-2 text-2xl font-semibold sm:text-3xl"><Money value={costs} /></p><p className="mt-1 text-xs text-ink-500">Your time at ${settings.hourlyRate} an hour</p></Card>
      <Card><p className="text-sm text-ink-500">Net profit</p><p className={`mt-2 text-2xl font-semibold sm:text-3xl ${totals.netProfit < 0 ? "text-red-600" : "text-emerald-700"}`}><Money value={totals.netProfit} /></p><p className="mt-1 text-xs text-ink-500">{totals.margin.toFixed(1)}% true margin</p></Card>
    </div>
    <Card className="min-w-0">
      <h2 className="font-semibold">Profit per product, worst first</h2>
      <p className="mt-1 text-sm text-ink-500">{low.length} of {products.length} products are below a {settings.marginThreshold}% margin and are marked in red. {refundCount} refunded or cancelled orders are left out.</p>
      <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Profit per product">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink-100 text-xs uppercase tracking-wide text-ink-500"><tr><th className="pb-3 pr-3">Product</th><th className="hidden pb-3 pr-3 text-right sm:table-cell">Units</th><th className="hidden pb-3 pr-3 text-right sm:table-cell">Revenue</th><th className="hidden pb-3 pr-3 text-right md:table-cell">Fees</th><th className="pb-3 pr-3 text-right">Profit</th><th className="pb-3 pr-3 text-right">Margin</th><th className="hidden pb-3 pr-3 text-right sm:table-cell">Profit/hour</th></tr></thead>
          <tbody>{products.map((product) => {
            const isLow = product.margin < settings.marginThreshold;
            return <tr key={product.id} className={`border-b border-ink-50 ${isLow ? "bg-red-50/60" : ""}`}><td className="py-3 pl-2 pr-3 font-semibold">{product.name}</td><td className="hidden py-3 pr-3 text-right tabular-nums sm:table-cell">{product.units}</td><td className="hidden py-3 pr-3 text-right tabular-nums sm:table-cell"><Money value={product.revenue} /></td><td className="hidden py-3 pr-3 text-right tabular-nums md:table-cell"><Money value={product.fees} /></td><td className="py-3 pr-3 text-right font-semibold tabular-nums"><Money value={product.profit} /></td><td className={`py-3 pr-3 text-right font-semibold tabular-nums ${isLow ? "text-red-600" : "text-emerald-700"}`}>{product.margin.toFixed(1)}%</td><td className="hidden py-3 pr-3 text-right tabular-nums sm:table-cell">{product.profitPerHour == null ? "—" : fmtHour(product.profitPerHour)}</td></tr>;
          })}</tbody>
        </table>
      </div>
    </Card>
  </Shell>;
}
