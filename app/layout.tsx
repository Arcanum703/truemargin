import type { Metadata } from "next";
import { connection } from "next/server";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { env } from "@/lib/env";
import { OG_IMAGES } from "@/lib/site";

const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display", display: "swap", axes: ["opsz", "SOFT"] });

export const metadata: Metadata = {
  title: "TrueMargin — real profit for Etsy sellers",
  description: "Import the CSVs Etsy already gives you and see what you actually keep on every listing after fees, shipping, materials, and ads.",
  robots: { index: true, follow: true },
  metadataBase: new URL(env.APP_URL),
  openGraph: { title: "TrueMargin — real profit for Etsy sellers", description: "See what you actually keep on every Etsy listing after fees, shipping, materials, and ads.", siteName: "TrueMargin", type: "website", images: OG_IMAGES },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // proxy.ts puts a new CSP nonce on every response. A page prerendered at build time has no
  // nonce on its scripts, so the browser blocks them all. Render every page per request.
  await connection();
  return <html lang="en" className={`${sans.variable} ${display.variable}`}><body className="font-sans">{children}</body></html>;
}
