// app/share/ecommerce/route.tsx
// The Ecommerce Website page share image (see ECOMMERCE_SHARE_IMAGE_META in lib/seo/metadata.ts).
import type { ImageResponse } from "next/og";
import { ECOMMERCE_SHARE_IMAGE } from "@/content/share-images";
import { servicesShareImage } from "@/lib/og/share-image";

export const dynamic = "force-static";

export function GET(): ImageResponse {
  return servicesShareImage(ECOMMERCE_SHARE_IMAGE);
}
