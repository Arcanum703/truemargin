import { env } from "@/lib/env";

/** Link-preview image. A page that sets its own openGraph must pass this too, or it loses the image. */
export const OG_IMAGES = [{ url: `${env.APP_URL}/og.png`, width: 1200, height: 630, alt: "TrueMargin: see what your Etsy shop actually keeps" }];
