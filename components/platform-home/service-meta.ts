// components/platform-home/service-meta.ts
import type { Icon } from "@phosphor-icons/react";
import { Browser, InstagramLogo, MegaphoneSimple, Storefront } from "@phosphor-icons/react/dist/ssr";
import type { ShowcaseId } from "@/content/platform-home";

/** Each service's icon and colour. The colours are the plan tokens the pricing cards and the basket already use; the ecommerce store, which has no plan of its own, takes the ink the ecommerce page is drawn in. */
export const SERVICE_META: Readonly<Record<ShowcaseId, { readonly icon: Icon; readonly tone: string }>> = {
  website: { icon: Browser, tone: "var(--c-site)" },
  ecommerce: { icon: Storefront, tone: "var(--ink)" },
  social: { icon: InstagramLogo, tone: "var(--c-growth)" },
  ads: { icon: MegaphoneSimple, tone: "var(--c-growth-2)" },
};
