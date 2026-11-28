// app/share/ecommerce-offer/route.tsx
// The Ecommerce campaign landing page share image (see ECOMMERCE_OFFER_SHARE_IMAGE_META in lib/seo/metadata.ts).
import type { ImageResponse } from "next/og";
import { ECOMMERCE_OFFER_SHARE_IMAGE } from "@/content/share-images";
import { storeOfferShareImage } from "@/lib/og/share-image";

export const dynamic = "force-static";

export function GET(): ImageResponse {
  return storeOfferShareImage(ECOMMERCE_OFFER_SHARE_IMAGE);
}
